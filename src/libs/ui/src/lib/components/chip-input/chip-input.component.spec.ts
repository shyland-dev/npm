import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ShyChip, ShyChipSuggestion } from '../../interfaces/chip-input/chip-input.interface';
import { OverlayService } from '../../overlay/overlay.service';
import { FormFieldComponent } from '../form-field/form-field.component';
import { ChipInputComponent } from './chip-input.component';

const parse = (text: string): ShyChip[] =>
  text
    .split(/[,;\n]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((value) => (value.includes('@') ? { value } : { value, error: 'Invalid address' }));

@Component({
  imports: [ChipInputComponent],
  template: `<shy-chip-input label="To" placeholder="Add" [(value)]="value" [parse]="parse" [suggestions]="suggestions()" (queryChange)="queries.push($event)" /><button id="after">x</button>`,
})
class Host {
  value = signal<readonly ShyChip[]>([]);
  suggestions = signal<readonly ShyChipSuggestion[]>([
    { value: 'ana@example.com', label: 'Ana' },
    { value: 'andre@example.com', label: 'André' },
  ]);
  queries: string[] = [];
  parse = parse;
}

@Component({
  imports: [ChipInputComponent, FormFieldComponent, ReactiveFormsModule],
  template: `<shy-form-field label="To" error="Add someone"><shy-chip-input [formControl]="control" required /></shy-form-field>`,
})
class FieldHost {
  control = new FormControl<readonly ShyChip[]>([], { nonNullable: true, validators: Validators.required });
}

async function settle(fixture: ComponentFixture<unknown>) {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

async function mount<T>(type: new () => T) {
  const fixture = TestBed.createComponent(type);
  document.body.append(fixture.nativeElement);
  await settle(fixture);
  const root = fixture.nativeElement as HTMLElement;
  const input = root.querySelector('[role="combobox"]') as HTMLInputElement;
  const write = async (text: string) => {
    input.focus();
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle(fixture);
  };
  const key = async (k: string, target: Element = document.activeElement!) => {
    const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    await settle(fixture);
    return event;
  };
  const chips = () => Array.from(root.querySelectorAll('.chip-input__chip-label')).map((el) => el.textContent);
  const removes = () => Array.from(root.querySelectorAll<HTMLButtonElement>('.chip-input__remove'));
  const options = () => Array.from(document.querySelectorAll<HTMLElement>('.shy-overlay-pane [role="option"]'));
  return { fixture, host: fixture.componentInstance, root, input, write, key, chips, removes, options };
}

describe('ChipInputComponent', () => {
  afterEach(async () => {
    await TestBed.inject(OverlayService).closeAll(false);
    document.body.querySelectorAll('[ng-version]').forEach((el) => el.remove());
  });

  it('Enter e separador criam chips, sem repetir (nem por caixa), e anunciam', async () => {
    const { host, root, input, write, key, chips } = await mount(Host);
    await write('zoe@example.com');
    const enter = await key('Enter');
    expect(enter.defaultPrevented).toBe(true);
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Added zoe@example.com');
    await write('bob@example.com,');
    await write('ZOE@example.com;');
    expect(chips()).toEqual(['zoe@example.com', 'bob@example.com']);
    expect(input.value).toBe('');
    expect(host.value().length).toBe(2);
  });

  it('separador sozinho não cria chip nem fica no campo; dentro de aspas não encerra', async () => {
    const { input, write, chips } = await mount(Host);
    await write(',');
    expect(input.value).toBe('');
    await write('"Silva,');
    expect(input.value).toBe('"Silva,');
    expect(chips()).toEqual([]);
  });

  it('Enter com o campo vazio segue para o formulário', async () => {
    const { input, key } = await mount(Host);
    input.focus();
    expect((await key('Enter')).defaultPrevented).toBe(false);
  });

  it('colar uma lista cria todos; colar um só fica como texto', async () => {
    const { fixture, input, chips } = await mount(Host);
    const paste = async (text: string) => {
      const event = new Event('paste', { bubbles: true, cancelable: true });
      Object.assign(event, { clipboardData: { getData: () => text } });
      input.dispatchEvent(event);
      await settle(fixture);
      return event;
    };
    expect((await paste('a@example.com')).defaultPrevented).toBe(false);
    expect((await paste('a@example.com; b@example.com\nerrado')).defaultPrevented).toBe(true);
    expect(chips()).toEqual(['a@example.com', 'b@example.com', 'errado']);
  });

  it('item inválido fica no campo, com o motivo ligado ao botão', async () => {
    const { root, write, key, removes } = await mount(Host);
    await write('zzz');
    await key('Enter');
    expect(root.querySelector('.chip-input__chip--invalid')).not.toBeNull();
    const reason = document.getElementById(removes()[0].getAttribute('aria-describedby')!);
    expect(reason!.textContent).toBe('Invalid address');
  });

  it('sair do campo encerra o texto; passar para um chip não', async () => {
    const { fixture, root, write, chips, removes } = await mount(Host);
    await write('a@example.com,');
    await write('b@example.com');
    removes()[0].focus();
    await settle(fixture);
    expect(chips()).toEqual(['a@example.com']);
    root.querySelector<HTMLElement>('#after')!.focus();
    await settle(fixture);
    expect(chips()).toEqual(['a@example.com', 'b@example.com']);
  });

  it('teclado nos chips: Backspace entra, setas andam, Delete remove e o foco fica no vizinho', async () => {
    const { input, write, key, chips, removes } = await mount(Host);
    await write('a@example.com,');
    await write('b@example.com,');
    await write('c@example.com,');
    await key('Backspace');
    expect(chips().length).toBe(3);
    expect(document.activeElement).toBe(removes()[2]);
    await key('ArrowLeft');
    expect(document.activeElement).toBe(removes()[1]);
    await key('Delete');
    expect(chips()).toEqual(['a@example.com', 'c@example.com']);
    expect(document.activeElement).toBe(removes()[1]);
    await key('ArrowRight');
    expect(document.activeElement).toBe(input);
    await key('Home');
    expect(document.activeElement).toBe(removes()[0]);
    await key('Delete');
    await key('Delete');
    expect(chips()).toEqual([]);
    expect(document.activeElement).toBe(input);
  });

  it('F2 devolve o item ao campo e guarda o texto pendente', async () => {
    const { input, write, key, chips, removes } = await mount(Host);
    await write('errado,');
    await write('b@example.com');
    removes()[0].focus();
    await key('F2');
    expect(input.value).toBe('errado');
    expect(document.activeElement).toBe(input);
    expect(chips()).toEqual(['b@example.com']);
  });

  it('clique em remover devolve o foco ao campo', async () => {
    const { fixture, input, write, removes, host } = await mount(Host);
    await write('a@example.com,');
    expect(removes()[0].getAttribute('aria-label')).toBe('Remove a@example.com');
    removes()[0].click();
    await settle(fixture);
    expect(host.value()).toEqual([]);
    expect(document.activeElement).toBe(input);
  });

  it('sugestões: a primeira fica ativa com texto incompleto e o Enter escolhe; a escolhida sai da lista', async () => {
    const { host, input, write, key, options } = await mount(Host);
    await write('an');
    expect(options().map((o) => o.querySelector('.chip-input__option-label')!.textContent)).toEqual(['Ana', 'André']);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(input.getAttribute('aria-activedescendant')).toBe(options()[0].id);
    await key('ArrowDown');
    await key('Enter');
    expect(host.value()).toEqual([{ value: 'andre@example.com', label: 'André' }]);
    await write('andre');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(host.queries).toEqual(['an', '', 'andre']);
  });

  it('endereço completo não é trocado pela sugestão parecida', async () => {
    const { host, write, key, input } = await mount(Host);
    host.suggestions.set([{ value: 'ana@example.com.br', label: 'Ana' }]);
    await write('ana@example.com');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(input.getAttribute('aria-activedescendant')).toBeNull();
    await key('Enter');
    expect(host.value()).toEqual([{ value: 'ana@example.com' }]);
  });

  it('↓ abre sem texto, Esc fecha, sugestão que chega depois abre', async () => {
    const { fixture, host, input, write, key } = await mount(Host);
    input.focus();
    await key('ArrowDown');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect((await key('Escape')).defaultPrevented).toBe(true);
    expect(input.getAttribute('aria-expanded')).toBe('false');
    host.suggestions.set([]);
    await write('bi');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    host.suggestions.set([{ value: 'bia@example.com' }]);
    await settle(fixture);
    expect(input.getAttribute('aria-expanded')).toBe('true');
  });

  it('formControl no form-field: required, erro, nome e desabilitado', async () => {
    const { fixture, host, root, input, write, removes } = await mount(FieldHost);
    expect(root.querySelector('label')!.getAttribute('for')).toBe(input.id);
    host.control.markAsTouched();
    await settle(fixture);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    await write('a@example.com,');
    expect(host.control.value).toEqual([{ value: 'a@example.com' }]);
    expect(input.getAttribute('aria-invalid')).toBeNull();
    host.control.disable();
    await settle(fixture);
    expect(input.disabled).toBe(true);
    expect(removes()[0].disabled).toBe(true);
  });
});
