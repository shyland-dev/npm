import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ShyCommand } from '../../interfaces/command-palette/command-palette.interface';
import { OverlayService } from '../../overlay/overlay.service';
import { CommandPaletteService } from '../../services/command-palette/command-palette.service';

describe('CommandPaletteService', () => {
  let palette: CommandPaletteService;
  let trigger: HTMLButtonElement;
  let ran: string[];
  let commands: ShyCommand[];

  const settle = async () => {
    TestBed.inject(ApplicationRef).tick();
    await new Promise((resolve) => setTimeout(resolve));
  };
  const field = () => document.querySelector<HTMLInputElement>('shy-command-palette input')!;
  const options = () => Array.from(document.querySelectorAll<HTMLElement>('shy-command-palette [role=option]'));
  const labels = () => options().map((option) => option.querySelector('.option-label')!.textContent);
  const activeLabel = () => document.getElementById(field().getAttribute('aria-activedescendant')!)?.querySelector('.option-label')?.textContent;
  const type = async (text: string) => {
    field().value = text;
    field().dispatchEvent(new Event('input'));
    await settle();
  };
  const key = async (name: string, init: KeyboardEventInit = {}, target: EventTarget = field()) => {
    const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    await settle();
    return event;
  };

  beforeEach(() => {
    ran = [];
    const run = (id: string) => () => ran.push(id);
    commands = [
      { id: 'reply', label: 'Responder', group: 'Mensagem', disabled: true },
      { id: 'archive', label: 'Arquivar', group: 'Mensagem', icon: 'archive', shortcut: ['E'], keywords: ['guardar'], run: run('archive') },
      { id: 'spam', label: 'Não é spam', group: 'Mensagem', run: run('spam') },
      { id: 'archived', label: 'Ir para arquivados', group: 'Navegação', run: run('archived') },
    ];
    palette = TestBed.inject(CommandPaletteService);
    trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();
  });

  afterEach(async () => {
    await TestBed.inject(OverlayService).closeAll(false);
    trigger.remove();
  });

  it('diálogo com nome, foco no campo, grupos e o primeiro comando disponível ativo', async () => {
    void palette.open({ commands, label: 'Comandos' });
    await settle();
    expect(document.querySelector('.shy-overlay-pane')!.getAttribute('aria-label')).toBe('Comandos');
    expect(document.activeElement).toBe(field());
    const [first] = Array.from(document.querySelectorAll('shy-command-palette [role=group]'));
    expect(document.getElementById(first.getAttribute('aria-labelledby')!)!.textContent).toBe('Mensagem');
    expect(activeLabel()).toBe('Arquivar');
    expect(options()[0].getAttribute('aria-disabled')).toBe('true');
    expect(options()[1].querySelector('kbd')!.textContent).toBe('E');
  });

  it('busca sem acento, em qualquer ordem e por palavra-chave, com o melhor primeiro', async () => {
    void palette.open({ commands, emptyText: 'Nada' });
    await settle();
    await type('arq');
    expect(labels()).toEqual(['Arquivar', 'Ir para arquivados']);
    await type('ir arq');
    expect(labels()).toEqual(['Ir para arquivados']);
    await type('SPAM nao');
    expect(labels()).toEqual(['Não é spam']);
    await type('guardar');
    expect(labels()).toEqual(['Arquivar']);
    await type('xyz');
    expect(labels()).toEqual([]);
    expect(field().hasAttribute('aria-activedescendant')).toBe(false);
    expect(document.querySelector('shy-command-palette [role=status]')!.textContent).toBe('Nada');
  });

  it('setas pulam o desabilitado e dão a volta; Enter executa depois de devolver o foco', async () => {
    commands[1].run = () => ran.push(document.activeElement === trigger ? 'com foco' : 'sem foco');
    const result = palette.open({ commands });
    await settle();
    await key('ArrowUp');
    expect(activeLabel()).toBe('Ir para arquivados');
    await key('ArrowDown');
    expect(activeLabel()).toBe('Arquivar');
    await key('Enter', { isComposing: true });
    expect(ran).toEqual([]);
    await key('Enter');
    expect((await result)?.id).toBe('archive');
    expect(ran).toEqual(['com foco']);
  });

  it('clique executa; no desabilitado, nada acontece; Esc fecha sem executar', async () => {
    const result = palette.open({ commands });
    await settle();
    options()[0].click();
    await settle();
    expect(field()).not.toBeNull();
    options()[2].click();
    expect((await result)?.id).toBe('spam');

    const cancelled = palette.open({ commands });
    await settle();
    await key('Escape');
    expect(await cancelled).toBeUndefined();
    expect(ran).toEqual(['spam']);
  });

  it('listen abre e fecha com Ctrl+K, não abre sobre outro diálogo e para de ouvir', async () => {
    const stop = palette.listen(() => ({ commands }));
    expect((await key('k', { ctrlKey: true }, document.body)).defaultPrevented).toBe(true);
    expect(field()).not.toBeNull();
    await key('k', { ctrlKey: true });
    await settle();
    expect(field()).toBeNull();
    expect((await key('k', {}, document.body)).defaultPrevented).toBe(false);

    TestBed.inject(OverlayService).modalOpen.set(true);
    await key('k', { metaKey: true }, document.body);
    expect(field()).toBeNull();
    TestBed.inject(OverlayService).modalOpen.set(false);

    stop();
    expect((await key('k', { ctrlKey: true }, document.body)).defaultPrevented).toBe(false);
  });
});
