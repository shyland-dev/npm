import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, signal } from '@angular/core';
import { ShyCommand, ShyCommandPaletteOptions } from '../../interfaces/command-palette/command-palette.interface';
import { SHY_OVERLAY_DATA, ShyOverlayRef } from '../../overlay/overlay-ref';
import { fold } from '../../utils/fold';
import { IconComponent } from '../icon/icon.component';

let nextId = 0;

/** Quanto menor, melhor: começo do nome, começo de uma palavra do nome, meio do nome, só nas palavras-chave ou no grupo. */
function rank(command: ShyCommand, words: readonly string[]): number {
  const label = fold(command.label);
  const all = fold([command.label, command.group ?? '', ...(command.keywords ?? [])].join(' '));
  if (!words.every((word) => all.includes(word))) return -1;
  if (label.startsWith(words.join(' '))) return 0;
  if (words.every((word) => ` ${label}`.includes(` ${word}`))) return 1;
  return words.every((word) => label.includes(word)) ? 2 : 3;
}

/** Conteúdo de `CommandPaletteService.open()`. Interno (não exportado). */
@Component({
  selector: 'shy-command-palette',
  imports: [IconComponent],
  templateUrl: './command-palette.component.html',
  styleUrl: './command-palette.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommandPaletteComponent {
  private readonly ref = inject<ShyOverlayRef<ShyCommand>>(ShyOverlayRef);
  protected readonly data = inject<ShyCommandPaletteOptions>(SHY_OVERLAY_DATA);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly listId = `shy-command-palette-${nextId++}`;
  protected readonly query = signal('');
  private readonly chosen = signal(-1);

  /** Comandos encontrados por grupo; o grupo com o melhor resultado vem primeiro. */
  protected readonly groups = computed(() => {
    const words = fold(this.query()).split(/\s+/).filter(Boolean);
    const found = words.length
      ? this.data.commands
          .map((command) => ({ command, rank: rank(command, words) }))
          .filter((item) => item.rank >= 0)
          .sort((a, b) => a.rank - b.rank)
          .map((item) => item.command)
      : this.data.commands;
    const groups = new Map<string, ShyCommand[]>();
    for (const command of found) groups.set(command.group ?? '', [...(groups.get(command.group ?? '') ?? []), command]);
    let index = 0;
    return [...groups].map(([name, commands]) => ({ name, options: commands.map((command) => ({ command, index: index++ })) }));
  });
  protected readonly visible = computed(() => this.groups().flatMap((group) => group.options.map((option) => option.command)));
  /** Sem escolha pelo teclado ou mouse, vale o primeiro que pode ser usado. */
  protected readonly active = computed(() => {
    const chosen = this.chosen();
    return chosen >= 0
      ? chosen
      : Math.max(
          0,
          this.visible().findIndex((command) => !command.disabled),
        );
  });

  protected optionId(index: number): string {
    return `${this.listId}-${index}`;
  }

  protected onInput(text: string): void {
    this.query.set(text);
    this.chosen.set(-1);
    this.reveal();
  }

  protected hover(index: number): void {
    if (!this.visible()[index].disabled) this.chosen.set(index);
  }

  protected onKeydown(event: KeyboardEvent): void {
    // Enter e setas também servem para compor texto (japonês, chinês).
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowDown') this.move(1);
    else if (event.key === 'ArrowUp') this.move(-1);
    else if (event.key === 'Enter') this.choose(this.active());
    else return;
    event.preventDefault();
  }

  protected choose(index: number): void {
    const command = this.visible()[index];
    if (command && !command.disabled) void this.ref.close(command);
  }

  private move(delta: 1 | -1): void {
    const commands = this.visible();
    let index = this.active();
    for (let step = 0; step < commands.length; step++) {
      index = (index + delta + commands.length) % commands.length;
      if (!commands[index].disabled) break;
    }
    this.chosen.set(index);
    this.reveal();
  }

  private reveal(): void {
    queueMicrotask(() => this.host.querySelector(`#${this.optionId(this.active())}`)?.scrollIntoView?.({ block: 'nearest' }));
  }
}
