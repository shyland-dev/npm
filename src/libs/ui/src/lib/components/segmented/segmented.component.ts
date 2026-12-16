import { booleanAttribute, ChangeDetectionStrategy, Component, forwardRef, input } from '@angular/core';
import { ShySegmentedSize } from '../../types/segmented/segmented.type';
import { RadioGroupBase } from '../radio/radio-group-base';
import { SHY_RADIO_GROUP } from '../radio/radio.token';

/**
 * Seletor segmentado: poucas opções lado a lado, sempre com uma marcada (modo de exibição, filtro, tema).
 * É um `radiogroup` de radios nativos, como o `shy-radio-group`: Tab entra na opção marcada e as setas movem e selecionam.
 * Valor por `[(value)]` ou `ngModel`/`formControl`; o tipo de `(valueChange)` vem do `[value]`. Sem espaço para todas as opções, elas quebram a linha.
 *
 * Dê um nome ao grupo com `label` (`aria-label`) ou use dentro do `shy-form-field`. Para trocar painéis, use `shy-tabs`.
 */
@Component({
  selector: 'shy-segmented',
  exportAs: 'shySegmented',
  template: '<ng-content />',
  styleUrl: './segmented.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: SHY_RADIO_GROUP, useExisting: forwardRef(() => SegmentedComponent) }],
  host: {
    '[attr.data-size]': 'size()',
    '[attr.data-block]': 'block() ? "" : null',
  },
})
export class SegmentedComponent<T = unknown> extends RadioGroupBase<T> {
  readonly size = input<ShySegmentedSize>('md');
  /** Ocupa a largura toda, com as opções do mesmo tamanho. */
  readonly block = input(false, { transform: booleanAttribute });
}
