import { ChangeDetectionStrategy, Component, forwardRef, input } from '@angular/core';
import { ShyRadioOrientation } from '../../types/radio/radio.type';
import { RadioGroupBase } from './radio-group-base';
import { SHY_RADIO_GROUP } from './radio.token';

/**
 * Grupo de `shy-radio`: `role="radiogroup"`, valor único por `[(value)]` ou `ngModel`/`formControl` (CVA com o `value` do radio).
 * Cada `shy-radio` é um `<input type="radio">` nativo com o mesmo `name`; o navegador cuida do roving tabindex
 * (Tab entra no marcado, ou no primeiro) e das setas, que movem e selecionam, pulando os desabilitados.
 *
 * Dê um nome ao grupo com `label` (`aria-label`) ou deixe o `shy-form-field` fazê-lo (`aria-labelledby` do rótulo do campo).
 */
@Component({
  selector: 'shy-radio-group',
  exportAs: 'shyRadioGroup',
  template: '<ng-content />',
  styleUrl: './radio-group.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: SHY_RADIO_GROUP, useExisting: forwardRef(() => RadioGroupComponent) }],
  host: { '[attr.data-orientation]': 'orientation()' },
})
export class RadioGroupComponent extends RadioGroupBase<unknown> {
  readonly orientation = input<ShyRadioOrientation>('vertical');
}
