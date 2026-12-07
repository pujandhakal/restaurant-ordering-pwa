import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [EmptyStateComponent, ButtonModule, RouterLink],
  template: `
    <div class="container">
      <app-empty-state
        illustration="not-found"
        heading="We couldn't find that page"
        message="The link may be broken, or the page may have moved. Let's get you back to something tasty."
        [headingLevel]="1"
      >
        <a
          pButton
          routerLink="/"
          label="Back to home"
          icon="pi pi-home"
          data-testid="not-found-home"
        ></a>
        <a
          pButton
          routerLink="/menu"
          label="Browse the menu"
          class="p-button-outlined"
          data-testid="not-found-menu"
        ></a>
      </app-empty-state>
    </div>
  `,
  styles: [':host { display: block; }'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundPageComponent {}
