import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { VirtualItemDirective } from './virtual-item.directive';
import { VirtualListComponent } from './virtual-list.component';

interface Row {
  id: number;
}
const rowsOf = (from: number, count: number): Row[] => Array.from({ length: count }, (_, i) => ({ id: from + i }));
const ROW = 20;
const VIEWPORT = 200;

@Component({
  imports: [VirtualListComponent, VirtualItemDirective],
  template: `
    <shy-virtual-list label="Linhas" [items]="items()" [itemSize]="10" [itemKey]="keyOf" [isSelected]="isSelected" [(activeIndex)]="active" (activated)="log.push('abrir ' + $event.item.id)" (toggled)="log.push('marcar ' + $event.item.id)" (endReached)="ends = ends + 1">
      <ng-template [shyVirtualItem]="items()" let-row let-active="active"
        ><button [tabindex]="active ? 0 : -1">{{ row.id.toFixed(0) }}</button></ng-template
      >
    </shy-virtual-list>
  `,
})
class Host {
  readonly items = signal(rowsOf(0, 1000));
  readonly active = signal(0);
  readonly picked = signal(-1);
  readonly list = viewChild.required(VirtualListComponent);
  readonly log: string[] = [];
  ends = 0;
  readonly keyOf = (row: Row) => row.id;
  readonly isSelected = (row: Row) => row.id === this.picked();
}

describe('VirtualListComponent', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    document.body.append(fixture.nativeElement);
    const root = fixture.nativeElement.querySelector('shy-virtual-list') as HTMLElement;
    const host = fixture.componentInstance;
    // O happy-dom não calcula layout.
    Object.defineProperty(root, 'clientHeight', { value: VIEWPORT });
    const canvas = root.querySelector<HTMLElement>('.canvas') ?? null;
    const refresh = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
    };
    const mock = (el: HTMLElement) => (el.getBoundingClientRect = () => ({ height: host.items().length * ROW }) as DOMRect);
    if (canvas) mock(canvas);
    await refresh();
    mock(root.querySelector<HTMLElement>('.canvas')!);
    host.list().scrollToIndex(0);
    await refresh();
    const rows = () => Array.from(root.querySelectorAll<HTMLElement>('[role=row]'));
    const scroll = async (top: number) => {
      root.scrollTop = top;
      root.dispatchEvent(new Event('scroll'));
      await refresh();
    };
    const key = async (name: string, target: Element = document.activeElement!) => {
      const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      await refresh();
      return event.defaultPrevented;
    };
    return { host, root, rows, ids: () => rows().map((row) => Number(row.textContent)), scroll, key, refresh };
  }
  const focused = () => Number(document.activeElement?.textContent);

  afterEach(() => document.body.replaceChildren());

  it('grid com nome, total e posição, e só as linhas próximas da vista', async () => {
    const { root, rows, ids, scroll } = await render();
    const grid = root.querySelector('[role=grid]')!;
    expect(grid.getAttribute('aria-label')).toBe('Linhas');
    expect(grid.getAttribute('aria-rowcount')).toBe('1000');
    expect(rows().length).toBeLessThan(25);
    await scroll(500 * ROW);
    expect(ids()).toContain(500);
    expect(ids()).toContain(509);
    expect(rows().length).toBeLessThan(30);
    expect(
      rows()
        .find((row) => row.textContent === '500')!
        .getAttribute('aria-rowindex'),
    ).toBe('501');
  });

  it('a linha ativa fica no DOM fora da vista e é a única no Tab', async () => {
    const { rows, ids, scroll } = await render();
    await scroll(500 * ROW);
    expect(ids()[0]).toBe(0);
    expect(
      rows()
        .filter((row) => row.tabIndex === 0)
        .map((row) => row.textContent),
    ).toEqual(['0']);
    expect(rows().filter((row) => row.querySelector('button')!.tabIndex === 0)).toHaveLength(1);
  });

  it('teclado move o foco e rola até a linha', async () => {
    const { host, root, rows, key } = await render();
    rows()[0].focus();
    await key('ArrowDown');
    expect(focused()).toBe(1);
    await key('End');
    expect(focused()).toBe(999);
    expect(root.scrollTop).toBe(1000 * ROW - VIEWPORT);
    await key('ArrowDown');
    expect(focused()).toBe(999);
    await key('PageUp');
    expect(focused()).toBe(990);
    await key('Home');
    expect([focused(), root.scrollTop, host.active()]).toEqual([0, 0, 0]);
  });

  it('Enter e clique abrem, Espaço marca; controles da linha ficam com as teclas e os cliques deles', async () => {
    const { host, rows, key } = await render();
    rows()[2].focus();
    await key('Enter');
    await key(' ');
    rows()[3].click();
    expect(host.log).toEqual(['abrir 2', 'marcar 2', 'abrir 3']);
    const button = rows()[2].querySelector('button')!;
    button.focus();
    expect(await key('Enter', button)).toBe(false);
    expect(await key('ArrowDown', button)).toBe(false);
    button.click();
    expect(host.log).toHaveLength(3);
  });

  it('aria-selected acompanha o estado', async () => {
    const { host, rows, refresh } = await render();
    host.picked.set(1);
    await refresh();
    expect(
      rows()
        .slice(0, 3)
        .map((row) => row.getAttribute('aria-selected')),
    ).toEqual(['false', 'true', 'false']);
  });

  it('itens novos no topo não mudam a linha ativa, o foco nem o que está à vista', async () => {
    const { host, root, key, scroll, rows, refresh } = await render();
    rows()[0].focus();
    await scroll(100 * ROW);
    host.list().focusIndex(103);
    await refresh();
    host.items.set([...rowsOf(-3, 3), ...host.items()]);
    await refresh();
    expect(host.active()).toBe(106);
    expect(focused()).toBe(103);
    expect(root.scrollTop).toBe(103 * ROW);
    await key('ArrowDown');
    expect(focused()).toBe(104);
  });

  it('no topo, os itens novos aparecem', async () => {
    const { host, root, ids, refresh } = await render();
    host.items.set([...rowsOf(-2, 2), ...host.items()]);
    await refresh();
    expect(root.scrollTop).toBe(0);
    expect(ids()[0]).toBe(-2);
  });

  it('ao remover a linha com foco, ele vai para a que ficou no lugar; sem foco, não o rouba', async () => {
    const { host, rows, refresh } = await render();
    rows()[4].focus();
    host.items.set(host.items().filter((row) => row.id !== 4));
    await refresh();
    expect(focused()).toBe(5);
    (document.activeElement as HTMLElement).blur();
    host.items.set(host.items().filter((row) => row.id !== 5));
    await refresh();
    expect(document.activeElement).toBe(document.body);
    host.items.set([]);
    await refresh();
    expect(rows()).toHaveLength(0);
    host.items.set(rowsOf(0, 3));
    await refresh();
    expect(rows()).toHaveLength(3);
  });

  it('endReached avisa uma vez por último item, inclusive em outra lista do mesmo tamanho', async () => {
    const { host, scroll, refresh } = await render();
    expect(host.ends).toBe(0);
    await scroll(1000 * ROW - VIEWPORT);
    await scroll(1000 * ROW - VIEWPORT - 1);
    expect(host.ends).toBe(1);
    host.items.set(rowsOf(5000, 1000));
    await refresh();
    expect(host.ends).toBe(2);
  });
});
