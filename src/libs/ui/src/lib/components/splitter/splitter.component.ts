import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, model, numberAttribute, output, signal, viewChild } from '@angular/core';
import { ShySplitterOrientation, ShySplitterPane } from '../../types/splitter/splitter.type';

let nextId = 0;

/**
 * Dois painéis com uma divisória que a pessoa arrasta (APG "window splitter"). Para três colunas, ponha um dentro do outro.
 *
 * ```html
 * <shy-splitter label="Largura da lista" [(size)]="width" [min]="25" [max]="60" (resized)="save($event)">
 *   <section slot="start">…</section>
 *   <section slot="end">…</section>
 * </shy-splitter>
 * ```
 *
 * - `size` é a parte do primeiro painel, em % do espaço. Ocupa a altura toda do pai, e cada painel rola sozinho.
 * - Divisória: mouse, toque, setas (`step`), Home e End (limites). Dois cliques ou Enter voltam ao tamanho inicial.
 * - `only` mostra um painel só, sem recriar o outro. Use em telas estreitas (lista, depois o detalhe).
 */
@Component({
  selector: 'shy-splitter',
  exportAs: 'shySplitter',
  templateUrl: './splitter.component.html',
  styleUrl: './splitter.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-orientation]': 'orientation()',
    '[attr.data-only]': 'only() ?? null',
    '[attr.data-dragging]': 'dragging() ? "" : null',
    '[style.--_size]': 'current()',
  },
})
export class SplitterComponent {
  /** Nome acessível da divisória. */
  readonly label = input.required<string>();
  /** Parte do primeiro painel, em % (0 a 100). */
  readonly size = model(50);
  readonly min = input(20, { transform: numberAttribute });
  readonly max = input(80, { transform: numberAttribute });
  /** Passo das setas, em %. */
  readonly step = input(2, { transform: numberAttribute });
  /** Tamanho ao voltar com dois cliques ou Enter; o padrão é o primeiro `size`. */
  readonly initialSize = input<number>();
  readonly orientation = input<ShySplitterOrientation>('horizontal');
  readonly only = input<ShySplitterPane>();
  /** Fim do arrasto ou de cada tecla: o momento de guardar o tamanho. */
  readonly resized = output<number>();

  protected readonly paneId = `shy-splitter-${nextId++}`;
  protected readonly dragging = signal(false);
  protected readonly current = computed(() => this.clamp(this.size()));
  protected readonly rounded = computed(() => Math.round(this.current()));
  private readonly separator = viewChild.required<ElementRef<HTMLElement>>('separator');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** `size` antes da primeira mudança feita pela pessoa. */
  private first: number | undefined;
  private moved = false;

  protected onDown(event: PointerEvent): void {
    if (event.button !== 0 || !event.isPrimary) return;
    // Sem isto o arrasto selecionaria texto. O foco é dado à mão porque o padrão foi cancelado.
    event.preventDefault();
    this.first ??= this.size();
    const separator = this.separator().nativeElement;
    separator.focus({ preventScroll: true });
    separator.setPointerCapture?.(event.pointerId);
    this.moved = false;
    this.dragging.set(true);
  }

  protected onMove(event: PointerEvent): void {
    if (!this.dragging()) return;
    const rect = this.host.getBoundingClientRect();
    const horizontal = this.orientation() === 'horizontal';
    const length = horizontal ? rect.width : rect.height;
    if (!length) return;
    const fromStart = horizontal ? (this.isRtl() ? rect.right - event.clientX : event.clientX - rect.left) : event.clientY - rect.top;
    this.moved = true;
    this.size.set(this.clamp((fromStart / length) * 100));
  }

  protected onUp(): void {
    if (!this.dragging()) return;
    this.dragging.set(false);
    if (this.moved) this.resized.emit(this.size());
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const horizontal = this.orientation() === 'horizontal';
    const forward = horizontal ? (this.isRtl() ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
    const backward = horizontal ? (this.isRtl() ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
    if (event.key === forward) this.commit(this.current() + this.step());
    else if (event.key === backward) this.commit(this.current() - this.step());
    else if (event.key === 'Home') this.commit(this.min());
    else if (event.key === 'End') this.commit(this.max());
    else if (event.key === 'Enter') this.reset();
    else return;
    event.preventDefault();
  }

  protected reset(): void {
    this.commit(this.initialSize() ?? this.first ?? this.size());
  }

  private commit(size: number): void {
    this.first ??= this.size();
    this.size.set(this.clamp(size));
    this.resized.emit(this.size());
  }

  private clamp(size: number): number {
    return Math.max(this.min(), Math.min(size, this.max()));
  }

  private isRtl(): boolean {
    return this.host.ownerDocument.defaultView?.getComputedStyle(this.host).direction === 'rtl';
  }
}
