import { Directive, inject, input, TemplateRef } from '@angular/core';
import { ShyVirtualItemContext } from '../../interfaces/virtual-list/virtual-list.interface';

/** Conteúdo de cada linha do `shy-virtual-list`. Passe a lista em `[shyVirtualItem]` para o template saber o tipo do item. */
@Directive({ selector: 'ng-template[shyVirtualItem]' })
export class VirtualItemDirective<T = unknown> {
  /** Só para o tipo de `let-item`; o valor não é lido. */
  readonly shyVirtualItem = input<readonly T[] | ''>('');
  readonly template = inject<TemplateRef<ShyVirtualItemContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T>(_directive: VirtualItemDirective<T>, _context: unknown): _context is ShyVirtualItemContext<T> {
    return true;
  }
}
