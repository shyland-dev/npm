import { Component, signal } from '@angular/core';
import { SegmentedComponent, SegmentedItemComponent, ShySplitterPane, SplitterComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-splitter-page',
  imports: [SplitterComponent, SegmentedComponent, SegmentedItemComponent],
  templateUrl: './splitter.html',
})
export class SplitterPage {
  protected readonly size = signal(35);
  protected readonly only = signal<ShySplitterPane | undefined>(undefined);
}
