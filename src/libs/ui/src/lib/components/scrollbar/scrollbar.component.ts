import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, DOCUMENT, ElementRef, PLATFORM_ID, afterNextRender, inject, signal, viewChild } from '@angular/core';

/** Tempo em destaque depois da última rolagem. */
const ACTIVE_MS = 900;

/**
 * Barra de rolagem da página, por cima do conteúdo: some a faixa vazia que a barra nativa reserva ao lado do cabeçalho e
 * do rodapé. Use uma vez, na raiz do app: `<shy-scrollbar />`.
 *
 * A rolagem continua sendo a do navegador (roda, toque, teclado, leitor de tela); este componente só desenha a posição e
 * aceita arrastar o polegar ou clicar no trilho para avançar uma tela. Por isso é decorativo (`aria-hidden`) e fora do Tab.
 * Só entra com mouse ou touchpad: no toque a barra nativa já flutua, e com cores forçadas (alto contraste) a nativa fica.
 * Sem JavaScript ou no servidor, vale a barra nativa.
 */
@Component({
  selector: 'shy-scrollbar',
  exportAs: 'shyScrollbar',
  templateUrl: './scrollbar.component.html',
  styleUrl: './scrollbar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '[attr.data-scrollable]': 'scrollable() ? "" : null',
    '[attr.data-active]': 'active() || dragging() ? "" : null',
    '[style.--_size]': 'size()',
    '[style.--_progress]': 'progress()',
    '(pointerdown)': 'onTrack($event)',
  },
})
export class ScrollbarComponent {
  private readonly document = inject(DOCUMENT);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly thumb = viewChild.required<ElementRef<HTMLElement>>('thumb');

  protected readonly scrollable = signal(false);
  /** Parte visível da página, de 0 a 1 (altura do polegar). */
  protected readonly size = signal(1);
  /** Quanto já rolou, de 0 a 1. */
  protected readonly progress = signal(0);
  protected readonly active = signal(false);
  protected readonly dragging = signal(false);
  private grab: { y: number; top: number } | null = null;

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const root = this.document.documentElement;
      const view = this.document.defaultView!;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const onScroll = () => {
        this.measure();
        this.active.set(true);
        clearTimeout(timer);
        timer = setTimeout(() => this.active.set(false), ACTIVE_MS);
      };
      const measure = () => this.measure();
      // Esconde a barra nativa da página (styles/base.css) só enquanto esta existe.
      root.setAttribute('data-shy-scrollbar', '');
      view.addEventListener('scroll', onScroll, { passive: true });
      view.addEventListener('resize', measure);
      // O conteúdo cresce e encolhe sem evento de rolagem (rota nova, lista carregada).
      const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
      observer?.observe(root);
      observer?.observe(this.document.body);
      this.measure();
      destroyRef.onDestroy(() => {
        clearTimeout(timer);
        root.removeAttribute('data-shy-scrollbar');
        view.removeEventListener('scroll', onScroll);
        view.removeEventListener('resize', measure);
        observer?.disconnect();
      });
    });
  }

  private measure(): void {
    const { scrollTop, scrollHeight, clientHeight } = this.document.documentElement;
    const range = scrollHeight - clientHeight;
    // Menos de 1: arredondamento do zoom do navegador, não há o que rolar.
    this.scrollable.set(range > 1);
    this.size.set(scrollHeight ? Math.min(1, clientHeight / scrollHeight) : 1);
    this.progress.set(range > 0 ? Math.min(1, Math.max(0, scrollTop / range)) : 0);
  }

  /** Trilho: avança ou volta uma tela na direção do clique, como a barra nativa. */
  protected onTrack(event: PointerEvent): void {
    if (event.button !== 0) return;
    // Sem isto o clique tiraria o foco e a seleção do texto.
    event.preventDefault();
    const { top } = this.thumb().nativeElement.getBoundingClientRect();
    const page = this.document.documentElement.clientHeight * 0.9;
    this.document.defaultView!.scrollBy({ top: event.clientY < top ? -page : page });
  }

  protected onGrab(event: PointerEvent): void {
    event.stopPropagation();
    if (event.button !== 0) return;
    event.preventDefault();
    this.thumb().nativeElement.setPointerCapture(event.pointerId);
    this.grab = { y: event.clientY, top: this.document.documentElement.scrollTop };
    this.dragging.set(true);
  }

  protected onDrag(event: PointerEvent): void {
    if (!this.grab) return;
    const { scrollHeight, clientHeight } = this.document.documentElement;
    const free = this.el.clientHeight - this.thumb().nativeElement.offsetHeight;
    if (free <= 0) return;
    const moved = (event.clientY - this.grab.y) / free;
    this.document.defaultView!.scrollTo({ top: this.grab.top + moved * (scrollHeight - clientHeight), behavior: 'instant' });
  }

  protected onRelease(): void {
    this.grab = null;
    this.dragging.set(false);
  }
}
