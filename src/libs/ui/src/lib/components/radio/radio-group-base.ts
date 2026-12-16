import { computed, Directive, model } from '@angular/core';
import { ControlBase } from '../toggle/control-base';
import { ShyRadioGroupContext } from './radio.token';

let nextId = 0;

/** Base interna dos grupos de escolha única sobre radios nativos (RadioGroup e Segmented): valor, `name` compartilhado e ARIA. Não é exportada. */
@Directive({
  host: {
    role: 'radiogroup',
    '[attr.id]': 'id()',
    '[attr.data-disabled]': 'isDisabled() ? "" : null',
    '[attr.data-invalid]': 'showInvalid() ? "" : null',
    '[attr.aria-label]': 'label() ?? null',
    '[attr.aria-labelledby]': 'label() ? null : (field?.labelId() ?? null)',
    '[attr.aria-required]': 'required() ? "true" : null',
    '[attr.aria-disabled]': 'isDisabled() ? "true" : null',
    '[attr.aria-invalid]': 'showInvalid() ? "true" : null',
    '[attr.aria-describedby]': 'field?.describedBy() ?? null',
    '[attr.aria-errormessage]': 'showInvalid() ? (field?.errorId() ?? null) : null',
    '(focusout)': 'leaving($event)',
  },
})
export abstract class RadioGroupBase<T> extends ControlBase<T> implements ShyRadioGroupContext {
  /** Valor da opção marcada. `undefined` = nenhuma. */
  readonly value = model<T>(undefined as T);

  private readonly generatedName = `shy-radio-group-${nextId++}`;
  /** `name` nativo compartilhado pelos radios (é o que liga as setas); `name` do grupo ou um gerado. */
  readonly groupName = computed(() => this.name() || this.generatedName);

  writeValue(value: unknown): void {
    this.value.set(value as T);
  }

  select(value: unknown): void {
    this.value.set(value as T);
    this.onChange(value as T);
  }

  /** Só marca como tocado quando o foco sai do grupo (não ao mover entre radios). */
  protected leaving(event: FocusEvent): void {
    if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) this.touched();
  }
}
