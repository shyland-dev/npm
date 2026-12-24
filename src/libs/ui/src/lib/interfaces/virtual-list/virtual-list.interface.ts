/** Contexto do `<ng-template shyVirtualItem>`. */
export interface ShyVirtualItemContext<T = unknown> {
  $implicit: T;
  index: number;
  /** É a linha alcançada pelo Tab. Use para deixar fora do Tab os controles das outras linhas. */
  active: boolean;
}

/** Linha acionada por clique ou teclado. O evento traz os modificadores (Ctrl, Shift). */
export interface ShyVirtualListEvent<T = unknown> {
  item: T;
  index: number;
  event: Event;
}
