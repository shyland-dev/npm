import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ButtonComponent, CommandPaletteService, ShyCommandPaletteOptions } from '@shyland-dev/ui';

@Component({
  selector: 'app-command-palette-page',
  imports: [ButtonComponent],
  templateUrl: './command-palette.html',
})
export class CommandPalettePage {
  protected readonly palette = inject(CommandPaletteService);
  protected readonly last = signal('none');

  constructor() {
    inject(DestroyRef).onDestroy(this.palette.listen(() => this.options()));
  }

  protected options(): ShyCommandPaletteOptions {
    const run = (name: string) => () => this.last.set(name);
    return {
      commands: [
        { id: 'archive', label: 'Archive', group: 'Message', icon: 'archive', shortcut: ['E'], keywords: ['done'], run: run('Archive') },
        { id: 'unread', label: 'Mark as unread', group: 'Message', icon: 'envelope', shortcut: ['U'], run: run('Mark as unread') },
        { id: 'undo', label: 'Undo (disabled)', group: 'Message', icon: 'arrow-counterclockwise', disabled: true },
        { id: 'inbox', label: 'Go to inbox', group: 'Navigation', icon: 'inbox', shortcut: ['G', 'I'], run: run('Go to inbox') },
        { id: 'settings', label: 'Open settings', group: 'Navigation', icon: 'gear', run: run('Open settings') },
      ],
    };
  }
}
