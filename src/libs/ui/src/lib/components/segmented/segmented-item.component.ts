import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RadioComponent } from '../radio/radio.component';

/**
 * Opção de um `shy-segmented`, sobre `<input type="radio">` nativo (mesma API do `shy-radio`: `value`, `disabled`, `label`).
 * O conteúdo projetado pode ter ícone e texto. Só com ícone, informe `label` (`aria-label`).
 */
@Component({
  selector: 'shy-segmented-item',
  exportAs: 'shySegmentedItem',
  templateUrl: './segmented-item.component.html',
  styleUrl: './segmented-item.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SegmentedItemComponent extends RadioComponent {}
