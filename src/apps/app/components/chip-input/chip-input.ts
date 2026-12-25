import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ChipInputComponent, FormFieldComponent, ShyChip, ShyChipSuggestion } from '@shyland-dev/ui';

@Component({
  selector: 'app-chip-input-page',
  imports: [ChipInputComponent, FormFieldComponent, ReactiveFormsModule],
  templateUrl: './chip-input.html',
})
export class ChipInputPage {
  protected readonly people: ShyChipSuggestion[] = [{ value: 'ana@example.com', label: 'Ana Souza' }, { value: 'andre@example.com', label: 'André Lima' }, { value: 'team@example.com', label: 'Team', description: 'team@example.com, 12 people' }, { value: 'no-name@example.com' }];
  protected readonly recipients = signal<readonly ShyChip[]>([
    { value: 'ana@example.com', label: 'Ana Souza' },
    { value: 'wrong-address', error: 'This is not an e-mail address' },
  ]);
  protected readonly many: ShyChip[] = Array.from({ length: 24 }, (_, i) => ({ value: `person-${i + 1}@example.com` }));
  protected readonly tags = new FormControl<readonly ShyChip[]>([], { nonNullable: true, validators: Validators.required });

  protected readonly parseAddresses = (text: string): ShyChip[] =>
    text
      .split(/[,;\s]+/)
      .filter(Boolean)
      .map((value) => (/^[^@]+@[^@]+\.[^@]+$/.test(value) ? { value } : { value, error: 'This is not an e-mail address' }));
}
