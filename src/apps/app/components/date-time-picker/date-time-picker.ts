import { DatePipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { DateTimePickerComponent, FormFieldComponent } from '@shyland-dev/ui';

@Component({
  selector: 'app-date-time-picker-page',
  imports: [DatePipe, DateTimePickerComponent, FormFieldComponent],
  templateUrl: './date-time-picker.html',
})
export class DateTimePickerPage {
  protected readonly now = new Date();
  protected readonly limit = new Date(this.now.getFullYear(), this.now.getMonth() + 2, this.now.getDate());
  protected readonly sendAt = signal<Date | null>(null);
  protected readonly date = signal<Date | null>(new Date(this.now.getFullYear(), this.now.getMonth(), 15));
}
