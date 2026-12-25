import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { FormFieldComponent } from '../form-field/form-field.component';
import { DateTimePickerComponent } from './date-time-picker.component';

@Component({
  imports: [DateTimePickerComponent],
  template: `<shy-date-time-picker label="Send at" [locale]="locale()" [firstDay]="firstDay()" [min]="min()" [max]="max()" [dateOnly]="dateOnly()" [(value)]="value" />`,
})
class Host {
  value = signal<Date | null>(new Date(2026, 0, 31, 14, 30));
  min = signal<Date | null>(null);
  max = signal<Date | null>(null);
  locale = signal('en-US');
  firstDay = signal<number | undefined>(0);
  dateOnly = signal(false);
}

@Component({
  imports: [DateTimePickerComponent, FormFieldComponent, ReactiveFormsModule],
  template: `<shy-form-field label="When"><shy-date-time-picker [formControl]="control" /></shy-form-field>`,
})
class FieldHost {
  control = new FormControl<Date | null>(new Date(2026, 5, 10, 8, 0));
}

async function mount<T>(type: new () => T, setup: (host: T) => void = () => undefined) {
  const fixture = TestBed.createComponent(type);
  setup(fixture.componentInstance);
  document.body.append(fixture.nativeElement);
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  await settle();
  const root = fixture.nativeElement as HTMLElement;
  const day = (n: number) => Array.from(root.querySelectorAll<HTMLButtonElement>('.date-time__day')).find((b) => b.textContent === String(n))!;
  const time = () => root.querySelector('input[type="time"]') as HTMLInputElement;
  const title = () => root.querySelector('.date-time__title')!.textContent;
  const current = () => root.querySelector<HTMLButtonElement>('.date-time__day[tabindex="0"]')!;
  const key = async (k: string, shiftKey = false) => {
    current().dispatchEvent(new KeyboardEvent('keydown', { key: k, shiftKey, bubbles: true, cancelable: true }));
    await settle();
  };
  const write = async (text: string) => {
    time().value = text;
    time().dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
  };
  const [previous, next] = Array.from(root.querySelectorAll<HTMLButtonElement>('.date-time__header button'));
  return { host: fixture.componentInstance, root, settle, day, time, title, current, key, write, previous, next };
}

describe('DateTimePickerComponent', () => {
  afterEach(() => document.body.querySelectorAll('[ng-version]').forEach((el) => el.remove()));

  it('mostra o mês do valor, o dia escolhido e a hora', async () => {
    const { root, day, time, title } = await mount(Host);
    expect(title()).toBe('January 2026');
    expect(day(31).closest('td')!.getAttribute('aria-selected')).toBe('true');
    expect(day(31).getAttribute('aria-label')).toBe('Saturday, January 31, 2026');
    expect(time().value).toBe('14:30');
    expect(root.querySelectorAll('tbody tr').length).toBe(6);
    // 1º de janeiro de 2026 foi quinta: quinta coluna com a semana no domingo.
    expect(day(1).closest('td')!.cellIndex).toBe(4);
  });

  it('segue o idioma e o início da semana', async () => {
    const { host, root, settle, day, title } = await mount(Host);
    host.locale.set('pt-BR');
    host.firstDay.set(1);
    await settle();
    expect(title()).toBe('janeiro de 2026');
    expect(root.querySelector('th')!.getAttribute('aria-label')).toBe('segunda-feira');
    expect(day(1).closest('td')!.cellIndex).toBe(3);
  });

  it('clicar num dia mantém a hora; mudar a hora mantém o dia; hora vazia não muda nada', async () => {
    const { host, settle, day, write } = await mount(Host);
    day(5).click();
    await settle();
    expect(host.value()).toEqual(new Date(2026, 0, 5, 14, 30));
    await write('08:05');
    expect(host.value()).toEqual(new Date(2026, 0, 5, 8, 5));
    await write('');
    expect(host.value()).toEqual(new Date(2026, 0, 5, 8, 5));
  });

  it('sem valor, a hora digitada antes vale para o dia escolhido depois', async () => {
    const { host, time, write, day, settle } = await mount(Host, (h) => h.value.set(null));
    expect(time().value).toBe('09:00');
    await write('17:45');
    expect(host.value()).toBeNull();
    day(15).click();
    await settle();
    expect([host.value()!.getDate(), host.value()!.getHours(), host.value()!.getMinutes()]).toEqual([15, 17, 45]);
  });

  it('teclado: dia, semana, mês e ano, com foco no dia', async () => {
    const { title, current, key } = await mount(Host);
    await key('ArrowRight');
    expect([title(), current().textContent]).toEqual(['February 2026', '1']);
    expect(document.activeElement).toBe(current());
    await key('ArrowUp');
    expect(current().textContent).toBe('25');
    await key('End');
    expect(current().textContent).toBe('31');
    await key('PageDown');
    expect([title(), current().textContent]).toEqual(['February 2026', '28']);
    await key('Home');
    expect(current().textContent).toBe('22');
    await key('PageUp', true);
    expect(title()).toBe('February 2025');
  });

  it('min e max: dias bloqueados, meses fora do alcance e hora ajustada ao escolher', async () => {
    const { host, settle, day, title, previous, next, key, current } = await mount(Host, (h) => {
      h.value.set(new Date(2026, 0, 20, 9, 0));
      h.min.set(new Date(2026, 0, 10, 15, 20, 30));
      h.max.set(new Date(2026, 1, 5, 12, 0));
    });
    expect(day(9).getAttribute('aria-disabled')).toBe('true');
    expect(day(10).getAttribute('aria-disabled')).toBeNull();
    day(9).click();
    await settle();
    expect(host.value()!.getDate()).toBe(20);
    day(10).click();
    await settle();
    expect(host.value()).toEqual(new Date(2026, 0, 10, 15, 21));
    expect(previous.getAttribute('aria-disabled')).toBe('true');
    previous.click();
    await settle();
    expect(title()).toBe('January 2026');
    next.click();
    await settle();
    expect(title()).toBe('February 2026');
    // 10 de fevereiro passa do limite: para no último dia permitido.
    expect(current().textContent).toBe('5');
    expect(next.getAttribute('aria-disabled')).toBe('true');
    await key('ArrowRight');
    expect(current().textContent).toBe('5');
  });

  it('hora fora do limite fica no valor, com aviso ligado ao campo', async () => {
    const { host, root, time, write } = await mount(Host, (h) => {
      h.value.set(new Date(2026, 0, 10, 16, 0));
      h.min.set(new Date(2026, 0, 10, 15, 0));
    });
    await write('10:00');
    expect(host.value()!.getHours()).toBe(10);
    expect(time().getAttribute('aria-invalid')).toBe('true');
    expect(root.querySelector(`#${time().getAttribute('aria-describedby')}`)!.textContent).toContain('allowed range');
    await write('15:00');
    expect(time().getAttribute('aria-invalid')).toBeNull();
  });

  it('dateOnly: sem hora e com o valor à meia-noite, mesmo no dia do min', async () => {
    const { host, time, day, settle } = await mount(Host, (h) => {
      h.dateOnly.set(true);
      h.min.set(new Date(2026, 0, 10, 15, 0));
    });
    expect(time()).toBeNull();
    day(10).click();
    await settle();
    expect(host.value()).toEqual(new Date(2026, 0, 10));
  });

  it('formControl no form-field: grupo nomeado pelo rótulo, hora com nome próprio, desabilitado', async () => {
    const { host, root, settle, day, time } = await mount(FieldHost);
    const group = root.querySelector('shy-date-time-picker')!;
    expect(document.getElementById(group.getAttribute('aria-labelledby')!)!.textContent).toContain('When');
    expect(root.querySelector(`label[for="${time().id}"]`)!.textContent).toBe('Time');
    day(12).click();
    await settle();
    expect(host.control.value).toEqual(new Date(2026, 5, 12, 8, 0));
    host.control.disable();
    await settle();
    expect(day(1).disabled).toBe(true);
    expect(time().disabled).toBe(true);
  });
});
