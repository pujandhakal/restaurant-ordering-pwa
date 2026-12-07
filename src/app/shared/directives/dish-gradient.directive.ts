import { Directive, HostBinding, Input } from '@angular/core';
import { MenuItem } from '@domain/models';

/** Opacity of the dish colour (two hex digits): strongest behind the photo, faint behind the text. */
const START_ALPHA = '80';
const END_ALPHA = '24';

/**
 * Tints a dish's card with a soft gradient in the dish's own colour. Sold-out dishes, and dishes
 * without a colour, keep the card's plain background.
 */
@Directive({ selector: '[appDishGradient]', standalone: true })
export class DishGradientDirective {
  @Input('appDishGradient') item!: Pick<MenuItem, 'color' | 'isAvailable'>;

  @HostBinding('style.background-image')
  get gradient(): string | null {
    const { color, isAvailable } = this.item;
    return color && isAvailable
      ? `linear-gradient(145deg, ${color}${START_ALPHA}, ${color}${END_ALPHA} 85%)`
      : null;
  }
}
