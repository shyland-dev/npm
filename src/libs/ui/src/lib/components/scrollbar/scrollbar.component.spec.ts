import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ScrollbarComponent } from './scrollbar.component';

@Component({ imports: [ScrollbarComponent], template: '@if (on()) {<shy-scrollbar />}' })
class Host {
  readonly on = signal(true);
}

describe('ScrollbarComponent', () => {
  const root = document.documentElement;
  const layout = (values: { scrollTop?: number; scrollHeight?: number; clientHeight?: number }) => {
    for (const [name, value] of Object.entries(values)) Object.defineProperty(root, name, { configurable: true, writable: true, value });
  };

  async function render() {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    await fixture.whenStable();
    const bar = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('shy-scrollbar')!;
    const thumb = bar.querySelector<HTMLElement>('.thumb')!;
    thumb.setPointerCapture = vi.fn();
    return { fixture, bar, thumb };
  }
  const pointer = (type: string, clientY: number) => new MouseEvent(type, { clientY, button: 0, bubbles: true, cancelable: true });

  beforeEach(() => layout({ scrollTop: 0, scrollHeight: 4000, clientHeight: 1000 }));
  afterEach(() => {
    vi.restoreAllMocks();
    for (const name of ['scrollTop', 'scrollHeight', 'clientHeight']) Reflect.deleteProperty(root, name);
  });

  it('mostra a posição da página e acompanha a rolagem', async () => {
    const { fixture, bar } = await render();
    expect(bar.hasAttribute('data-scrollable')).toBe(true);
    expect(bar.style.getPropertyValue('--_size')).toBe('0.25');
    layout({ scrollTop: 1500 });
    window.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(bar.style.getPropertyValue('--_progress')).toBe('0.5');
    expect(bar.hasAttribute('data-active')).toBe(true);
  });

  it('some quando a página cabe na tela', async () => {
    layout({ scrollHeight: 1000 });
    const { bar } = await render();
    expect(bar.hasAttribute('data-scrollable')).toBe(false);
  });

  it('é decorativa e só tira a barra nativa enquanto existe', async () => {
    const { fixture, bar } = await render();
    expect(bar.getAttribute('aria-hidden')).toBe('true');
    expect(bar.querySelector('[tabindex], button, a')).toBeNull();
    expect(root.hasAttribute('data-shy-scrollbar')).toBe(true);
    fixture.componentInstance.on.set(false);
    fixture.detectChanges();
    expect(root.hasAttribute('data-shy-scrollbar')).toBe(false);
  });

  it('arrastar o polegar rola na proporção do trilho', async () => {
    const { bar, thumb } = await render();
    Object.defineProperty(bar, 'clientHeight', { value: 1000 });
    Object.defineProperty(thumb, 'offsetHeight', { value: 250 });
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => undefined);
    thumb.dispatchEvent(pointer('pointermove', 100));
    expect(scrollTo).not.toHaveBeenCalled();
    thumb.dispatchEvent(pointer('pointerdown', 100));
    thumb.dispatchEvent(pointer('pointermove', 475));
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 1500, behavior: 'instant' });
    thumb.dispatchEvent(pointer('pointerup', 475));
    thumb.dispatchEvent(pointer('pointermove', 600));
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('clicar no trilho avança ou volta quase uma tela', async () => {
    const { bar, thumb } = await render();
    vi.spyOn(thumb, 'getBoundingClientRect').mockReturnValue({ top: 300 } as DOMRect);
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => undefined);
    bar.dispatchEvent(pointer('pointerdown', 800));
    bar.dispatchEvent(pointer('pointerdown', 100));
    expect(scrollBy.mock.calls).toEqual([[{ top: 900 }], [{ top: -900 }]]);
  });
});
