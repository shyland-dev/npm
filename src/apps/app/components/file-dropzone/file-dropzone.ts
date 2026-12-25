import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { FileDropzoneComponent, FormFieldComponent, ShyFileRejection } from '@shyland-dev/ui';

@Component({
  selector: 'app-file-dropzone-page',
  imports: [FileDropzoneComponent, FormFieldComponent, ReactiveFormsModule],
  templateUrl: './file-dropzone.html',
})
export class FileDropzonePage {
  protected readonly docs = new FormControl<File[]>([], { nonNullable: true });
  protected readonly single = signal<File[]>([]);
  protected readonly rejections = signal<ShyFileRejection[]>([]);
  protected readonly added = (count: number) => (count === 1 ? '1 arquivo adicionado' : `${count} arquivos adicionados`);
  protected readonly removed = (file: File) => `${file.name} removido`;
  protected readonly rejected = ({ file }: ShyFileRejection, maxSize: string) => `${file.name} recusado: maior que ${maxSize}`;
  protected readonly size = (bytes: number) => `${(bytes / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} KB`;
}
