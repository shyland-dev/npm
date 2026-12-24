import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { CommandPaletteComponent } from '../../components/command-palette/command-palette.component';
import { ShyCommand, ShyCommandPaletteOptions } from '../../interfaces/command-palette/command-palette.interface';
import { ShyOverlayRef } from '../../overlay/overlay-ref';
import { OverlayService } from '../../overlay/overlay.service';

/**
 * Paleta de comandos: um campo que encontra ações pelo nome, em um diálogo modal.
 *
 * ```ts
 * const stop = palette.listen(() => ({ label: 'Comandos', commands: this.commands() }));
 * ```
 *
 * A busca ignora acento e caixa, e aceita as palavras em qualquer ordem. ↑/↓ movem, Enter executa, Esc fecha.
 */
@Injectable({ providedIn: 'root' })
export class CommandPaletteService {
  private readonly overlay = inject(OverlayService);
  private readonly doc = inject(DOCUMENT);
  private ref: ShyOverlayRef<ShyCommand> | null = null;

  /** Abre a paleta, executa o comando escolhido e resolve com ele. Resolve `undefined` se fechou sem escolha ou se já estava aberta. */
  async open(options: ShyCommandPaletteOptions): Promise<ShyCommand | undefined> {
    if (this.ref) return undefined;
    const ref = this.overlay.open<CommandPaletteComponent, unknown, ShyCommand>(CommandPaletteComponent, {
      layer: 'modal',
      modal: true,
      closeOnOutsideClick: true,
      ariaLabel: options.label ?? 'Commands',
      data: options,
    });
    this.ref = ref;
    const command = await ref.closed;
    this.ref = null;
    command?.run?.();
    return command;
  }

  close(): void {
    void this.ref?.close();
  }

  /** Abre e fecha com Ctrl+K (⌘K no Mac). As opções são lidas a cada abertura. Não abre sobre outro diálogo. Devolve a função que para de ouvir. */
  listen(options: () => ShyCommandPaletteOptions): () => void {
    const onKeydown = (event: KeyboardEvent): void => {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.defaultPrevented) return;
      // Também impede o atalho do navegador, que abriria a barra de endereço.
      event.preventDefault();
      if (event.repeat) return;
      if (this.ref) this.close();
      else if (!this.overlay.modalOpen()) void this.open(options());
    };
    this.doc.addEventListener('keydown', onKeydown);
    return () => this.doc.removeEventListener('keydown', onKeydown);
  }
}
