import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ShySplitterOrientation, ShySplitterPane } from '../../types/splitter/splitter.type';
import { SplitterComponent } from './splitter.component';

@Component({
  imports: [SplitterComponent],
  template: `
    <shy-splitter label="Largura" [(size)]="size" [min]="20" [max]="70" [step]="5" [only]="only()" [orientation]="orientation()" [dir]="dir()" (resized)="saved.push($event)">
      <p slot="start">a</p>
      <p slot="end">b</p>
    </shy-splitter>
  `,
})
class Host {
  readonly size = signal(40);
  readonly only = signal<ShySplitterPane | undefined>(undefined);
  readonly orientation = signal<ShySplitterOrientation>('horizontal');
  readonly dir = signal('ltr');
  readonly saved: number[] = [];
}

describe('SplitterComponent', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    const refresh = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
    };
    await refresh();
    document.body.append(fixture.nativeElement);
    const root = fixture.nativeElement.querySelector('shy-splitter') as HTMLElement;
    root.getBoundingClientRect = () => ({ left: 100, right: 1100, top: 0, bottom: 500, width: 1000, height: 500 }) as DOMRect;
    const separator = root.querySelector<HTMLElement>('[role=separator]')!;
    const key = async (name: string) => {
      const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
      separator.dispatchEvent(event);
      await refresh();
      return event.defaultPrevented;
    };
    const pointer = (type: string, clientX: number, clientY = 0) => separator.dispatchEvent(new PointerEvent(type, { clientX, clientY, button: 0, isPrimary: true, pointerId: 1, bubbles: true, cancelable: true }));
    return { host: fixture.componentInstance, root, separator, key, pointer, refresh, panes: Array.from(root.querySelectorAll<HTMLElement>('.pane')) };
  }

  afterEach(() => document.body.replaceChildren());

  it('separador com nome, valor, limites e o painel que controla', async () => {
    const { separator, panes } = await render();
    expect(separator.getAttribute('aria-label')).toBe('Largura');
    expect(separator.getAttribute('aria-orientation')).toBe('vertical');
    expect(['now', 'min', 'max'].map((name) => separator.getAttribute(`aria-value${name}`))).toEqual(['40', '20', '70']);
    expect(separator.getAttribute('aria-controls')).toBe(panes[0].id);
  });

  it('teclado: setas, limites e tamanho inicial', async () => {
    const { host, key } = await render();
    await key('ArrowRight');
    expect(host.size()).toBe(45);
    await key('ArrowLeft');
    await key('ArrowLeft');
    expect(host.size()).toBe(35);
    await key('End');
    await key('ArrowRight');
    expect(host.size()).toBe(70);
    await key('Home');
    expect(host.size()).toBe(20);
    await key('Enter');
    expect(host.size()).toBe(40);
    expect(host.saved).toEqual([45, 40, 35, 70, 70, 20, 40]);
    expect(await key('ArrowDown')).toBe(false);
  });

  it('arrasta, respeita os limites e avisa só no fim', async () => {
    const { host, root, pointer, refresh } = await render();
    pointer('pointermove', 900);
    expect(host.size()).toBe(40);
    pointer('pointerdown', 500);
    pointer('pointermove', 600);
    await refresh();
    expect(host.size()).toBe(50);
    expect(root.hasAttribute('data-dragging')).toBe(true);
    pointer('pointermove', 1090);
    expect(host.size()).toBe(70);
    expect(host.saved).toEqual([]);
    pointer('pointerup', 1090);
    await refresh();
    expect(host.saved).toEqual([70]);
    expect(root.hasAttribute('data-dragging')).toBe(false);
    // Clique sem mover não conta como mudança.
    pointer('pointerdown', 500);
    pointer('pointerup', 500);
    expect(host.saved).toEqual([70]);
  });

  it('na vertical usa a altura e as setas para cima e para baixo', async () => {
    const { host, separator, pointer, key, refresh } = await render();
    host.orientation.set('vertical');
    await refresh();
    expect(separator.getAttribute('aria-orientation')).toBe('horizontal');
    pointer('pointerdown', 0, 200);
    pointer('pointermove', 0, 250);
    pointer('pointerup', 0, 250);
    expect(host.size()).toBe(50);
    await key('ArrowDown');
    expect(host.size()).toBe(55);
  });

  it('only mostra um painel sem recriar o outro', async () => {
    const { host, separator, panes, refresh } = await render();
    const kept = panes[1].firstElementChild;
    host.only.set('start');
    await refresh();
    expect([panes[0].hidden, separator.hidden, panes[1].hidden]).toEqual([false, true, true]);
    host.only.set('end');
    await refresh();
    expect([panes[0].hidden, panes[1].hidden]).toEqual([true, false]);
    expect(panes[1].firstElementChild).toBe(kept);
  });
});
