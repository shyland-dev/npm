import { Directive, forwardRef, input, signal } from '@angular/core';
import { ShyInputSize } from '../../types/input/input.type';
import { SHY_FORM_FIELD, ShyFormFieldContext } from '../form-field/form-field.token';

/**
 * Contexto de campo só do `<input type="time">` do `shy-date-time-picker`. Sem ele, o input se ligaria ao `shy-form-field` que envolve
 * o componente inteiro. Interna, não exportada.
 */
@Directive({
  selector: '[shyTimeField]',
  providers: [{ provide: SHY_FORM_FIELD, useExisting: forwardRef(() => TimeFieldDirective) }],
})
export class TimeFieldDirective implements ShyFormFieldContext {
  readonly invalid = input(false);
  readonly errorId = input<string | null>(null);
  readonly describedBy = this.errorId;
  readonly labelId = signal(null);
  readonly size = signal<ShyInputSize>('md');

  attach(): void {}

  detach(): void {}
}
