import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormFieldComponent, IconComponent, SegmentedComponent, SegmentedItemComponent, TooltipDirective } from '@shyland-dev/ui';

@Component({
  selector: 'app-segmented-page',
  imports: [SegmentedComponent, SegmentedItemComponent, IconComponent, TooltipDirective, FormFieldComponent, ReactiveFormsModule],
  templateUrl: './segmented.html',
})
export class SegmentedPage {
  protected readonly view = signal<string>('list');
  protected readonly form = new FormGroup({ period: new FormControl<string | null>(null, Validators.required) });
}
