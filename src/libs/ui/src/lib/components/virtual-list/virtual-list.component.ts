import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, contentChild, DestroyRef, effect, ElementRef, inject, Injector, input, model, output, PLATFORM_ID, signal, untracked, viewChild } from '@angular/core';
import { ShyVirtualListEvent } from '../../interfaces/virtual-list/virtual-list.interface';
import { ru } from '../../utils/ru';
import { VirtualItemDirective } from './virtual-item.directive';

/** Linhas além das visíveis, de cada lado, para a rolagem rápida não mostrar vazio. */
const OVERSCAN = 6;
/** Linhas enquanto não dá para medir (servidor, elemento escondido). */
const UNMEASURED_ROWS = 20;
/** Distância do fim, em linhas, em que `endReached` avisa. */
const END_THRESHOLD = 15;
/** Clique nestes elementos é deles, não da linha. */
const INTERACTIVE = 'a[href], button, input, select, textarea, label, summary, [contenteditable], [data-shy-no-activate]';

/**
 * Lista longa que só mantém no DOM as linhas visíveis. Todas têm a mesma altura (`itemSize`, em unidades responsivas), e o
 * elemento é a própria área de rolagem: dê a ele uma altura limitada (`block-size` ou `flex-grow` com `min-block-size: 0`).
 *
 * ```html
 * <shy-virtual-list label="Mensagens" [items]="messages()" [itemSize]="36" [itemKey]="keyOf" (activated)="open($event.item)">
 *   <ng-template [shyVirtualItem]="messages()" let-message let-active="active">{{ message.subject }}</ng-template>
 * </shy-virtual-list>
 * ```
 *
 * - É um `grid` de uma coluna: o Tab entra na linha ativa; ↑/↓, Page Up/Down, Home e End movem; Enter ou clique emite
 *   `activated`; Espaço emite `toggled`. Com o foco num controle da linha, as teclas são do controle.
 * - Quando itens entram ou saem, a linha ativa, o foco e a posição da rolagem seguem os mesmos itens (`itemKey`). No topo, os
 *   itens novos aparecem.
 * - `isSelected` liga `aria-selected`. Se o resultado depende de outro estado, leia esse estado como signal dentro da função.
 * - `endReached` avisa quando falta pouco para o fim, uma vez por último item. `[slot=footer]` fica depois das linhas.
 */
@Component({
  selector: 'shy-virtual-list',
  exportAs: 'shyVirtualList',
  imports: [NgTemplateOutlet],
  templateUrl: './virtual-list.component.html',
  styleUrl: './virtual-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(scroll)': 'onScroll()' },
})
export class VirtualListComponent<T = unknown> {
  readonly items = input.required<readonly T[]>();
  /** Altura de cada linha, em unidades responsivas (o `N` de `ru(N)`). */
  readonly itemSize = input.required<number>();
  /** Nome acessível da lista. */
  readonly label = input.required<string>();
  /** Identidade do item, única na lista. O padrão é o próprio item. */
  readonly itemKey = input<(item: T) => unknown>((item) => item);
  readonly isSelected = input<(item: T, index: number) => boolean>();
  /** Total de linhas quando a lista ainda não carregou todas; `-1` se não for conhecido. */
  readonly total = input<number>();
  /** Linha alcançada pelo Tab. */
  readonly activeIndex = model(0);

  readonly activated = output<ShyVirtualListEvent<T>>();
  readonly toggled = output<ShyVirtualListEvent<T>>();
  readonly endReached = output<void>();

  protected readonly itemTemplate = contentChild.required<VirtualItemDirective<T>>(VirtualItemDirective);
  private readonly canvas = viewChild.required<ElementRef<HTMLElement>>('canvas');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  /** Medidas em px de tela, só para saber quais linhas estão à vista. */
  private readonly scrollTop = signal(0);
  private readonly viewport = signal(0);
  private readonly rowPx = signal(0);

  protected readonly rowSize = computed(() => ru(this.itemSize()));
  protected readonly canvasSize = computed(() => ru(this.itemSize() * this.items().length));

  private readonly active = computed(() => Math.max(0, Math.min(this.activeIndex(), this.items().length - 1)));
  private readonly range = computed(
    () => {
      const count = this.items().length;
      const rowPx = this.rowPx();
      if (!rowPx || !this.viewport()) return { start: 0, end: Math.min(count, UNMEASURED_ROWS) };
      const first = Math.floor(this.scrollTop() / rowPx);
      const visible = Math.ceil(this.viewport() / rowPx) + 1;
      const end = Math.min(count, first + visible + OVERSCAN);
      return { start: Math.max(0, Math.min(first, count) - OVERSCAN), end };
    },
    { equal: (a, b) => a.start === b.start && a.end === b.end },
  );

  protected readonly rows = computed(() => {
    const items = this.items();
    const { start, end } = this.range();
    const active = this.active();
    const indexes = Array.from({ length: end - start }, (_, i) => start + i);
    // A linha ativa fica no DOM mesmo fora da vista: sem ela o foco se perderia e o Tab não entraria na lista.
    if (items.length && active < start) indexes.unshift(active);
    if (items.length && active >= end) indexes.push(active);
    const isSelected = this.isSelected();
    return indexes.map((index) => {
      const item = items[index];
      return { item, index, key: this.itemKey()(item), active: index === active, selected: isSelected ? isSelected(item, index) : null, offset: ru(index * this.itemSize()) };
    });
  });

  private previous: readonly T[] = [];
  private notifiedEnd: unknown = this;

  constructor() {
    const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
    effect(() => {
      const items = this.items();
      untracked(() => {
        if (isBrowser) this.follow(this.previous, items);
        this.previous = items;
      });
    });
    effect(() => {
      const items = this.items();
      const { end } = this.range();
      if (!this.rowPx() || !items.length || end < items.length - END_THRESHOLD) return;
      untracked(() => {
        const last = this.itemKey()(items[items.length - 1]);
        if (last === this.notifiedEnd) return;
        this.notifiedEnd = last;
        this.endReached.emit();
      });
    });

    if (!isBrowser) return;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.measure();
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.measure());
      observer.observe(this.host);
      // Muda com a quantidade de itens, com `itemSize` e com a unidade responsiva.
      observer.observe(this.canvas().nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  /** Rola até a linha. `nearest` só rola se ela não estiver inteira à vista. */
  scrollToIndex(index: number, align: 'nearest' | 'start' = 'nearest'): void {
    this.measure();
    const rowPx = this.rowPx();
    if (!rowPx) return;
    const top = index * rowPx;
    const bottom = top + rowPx - this.host.clientHeight;
    const current = this.host.scrollTop;
    if (align === 'start' || top < current) this.host.scrollTop = top;
    else if (bottom > current) this.host.scrollTop = bottom;
    this.onScroll();
  }

  /** Move a linha ativa, rola até ela e põe o foco nela. */
  focusIndex(index: number): void {
    const last = this.items().length - 1;
    if (last < 0) return;
    const target = Math.max(0, Math.min(index, last));
    this.activeIndex.set(target);
    this.scrollToIndex(target);
    this.focusActive();
  }

  protected onScroll(): void {
    this.scrollTop.set(this.host.scrollTop);
  }

  protected onClick(event: MouseEvent, index: number): void {
    const inner = (event.target as Element).closest(INTERACTIVE);
    if (inner && this.host.contains(inner)) return;
    this.activated.emit({ item: this.items()[index], index, event });
  }

  protected onKeydown(event: KeyboardEvent, index: number): void {
    if (event.target !== event.currentTarget || event.altKey) return;
    const page = Math.max(1, Math.floor(this.viewport() / (this.rowPx() || 1)) - 1);
    const moves: Record<string, number> = { ArrowDown: index + 1, ArrowUp: index - 1, PageDown: index + page, PageUp: index - page, Home: 0, End: this.items().length - 1 };
    if (event.key in moves) this.focusIndex(moves[event.key]);
    else if (event.key === 'Enter') this.activated.emit({ item: this.items()[index], index, event });
    else if (event.key === ' ') this.toggled.emit({ item: this.items()[index], index, event });
    else return;
    event.preventDefault();
  }

  private measure(): void {
    const count = this.items().length;
    const height = this.canvas().nativeElement.getBoundingClientRect().height;
    if (count && height) this.rowPx.set(height / count);
    this.viewport.set(this.host.clientHeight);
    this.onScroll();
  }

  /** A lista mudou: a linha ativa e a primeira visível continuam sendo os mesmos itens. */
  private follow(before: readonly T[], after: readonly T[]): void {
    if (!before.length) return;
    const keyOf = this.itemKey();
    const indexOf = (index: number): number => {
      if (index >= before.length) return -1;
      const key = keyOf(before[index]);
      if (index < after.length && keyOf(after[index]) === key) return index;
      return after.findIndex((item) => keyOf(item) === key);
    };

    const old = Math.max(0, Math.min(this.activeIndex(), before.length - 1));
    const moved = indexOf(old);
    this.activeIndex.set(moved >= 0 ? moved : Math.max(0, Math.min(old, after.length - 1)));

    const hadFocus = this.host.contains(this.host.ownerDocument.activeElement);
    const rowPx = this.rowPx();
    const first = rowPx ? Math.floor(this.host.scrollTop / rowPx) : 0;
    const anchor = this.host.scrollTop > 0 ? indexOf(first) : -1;
    const shift = anchor >= 0 ? (anchor - first) * rowPx : 0;
    if (!hadFocus && !shift) return;
    afterNextRender(
      () => {
        if (shift) {
          this.host.scrollTop += shift;
          this.onScroll();
        }
        // A linha com o foco saiu da lista: o foco vai para a que ficou no lugar.
        if (hadFocus && !this.host.contains(this.host.ownerDocument.activeElement)) this.focusActive();
      },
      { injector: this.injector },
    );
  }

  private focusActive(): void {
    afterNextRender(() => this.host.querySelector<HTMLElement>('.row[data-active]')?.focus({ preventScroll: true }), { injector: this.injector });
  }
}
