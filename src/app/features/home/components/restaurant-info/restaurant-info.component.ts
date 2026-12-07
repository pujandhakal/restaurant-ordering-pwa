import { NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Restaurant } from '@domain/models';
import { MoneyPipe } from '@shared/pipes/money.pipe';

import { toTelHref } from '../../utils/tel-href';
import { OpeningHoursComponent } from '../opening-hours/opening-hours.component';

/**
 * Address, opening hours, delivery and pickup facts, and contact details, at the end of the desktop
 * home page. Phones and tablets have a page for this instead (InfoPageComponent).
 */
@Component({
  selector: 'app-restaurant-info',
  standalone: true,
  imports: [NgIf, RouterLink, MoneyPipe, OpeningHoursComponent],
  templateUrl: './restaurant-info.component.html',
  styleUrls: ['./restaurant-info.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RestaurantInfoComponent {
  @Input() restaurant!: Restaurant;

  get phoneHref(): string {
    return toTelHref(this.restaurant.phone);
  }
}
