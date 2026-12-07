import { AsyncPipe, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BackNavigationService } from '@core/services/back-navigation.service';
import { Restaurant } from '@domain/models';
import { LoadStatus, MenuStore } from '@domain/state/menu.store';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { ButtonModule } from 'primeng/button';
import { SkeletonModule } from 'primeng/skeleton';
import { combineLatest, map, Observable, startWith } from 'rxjs';

import { OpenStatusComponent } from '../../components/open-status/open-status.component';
import { OpeningHoursComponent } from '../../components/opening-hours/opening-hours.component';
import { toTelHref } from '../../utils/tel-href';

export interface InfoViewModel {
  readonly status: LoadStatus;
  /** `null` until the catalogue has loaded. */
  readonly restaurant: Restaurant | null;
  readonly phoneHref: string;
}

/**
 * Restaurant details for phones and tablets, opened from the location on the home page: address,
 * hours, delivery and pickup, a call button, and what the desktop footer holds (the image credits
 * the photo licences require, and the demo notice).
 */
@Component({
  selector: 'app-info-page',
  standalone: true,
  imports: [
    AsyncPipe,
    NgIf,
    RouterLink,
    ButtonModule,
    SkeletonModule,
    EmptyStateComponent,
    MoneyPipe,
    OpenStatusComponent,
    OpeningHoursComponent,
  ],
  templateUrl: './info-page.component.html',
  styleUrls: ['./info-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InfoPageComponent {
  private readonly menu = inject(MenuStore);
  private readonly navigation = inject(BackNavigationService);

  readonly vm$: Observable<InfoViewModel> = combineLatest([
    this.menu.status$,
    this.menu.catalog$.pipe(startWith(null)),
  ]).pipe(
    map(([status, catalog]) => ({
      status,
      restaurant: catalog?.restaurant ?? null,
      phoneHref: toTelHref(catalog?.restaurant.phone ?? ''),
    })),
  );

  retry(): void {
    this.menu.load();
  }

  goBack(): void {
    this.navigation.back('/');
  }
}
