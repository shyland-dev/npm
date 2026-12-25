import { afterNextRender, booleanAttribute, ChangeDetectionStrategy, Component, computed, ElementRef, inject, Injector, input, linkedSignal, LOCALE_ID, model, signal } from '@angular/core';
import { IconButtonComponent } from '../icon-button/icon-button.component';
import { IconComponent } from '../icon/icon.component';
import { InputComponent } from '../input/input.component';
import { ControlBase } from '../toggle/control-base';
import { TimeFieldDirective } from './time-field.directive';

const WEEKS = 6;
const MINUTE = 60_000;

const dayOf = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const addDays = (date: Date, days: number): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const sameDay = (a: Date | null, b: Date | null): boolean => !!a && !!b && dayOf(a).getTime() === dayOf(b).getTime();
/** 31 de janeiro mais um mês é o último dia de fevereiro, não 3 de março. */
const addMonths = (date: Date, months: number): Date => {
  const lastDay = new Date(date.getFullYear(), date.getMonth() + months + 1, 0).getDate();
  return new Date(date.getFullYear(), date.getMonth() + months, Math.min(date.getDate(), lastDay));
};
const timeOf = (date: Date): string => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

/** Primeiro dia da semana do idioma (0 = domingo). O Firefox ainda pode não informar: cai no domingo. */
const firstDayOf = (locale: string): number => {
  const info = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
  return ((info.getWeekInfo?.() ?? info.weekInfo)?.firstDay ?? 7) % 7;
};

/**
 * Calendário de um mês com campo de hora (APG "date grid"), para compor num Dialog, num Popover ou direto na página.
 * O valor é um `Date` no fuso do navegador, ou `null`.
 *
 * - Teclado na grade: setas andam por dia e semana, Home/End na semana, Page Up/Down no mês (com Shift, no ano), Enter/Espaço escolhem.
 * - `min` e `max` valem para o dia e para a hora. Escolher um dia ajusta a hora ao limite; uma hora digitada fora dele fica no valor, com
 *   o campo inválido e o aviso `outOfRangeText`: confira `outOfRange()` antes de usar.
 * - A hora é um `<input type="time">` nativo: teclado, formato de 12 ou 24 horas e seletor do celular são os do sistema.
 * - Mês, dias e início da semana seguem `locale` (padrão: `LOCALE_ID`).
 */
@Component({
  selector: 'shy-date-time-picker',
  exportAs: 'shyDateTimePicker',
  imports: [IconButtonComponent, IconComponent, InputComponent, TimeFieldDirective],
  templateUrl: './date-time-picker.component.html',
  styleUrl: './date-time-picker.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'group',
    '[attr.id]': 'id()',
    '[attr.data-disabled]': 'isDisabled() ? "" : null',
    '[attr.data-invalid]': 'showInvalid() ? "" : null',
    '[attr.aria-label]': 'label() ?? null',
    '[attr.aria-labelledby]': 'label() ? null : (field?.labelId() ?? null)',
    '[attr.aria-disabled]': 'isDisabled() ? "true" : null',
    '[attr.aria-describedby]': 'field?.describedBy() ?? null',
    '(focusout)': 'leaving($event)',
  },
})
export class DateTimePickerComponent extends ControlBase<Date | null> {
  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  /** Data e hora escolhidas. Use `[(value)]`, `ngModel` ou `formControl`. */
  readonly value = model<Date | null>(null);
  readonly min = input<Date | null>(null);
  readonly max = input<Date | null>(null);
  readonly locale = input(inject(LOCALE_ID));
  /** 0 = domingo; sem ele vale o do `locale`. */
  readonly firstDay = input<number>();
  /** Sem hora: só o calendário, e o valor fica à meia-noite. */
  readonly dateOnly = input(false, { transform: booleanAttribute });
  /** Hora usada ao escolher o primeiro dia (`HH:mm`). */
  readonly defaultTime = input('09:00');

  readonly timeLabel = input('Time');
  readonly previousLabel = input('Previous month');
  readonly nextLabel = input('Next month');
  readonly outOfRangeText = input('Choose a time within the allowed range');

  /** O valor está antes de `min` ou depois de `max`. */
  readonly outOfRange = computed(() => {
    const value = this.value();
    return !!value && (this.beforeMin(value) || this.afterMax(value));
  });

  protected readonly titleId = computed(() => `${this.id()}-title`);
  protected readonly timeId = computed(() => `${this.id()}-time`);
  protected readonly errorId = computed(() => `${this.id()}-range`);

  /** Hora digitada antes de haver um dia escolhido. */
  private readonly pendingTime = signal<string | null>(null);
  protected readonly time = computed(() => {
    const value = this.value();
    return value ? timeOf(value) : (this.pendingTime() ?? this.defaultTime());
  });

  /** Dia que recebe o foco; o mês mostrado é o dele. */
  protected readonly cursor = linkedSignal(() => dayOf(this.value() ?? this.clamp(new Date())));
  protected readonly title = computed(() => new Intl.DateTimeFormat(this.locale(), { month: 'long', year: 'numeric' }).format(this.cursor()));
  private readonly weekStart = computed(() => this.firstDay() ?? firstDayOf(this.locale()));
  protected readonly weekdays = computed(() => {
    const short = new Intl.DateTimeFormat(this.locale(), { weekday: 'narrow' });
    const long = new Intl.DateTimeFormat(this.locale(), { weekday: 'long' });
    // 7 de janeiro de 2024 foi domingo.
    return Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 7 + this.weekStart() + i)).map((date) => ({ short: short.format(date), long: long.format(date) }));
  });
  protected readonly weeks = computed(() => {
    const cursor = this.cursor();
    const value = this.value();
    const today = new Date();
    const label = new Intl.DateTimeFormat(this.locale(), { dateStyle: 'full' });
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const start = addDays(first, -((first.getDay() - this.weekStart() + 7) % 7));
    return Array.from({ length: WEEKS }, (_, week) =>
      Array.from({ length: 7 }, (_, day) => {
        const date = addDays(start, week * 7 + day);
        if (date.getMonth() !== cursor.getMonth()) return null;
        return { date, day: date.getDate(), label: label.format(date), selected: sameDay(date, value), today: sameDay(date, today), active: sameDay(date, cursor), disabled: this.isDayDisabled(date) };
      }),
    );
  });
  protected readonly canGoBack = computed(() => {
    const min = this.min();
    const { year, month } = this.shown();
    return !min || new Date(year, month, 1) > min;
  });
  protected readonly canGoForward = computed(() => {
    const max = this.max();
    const { year, month } = this.shown();
    return !max || new Date(year, month + 1, 1) <= max;
  });
  private readonly shown = computed(() => ({ year: this.cursor().getFullYear(), month: this.cursor().getMonth() }));

  override writeValue(value: unknown): void {
    this.value.set(value instanceof Date && !Number.isNaN(value.getTime()) ? value : null);
  }

  protected showMonth(delta: 1 | -1): void {
    if (this.isDisabled() || !(delta > 0 ? this.canGoForward() : this.canGoBack())) return;
    this.cursor.update((date) => dayOf(this.clamp(addMonths(date, delta))));
  }

  protected pick(date: Date): void {
    if (this.isDisabled() || this.isDayDisabled(date)) return;
    this.commit(this.clamp(this.at(date, this.time())));
  }

  protected onTime(event: Event): void {
    const time = (event.target as HTMLInputElement).value;
    // Campo incompleto ou apagado: o valor continua o último válido.
    if (!time) return;
    const value = this.value();
    if (value) this.commit(this.at(value, time));
    else this.pendingTime.set(time);
  }

  /** Ao sair, o campo incompleto volta à hora do valor. */
  protected syncTime(event: Event): void {
    (event.target as HTMLInputElement).value = this.time();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const date = this.cursor();
    const weekday = (date.getDay() - this.weekStart() + 7) % 7;
    const forward = getComputedStyle(this.host).direction === 'rtl' ? -1 : 1;
    const months = event.shiftKey ? 12 : 1;
    const moves: Record<string, () => Date> = {
      ArrowRight: () => addDays(date, forward),
      ArrowLeft: () => addDays(date, -forward),
      ArrowDown: () => addDays(date, 7),
      ArrowUp: () => addDays(date, -7),
      Home: () => addDays(date, -weekday),
      End: () => addDays(date, 6 - weekday),
      PageDown: () => addMonths(date, months),
      PageUp: () => addMonths(date, -months),
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    this.cursor.set(dayOf(this.clamp(move())));
    afterNextRender(() => this.host.querySelector<HTMLElement>('.date-time__day[tabindex="0"]')?.focus(), { injector: this.injector });
  }

  protected leaving(event: FocusEvent): void {
    if (!this.host.contains(event.relatedTarget as Node | null)) this.touched();
  }

  private commit(value: Date): void {
    this.value.set(value);
    this.onChange(value);
  }

  private at(date: Date, time: string): Date {
    const [hours, minutes] = this.dateOnly() ? [0, 0] : time.split(':').map(Number);
    return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes);
  }

  /** Limite inferior no minuto cheio seguinte e superior no anterior: o campo de hora não mostra segundos. */
  private clamp(date: Date): Date {
    if (this.beforeMin(date)) return this.dateOnly() ? dayOf(this.min()!) : new Date(Math.ceil(this.min()!.getTime() / MINUTE) * MINUTE);
    if (this.afterMax(date)) return this.dateOnly() ? dayOf(this.max()!) : new Date(Math.floor(this.max()!.getTime() / MINUTE) * MINUTE);
    return date;
  }

  private beforeMin(date: Date): boolean {
    const min = this.min();
    return !!min && date < (this.dateOnly() ? dayOf(min) : min);
  }

  private afterMax(date: Date): boolean {
    const max = this.max();
    return !!max && date > max;
  }

  private isDayDisabled(date: Date): boolean {
    const min = this.min();
    return (!!min && addDays(date, 1) <= min) || this.afterMax(date);
  }
}
