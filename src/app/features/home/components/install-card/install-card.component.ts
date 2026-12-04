import { AsyncPipe, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/app-config';
import { InstallPromptService } from '@core/services/install-prompt.service';
import { NotificationService } from '@core/services/notification.service';
import { ButtonModule } from 'primeng/button';

/** "Install the app" offer: the browser's prompt where there is one, instructions on iOS. */
@Component({
  selector: 'app-install-card',
  standalone: true,
  imports: [AsyncPipe, NgIf, ButtonModule],
  templateUrl: './install-card.component.html',
  styleUrls: ['./install-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstallCardComponent {
  private readonly installer = inject(InstallPromptService);
  private readonly notifications = inject(NotificationService);

  readonly appName = inject(APP_CONFIG).appName;
  readonly option$ = this.installer.option$;

  async install(): Promise<void> {
    if (await this.installer.install()) {
      this.notifications.success('App installed', `Find ${this.appName} on your home screen.`);
    }
  }

  dismiss(): void {
    this.installer.dismiss();
  }
}
