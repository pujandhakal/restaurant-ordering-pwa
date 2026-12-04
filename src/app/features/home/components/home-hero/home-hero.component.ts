import { NgIf, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Restaurant } from '@domain/models';
import { OpenStatus } from '@domain/utils/opening-hours';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { TimeOfDayPipe } from '@shared/pipes/time-of-day.pipe';
import { ButtonModule } from 'primeng/button';

/** Restaurant introduction: hero image, name, open status, delivery facts and the main calls to action. */
@Component({
  selector: 'app-home-hero',
  standalone: true,
  imports: [NgIf, NgOptimizedImage, RouterLink, ButtonModule, MoneyPipe, TimeOfDayPipe],
  templateUrl: './home-hero.component.html',
  styleUrls: ['./home-hero.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeHeroComponent {
  @Input() restaurant!: Restaurant;
  @Input() openStatus!: OpenStatus;
  @Input() cartCount = 0;

  get cartLabel(): string {
    return `View cart (${this.cartCount} ${this.cartCount === 1 ? 'item' : 'items'})`;
  }
}
