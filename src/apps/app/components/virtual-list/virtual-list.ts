import { Component, computed, signal } from '@angular/core';
import { ButtonComponent, IconButtonComponent, IconComponent, VirtualItemDirective, VirtualListComponent } from '@shyland-dev/ui';

interface Row {
  id: number;
  title: string;
}

const PAGE = 1000;

@Component({
  selector: 'app-virtual-list-page',
  imports: [VirtualListComponent, VirtualItemDirective, ButtonComponent, IconButtonComponent, IconComponent],
  templateUrl: './virtual-list.html',
})
export class VirtualListPage {
  private newest = 0;
  protected readonly rows = signal<Row[]>(Array.from({ length: PAGE }, (_, i) => ({ id: -i, title: `Row ${i + 1}` })));
  protected readonly selected = signal<ReadonlySet<number>>(new Set());
  protected readonly last = signal('none');
  protected readonly keyOf = (row: Row) => row.id;
  protected readonly isSelected = (row: Row) => this.selected().has(row.id);
  protected readonly count = computed(() => this.rows().length);

  protected toggle(row: Row): void {
    this.selected.update((current) => {
      const next = new Set(current);
      if (!next.delete(row.id)) next.add(row.id);
      return next;
    });
  }

  protected prepend(): void {
    this.newest++;
    this.rows.update((rows) => [{ id: this.newest, title: `New row ${this.newest}` }, ...rows]);
  }

  protected remove(row: Row): void {
    this.rows.update((rows) => rows.filter((item) => item !== row));
  }

  protected more(): void {
    this.rows.update((rows) => [...rows, ...Array.from({ length: PAGE }, (_, i) => ({ id: -rows.length - i - 1_000_000, title: `Row ${rows.length + i + 1}` }))]);
  }
}
