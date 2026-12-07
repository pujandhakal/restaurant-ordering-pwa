import { NgFor, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Ingredient, MenuItem } from '@domain/models';
import { DishGradientDirective } from '@shared/directives/dish-gradient.directive';

/** The dish's photo on a plate, on a stage in the dish's colour, with its ingredients floating around it. */
@Component({
  selector: 'app-dish-stage',
  standalone: true,
  imports: [NgFor, NgOptimizedImage, DishGradientDirective],
  template: `
    <div class="stage" [appDishGradient]="item">
      <div class="stage__plate">
        <img
          class="stage__photo"
          [ngSrc]="item.image.src"
          [width]="item.image.width"
          [height]="item.image.height"
          [alt]="item.image.alt"
          priority
        />
      </div>
      <img
        *ngFor="let ingredient of item.ingredients; trackBy: trackByArt"
        class="stage__ingredient"
        [src]="'assets/images/food-art/' + ingredient.art + '.svg'"
        width="64"
        height="64"
        alt=""
      />
    </div>
  `,
  styleUrls: ['./dish-stage.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DishStageComponent {
  @Input() item!: MenuItem;

  trackByArt(_index: number, ingredient: Ingredient): string {
    return ingredient.art;
  }
}
