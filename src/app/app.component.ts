import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ShellComponent } from '@core/layout/shell/shell.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ShellComponent],
  template: '<app-shell></app-shell>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {}
