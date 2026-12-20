import { Component, inject } from '@angular/core';
import { ButtonComponent, SHY_OVERLAY_DATA, ShyOverlayLayer, ShyOverlayRef } from '@shyland-dev/ui';

export interface LayerDemoData {
  layer: ShyOverlayLayer;
  order: number;
}

/** Conteúdo de teste dos overlays da página de camadas. */
@Component({
  selector: 'app-layer-demo',
  imports: [ButtonComponent],
  template: `
    <div class="demo" [attr.data-layer]="data.layer">
      <span
        ><strong>{{ data.layer }}</strong> opened #{{ data.order }}</span
      >
      <button shyButton size="sm" variant="outline" type="button" (click)="ref.close()">Close</button>
    </div>
  `,
  styles: `
    .demo {
      display: flex;
      align-items: center;
      row-gap: var(--shy-space-4);
      column-gap: var(--shy-space-4);
      min-inline-size: calc(var(--shy-space-32) + var(--shy-space-32));
      padding-block-start: var(--shy-space-4);
      padding-inline-end: var(--shy-space-4);
      padding-block-end: var(--shy-space-4);
      padding-inline-start: var(--shy-space-4);
      border-width: var(--shy-border-width);
      border-style: solid;
      border-color: var(--shy-color-border-strong);
      border-start-start-radius: var(--shy-radius-lg);
      border-start-end-radius: var(--shy-radius-lg);
      border-end-end-radius: var(--shy-radius-lg);
      border-end-start-radius: var(--shy-radius-lg);
      background-color: var(--shy-color-surface-raised);
      background-image: none;
      box-shadow: var(--shy-shadow-3);
      justify-content: space-between;
    }
  `,
})
export class LayerDemo {
  protected readonly ref = inject(ShyOverlayRef);
  protected readonly data = inject<LayerDemoData>(SHY_OVERLAY_DATA);
}
