import { Component } from '@angular/core';

@Component({
  selector: 'app-scrollbar-page',
  templateUrl: './scrollbar.html',
})
export class ScrollbarPage {
  protected readonly lines = Array.from({ length: 40 }, (_, i) => i + 1);
}
