import { NgFor } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { MenuItem } from '@domain/models';

import { FoodTileComponent } from '../food-tile/food-tile.component';

export interface NewDishView {
  readonly item: MenuItem;
  readonly quantity: number;
}

/** "New on the menu": a row of wide tiles to swipe through on phones, a grid on larger screens. */
@Component({
  selector: 'app-new-dishes',
  standalone: true,
  imports: [NgFor, FoodTileComponent],
  template: `
    <section aria-labelledby="new-title">
      <h2 id="new-title" class="new__title">
        <span class="new__title-strong">New</span> on the menu
      </h2>
      <ul class="new__list" data-testid="new-items">
        <li *ngFor="let view of dishes; trackBy: trackByItem" class="new__item">
          <app-food-tile
            layout="wide"
            [item]="view.item"
            [quantity]="view.quantity"
            [maxQuantity]="maxQuantity"
            (add)="add.emit($event)"
          ></app-food-tile>
        </li>
      </ul>
    </section>
  `,
  styleUrls: ['./new-dishes.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewDishesComponent {
  @Input() dishes: readonly NewDishView[] = [];
  @Input() maxQuantity = 20;

  @Output() readonly add = new EventEmitter<MenuItem>();

  trackByItem(_index: number, view: NewDishView): string {
    return view.item.id;
  }
}
