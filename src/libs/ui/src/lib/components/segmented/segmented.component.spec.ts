import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormFieldComponent } from '../form-field/form-field.component';
import { SegmentedItemComponent } from './segmented-item.component';
import { SegmentedComponent } from './segmented.component';

@Component({
  imports: [SegmentedComponent, SegmentedItemComponent, FormFieldComponent, ReactiveFormsModule],
  template: `
    <shy-segmented label="Exibição" size="sm" [block]="true" [(value)]="view" [disabled]="off()">
      <shy-segmented-item value="list">Lista</shy-segmented-item>
      <shy-segmented-item value="graph" label="Grafo">*</shy-segmented-item>
      <shy-segmented-item value="board" [disabled]="true">Quadro</shy-segmented-item>
    </shy-segmented>
    <shy-form-field label="Período" error="Escolha um período">
      <shy-segmented [formControl]="period">
        <shy-segmented-item value="day">Dia</shy-segmented-item>
        <shy-segmented-item value="week">Semana</shy-segmented-item>
      </shy-segmented>
    </shy-form-field>
  `,
})
class Host {
  readonly view = signal<unknown>('list');
  readonly off = signal(false);
  readonly period = new FormControl<string | null>(null, Validators.required);
}

describe('SegmentedComponent', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    const refresh = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
    };
    await refresh();
    const el = fixture.nativeElement as HTMLElement;
    return {
      host: fixture.componentInstance,
      el,
      groups: Array.from(el.querySelectorAll<HTMLElement>('shy-segmented')),
      items: Array.from(el.querySelectorAll<HTMLElement>('shy-segmented-item')),
      radios: Array.from(el.querySelectorAll('input')),
      refresh,
    };
  }

  it('radiogroup com nome acessível e radios nativos com o mesmo name', async () => {
    const { groups, radios } = await render();
    expect(groups[0].getAttribute('role')).toBe('radiogroup');
    expect(groups[0].getAttribute('aria-label')).toBe('Exibição');
    expect(radios.every((r) => r.type === 'radio')).toBe(true);
    expect(radios[0].name).toBe(radios[1].name);
    expect(radios[0].name).not.toBe(radios[3].name);
    expect(radios[1].getAttribute('aria-label')).toBe('Grafo');
  });

  it('reflete tamanho e block no host', async () => {
    const { groups } = await render();
    expect(groups[0].dataset['size']).toBe('sm');
    expect(groups[0].hasAttribute('data-block')).toBe(true);
    expect(groups[1].dataset['size']).toBe('md');
    expect(groups[1].hasAttribute('data-block')).toBe(false);
  });

  it('marca a opção do value e troca pelo clique (two-way)', async () => {
    const { host, items, radios, refresh } = await render();
    expect(items[0].hasAttribute('data-checked')).toBe(true);
    radios[1].click();
    await refresh();
    expect(host.view()).toBe('graph');
    expect(items.slice(0, 3).map((i) => i.hasAttribute('data-checked'))).toEqual([false, true, false]);
  });

  it('desabilita uma opção ou o grupo todo', async () => {
    const { host, groups, radios, refresh } = await render();
    expect(radios.slice(0, 3).map((r) => r.disabled)).toEqual([false, false, true]);
    host.off.set(true);
    await refresh();
    expect(radios.slice(0, 3).every((r) => r.disabled)).toBe(true);
    expect(groups[0].getAttribute('aria-disabled')).toBe('true');
  });

  it('formControl no form-field: nome pelo rótulo, escrita, mudança e erro ao sair do grupo', async () => {
    const { host, el, groups, radios, refresh } = await render();
    expect(groups[1].getAttribute('aria-labelledby')).toBe(el.querySelector('label.label')!.id);
    groups[1].dispatchEvent(new FocusEvent('focusout', { relatedTarget: document.body }));
    await refresh();
    expect(groups[1].getAttribute('aria-invalid')).toBe('true');
    radios[4].click();
    await refresh();
    expect(host.period.value).toBe('week');
    expect(groups[1].hasAttribute('aria-invalid')).toBe(false);
    host.period.setValue('day');
    await refresh();
    expect(radios[3].checked).toBe(true);
  });
});
