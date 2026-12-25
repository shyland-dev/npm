import { afterNextRender, afterRenderEffect, ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, Injector, input, linkedSignal, model, output, signal, TemplateRef, untracked, viewChild } from '@angular/core';
import { ShyChip, ShyChipSuggestion } from '../../interfaces/chip-input/chip-input.interface';
import { ShyOverlayContext } from '../../interfaces/overlay/overlay.interface';
import { ShyOverlayRef } from '../../overlay/overlay-ref';
import { OverlayService } from '../../overlay/overlay.service';
import { fold } from '../../utils/fold';
import { IconComponent } from '../icon/icon.component';
import { ControlBase } from '../toggle/control-base';
import { TooltipDirective } from '../tooltip/tooltip.directive';

const keyOf = (chip: ShyChip): string => chip.value.trim().toLowerCase();

/**
 * Campo com vários itens em chips (ex.: destinatários de e-mail), com sugestões opcionais (APG "combobox with list autocomplete").
 *
 * - Enter, os `separators` e a saída do campo transformam o texto em chips; colar uma lista cria todos de uma vez.
 *   `parse` diz como o texto vira chips e marca os inválidos com `error`: o item errado fica à vista, nunca é descartado.
 * - Sugestões: `suggestions` é filtrada pelo texto; `queryChange` avisa quando buscar outras. A primeira só fica ativa sozinha se o
 *   texto digitado for inválido por si, para o Enter não trocar um item completo por outro parecido.
 * - Teclado: ←, Backspace ou Home com o cursor no início vão para os chips; ←/→/Home/End andam entre eles; Delete/Backspace removem;
 *   F2 (ou duplo clique) devolve o item ao campo para corrigir. Os botões de remover ficam fora do Tab.
 * - Repetidos são ignorados. Entradas e saídas são anunciadas numa região `role="status"`.
 */
@Component({
  selector: 'shy-chip-input',
  exportAs: 'shyChipInput',
  imports: [IconComponent, TooltipDirective],
  templateUrl: './chip-input.component.html',
  styleUrl: './chip-input.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-disabled]': 'isDisabled() ? "" : null',
    '[attr.data-invalid]': 'showInvalid() ? "" : null',
    '(mousedown)': 'onMousedown($event)',
    '(focusin)': 'focused.set(true)',
    '(focusout)': 'onFocusout($event)',
  },
})
export class ChipInputComponent extends ControlBase<readonly ShyChip[]> {
  private readonly overlay = inject(OverlayService);
  private readonly injector = inject(Injector);
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly panel = viewChild.required<TemplateRef<ShyOverlayContext>>('panel');

  /** Itens escolhidos. Use `[(value)]`, `ngModel` ou `formControl`. */
  readonly value = model<readonly ShyChip[]>([]);
  readonly placeholder = input<string>();
  /** Caracteres que encerram um item ao digitar. Dentro de aspas não valem (`"Silva, Ana" <ana@example.com>`). */
  readonly separators = input<readonly string[]>([',', ';']);
  /** Transforma o texto digitado ou colado em chips. O padrão divide por vírgula, ponto e vírgula, tabulação e quebra de linha. */
  readonly parse = input<(text: string) => readonly ShyChip[]>((text) =>
    text
      .split(/[,;\t\r\n]+/)
      .map((part) => ({ value: part.trim() }))
      .filter((chip) => chip.value),
  );
  readonly suggestions = input<readonly ShyChipSuggestion[]>([]);
  /** Decide se a sugestão aparece; o padrão procura no rótulo, no valor e na descrição, sem acento nem caixa. */
  readonly filterFn = input<(suggestion: ShyChipSuggestion, query: string) => boolean>((s, query) => fold(`${s.label ?? ''} ${s.value} ${s.description ?? ''}`).includes(fold(query.trim())));
  /** Texto do campo a cada mudança, para buscar sugestões. */
  readonly queryChange = output<string>();

  /** Textos para leitor de tela; em inglês por padrão. */
  readonly removeLabel = input<(chip: ShyChip) => string>((chip) => `Remove ${chip.label ?? chip.value}`);
  readonly addedText = input<(chips: readonly ShyChip[]) => string>((chips) => `Added ${chips.map((c) => c.label ?? c.value).join(', ')}`);
  readonly removedText = input<(chip: ShyChip) => string>((chip) => `Removed ${chip.label ?? chip.value}`);

  protected readonly query = signal('');
  protected readonly status = signal('');
  protected readonly isOpen = signal(false);
  protected readonly focused = signal(false);
  /** Lista pedida com ↓ sem texto, e lista dispensada com Esc. */
  private readonly browsing = signal(false);
  private readonly dismissed = signal(false);
  private ref: ShyOverlayRef | null = null;

  protected readonly listId = computed(() => `${this.id()}-list`);
  protected readonly visible = computed(() => {
    const taken = new Set(this.value().map(keyOf));
    const query = this.query();
    return this.suggestions().filter((s) => !taken.has(keyOf(s)) && this.filterFn()(s, query));
  });
  protected readonly activeIndex = linkedSignal({
    source: () => ({ list: this.visible(), incomplete: this.parse()(this.query()).some((chip) => chip.error) }),
    computation: ({ list, incomplete }): number => (incomplete && list.length ? 0 : -1),
  });
  protected readonly activeId = computed(() => (this.isOpen() && this.activeIndex() >= 0 ? this.optionId(this.activeIndex()) : null));
  private readonly wantsPanel = computed(() => this.focused() && !this.isDisabled() && !this.dismissed() && this.visible().length > 0 && (!!this.query().trim() || this.browsing()));

  constructor() {
    super();
    effect(() => {
      const open = this.wantsPanel();
      untracked(() => (open ? this.open() : this.close()));
    });
    // A lista e os chips mudam a altura do painel e do campo.
    afterRenderEffect(() => {
      this.visible();
      this.value();
      this.ref?.updatePosition();
    });
  }

  override writeValue(value: unknown): void {
    this.value.set(Array.isArray(value) ? value : []);
  }

  /** Põe o foco no campo de texto. */
  focus(): void {
    this.input().nativeElement.focus();
  }

  protected optionId(index: number): string {
    return `${this.id()}-opt-${index}`;
  }

  protected errorId(index: number): string {
    return `${this.id()}-chip-${index}-error`;
  }

  protected onInput(text: string): void {
    this.dismissed.set(false);
    // Aqui e não no `keydown`: teclados de celular não informam a tecla.
    const closed = this.separators().includes(text.slice(-1)) && (text.split('"').length - 1) % 2 === 0;
    if (closed) {
      this.query.set(text.slice(0, -1));
      this.submit();
      return;
    }
    this.query.set(text);
    this.queryChange.emit(text);
  }

  /** Colar uma lista cria os chips na hora; um item só entra como texto. */
  protected onPaste(event: ClipboardEvent): void {
    const text = event.clipboardData?.getData('text/plain') ?? '';
    const chips = this.parse()(text);
    if (chips.length < 2) return;
    event.preventDefault();
    this.add(chips);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const field = this.input().nativeElement;
    const atStart = field.selectionStart === 0 && field.selectionEnd === 0;
    const count = this.visible().length;

    switch (event.key) {
      case 'ArrowDown':
        if (this.isOpen()) this.activeIndex.update((i) => (i + 1) % count);
        else {
          this.dismissed.set(false);
          this.browsing.set(true);
        }
        break;
      case 'ArrowUp':
        if (!this.isOpen()) return;
        this.activeIndex.update((i) => (i <= 0 ? count - 1 : i - 1));
        break;
      case 'Enter':
        // Sem texto nem sugestão ativa, o Enter segue para o formulário.
        if (!this.query().trim() && !this.activeId()) return;
        this.submit();
        break;
      case 'Escape':
        if (!this.isOpen()) return;
        this.dismissed.set(true);
        break;
      case this.previousKey():
      case 'Backspace':
        if (!atStart || event.shiftKey || !this.value().length) return;
        this.focusChip(this.value().length - 1);
        break;
      case 'Home':
        if (field.value || event.shiftKey || !this.value().length) return;
        this.focusChip(0);
        break;
      default:
        return;
    }
    event.preventDefault();
    this.reveal();
  }

  protected onChipKeydown(event: KeyboardEvent, index: number): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const last = this.value().length - 1;
    const previous = this.previousKey();
    const next = previous === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';

    if (event.key === previous) this.focusChip(Math.max(0, index - 1));
    else if (event.key === next) this.focusChip(index + 1);
    else if (event.key === 'Home') this.focusChip(0);
    else if (event.key === 'End') this.focus();
    else if (event.key === 'F2') this.edit(index);
    else if (event.key === 'Delete' || event.key === 'Backspace') {
      this.remove(index);
      this.focusChip(last ? Math.min(index, last - 1) : 0);
    } else return;
    event.preventDefault();
  }

  protected removeByClick(index: number): void {
    this.remove(index);
    this.focus();
  }

  /** Devolve o item ao campo de texto. O que já estava digitado vira chip antes. */
  protected edit(index: number): void {
    if (this.isDisabled()) return;
    const chip = this.value()[index];
    const pending = this.parse()(this.query());
    this.commit([...this.value().filter((_, i) => i !== index), ...this.fresh(pending)]);
    this.setText(chip.value);
    this.focus();
  }

  protected choose(index: number): void {
    const suggestion = this.visible()[index];
    if (!suggestion) return;
    this.setText('');
    const { value, label, error } = suggestion;
    this.add([{ value, ...(label !== undefined && { label }), ...(error !== undefined && { error }) }]);
  }

  /** Clique no espaço vazio do campo: o foco vai para o texto. */
  protected onMousedown(event: MouseEvent): void {
    if (this.isDisabled() || (event.target as Element).closest('input, button')) return;
    // Sem isto o clique tiraria o foco do campo e encerraria o texto.
    event.preventDefault();
    this.focus();
  }

  protected onFocusout(event: FocusEvent): void {
    if (this.host.contains(event.relatedTarget as Node | null)) return;
    this.focused.set(false);
    this.browsing.set(false);
    this.addText();
    this.touched();
  }

  private submit(): void {
    if (this.isOpen() && this.activeIndex() >= 0) this.choose(this.activeIndex());
    else this.addText();
  }

  private addText(): void {
    const text = this.query();
    const chips = this.parse()(text);
    if (text || this.input().nativeElement.value) this.setText('');
    this.add(chips);
  }

  private add(chips: readonly ShyChip[]): void {
    const fresh = this.fresh(chips);
    if (!fresh.length) return;
    this.commit([...this.value(), ...fresh]);
    this.status.set(this.addedText()(fresh));
  }

  /** Só os que ainda não estão no campo, sem repetidos entre si. */
  private fresh(chips: readonly ShyChip[]): ShyChip[] {
    const taken = new Set(this.value().map(keyOf));
    return chips.filter((chip) => !taken.has(keyOf(chip)) && taken.add(keyOf(chip)));
  }

  private remove(index: number): void {
    if (this.isDisabled()) return;
    const chip = this.value()[index];
    this.commit(this.value().filter((_, i) => i !== index));
    this.status.set(this.removedText()(chip));
  }

  private commit(value: readonly ShyChip[]): void {
    this.value.set(value);
    this.onChange(value);
  }

  /** Escreve também no elemento: o binding não corrige o texto quando o sinal não muda (ex.: só uma vírgula digitada). */
  private setText(text: string): void {
    this.browsing.set(false);
    this.input().nativeElement.value = text;
    if (this.query() === text) return;
    this.query.set(text);
    this.queryChange.emit(text);
  }

  /** Depois do último chip vem o campo de texto. */
  private focusChip(index: number): void {
    afterNextRender(
      () => {
        const buttons = this.host.querySelectorAll<HTMLElement>('.chip-input__remove');
        (buttons[index] ?? this.input().nativeElement).focus();
      },
      { injector: this.injector },
    );
  }

  private previousKey(): 'ArrowLeft' | 'ArrowRight' {
    return getComputedStyle(this.host).direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
  }

  private open(): void {
    if (this.ref) return;
    const ref = this.overlay.open(this.panel(), {
      layer: 'dropdown',
      modal: false,
      anchor: this.host,
      position: { placement: 'bottom-start', matchWidth: true },
      closeOnOutsideClick: true,
      restoreFocus: false,
      initialFocus: 'none',
    });
    this.ref = ref;
    this.isOpen.set(true);
    // Fechado por fora (clique fora, Esc do serviço): não reabre até o texto mudar.
    void ref.closed.then(() => {
      if (this.ref !== ref) return;
      this.ref = null;
      this.isOpen.set(false);
      this.dismissed.set(true);
    });
  }

  private close(): void {
    const ref = this.ref;
    this.ref = null;
    this.isOpen.set(false);
    void ref?.close();
  }

  private reveal(): void {
    const index = this.activeIndex();
    queueMicrotask(() => document.getElementById(this.optionId(index))?.scrollIntoView?.({ block: 'nearest' }));
  }
}
