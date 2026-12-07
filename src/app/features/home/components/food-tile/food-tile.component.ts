import { NgIf, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MenuItem } from '@domain/models';
import { DishGradientDirective } from '@shared/directives/dish-gradient.directive';
import { MoneyPipe } from '@shared/pipes/money.pipe';

/**
 * Compact dish tile for the home page: round photo, name, price and a bag button that adds one to the
 * cart. The bag turns dark and shows the quantity once the dish is in the cart. The wide layout puts
 * the photo on the left, with a drawing of the dish's main ingredient.
 */
@Component({
  selector: 'app-food-tile',
  standalone: true,
  imports: [NgIf, NgOptimizedImage, RouterLink, DishGradientDirective, MoneyPipe],
  template: `
    <article
      class="tile"
      [class.tile--wide]="layout === 'wide'"
      [appDishGradient]="item"
      [attr.data-testid]="'food-tile-' + item.slug"
    >
      <a class="tile__link" [routerLink]="'/menu/' + item.slug">
        <span class="tile__media">
          <img
            class="tile__image"
            [ngSrc]="item.image.src"
            [width]="item.image.width"
            [height]="item.image.height"
            [alt]="item.image.alt"
            [priority]="priority"
          />
          <img
            *ngIf="art"
            class="tile__art"
            [src]="'assets/images/food-art/' + art + '.svg'"
            width="64"
            height="64"
            loading="lazy"
            alt=""
          />
        </span>
        <h3 class="tile__name">{{ item.name }}</h3>
      </a>
      <div class="tile__footer">
        <p class="tile__price">{{ item.priceMinor | money }}</p>
        <button
          type="button"
          class="tile__add"
          [class.tile__add--in-cart]="quantity > 0"
          [disabled]="quantity >= maxQuantity"
          [attr.aria-label]="addLabel"
          data-testid="food-tile-add"
          (click)="add.emit(item)"
        >
          <i class="pi pi-shopping-bag" aria-hidden="true"></i>
          <span *ngIf="quantity > 0" class="tile__count" aria-hidden="true">{{ quantity }}</span>
        </button>
      </div>
    </article>
  `,
  styleUrls: ['./food-tile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FoodTileComponent {
  @Input() item!: MenuItem;
  @Input() layout: 'compact' | 'wide' = 'compact';
  @Input() quantity = 0;
  @Input() maxQuantity = 20;
  /** Load the photo eagerly (first tiles above the fold). */
  @Input() priority = false;

  @Output() readonly add = new EventEmitter<MenuItem>();

  get art(): string | undefined {
    return this.layout === 'wide' ? this.item.ingredients?.[0]?.art : undefined;
  }

  get addLabel(): string {
    return this.quantity > 0
      ? `Add another ${this.item.name} (${this.quantity} in cart)`
      : `Add ${this.item.name} to cart`;
  }
}
