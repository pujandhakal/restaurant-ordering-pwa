import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { APP_CONFIG } from '../../config/app-config';
import { CLOCK } from '../../config/platform.tokens';

/** Site-wide footer: copyright, the fictional-business notice and the (licence-required) image credits link. */
@Component({
  selector: 'app-site-footer',
  standalone: true,
  imports: [RouterLink],
  template: `
    <footer class="footer">
      <div class="footer__inner">
        <p class="footer__copy">
          © {{ year }} {{ appName }}. A demo restaurant; orders are not sent anywhere.
        </p>
        <a class="footer__link" routerLink="/credits" data-testid="footer-credits">Image credits</a>
      </div>
    </footer>
  `,
  styleUrls: ['./site-footer.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteFooterComponent {
  readonly appName = inject(APP_CONFIG).appName;
  readonly year = inject(CLOCK)().getFullYear();
}
