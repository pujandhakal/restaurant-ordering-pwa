import { NgFor, NgIf, NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { MenuItem } from '@domain/models';
import { ButtonModule } from 'primeng/button';

import { DishGradientDirective } from '../../directives/dish-gradient.directive';
import { MoneyPipe } from '../../pipes/money.pipe';
import { highlightSegments, TextSegment, trackBySegment } from '../../utils/highlight';
import { TagBadge, toTagBadges, trackByTag } from '../../utils/menu-item-tags';
import { QuantityStepperComponent } from '../quantity-stepper/quantity-stepper.component';

/** `adaptive`: compact row on phones, full card from tablets up. */
export type MenuItemCardLayout = 'card' | 'row' | 'adaptive';

/**
 * A menu item with its price, badges and an add / quantity control. Presentational: it emits
 * intents (`add`, `quantityChange`) and never touches the cart itself. The whole card links to the
 * item's detail page through the title link, so it is one tab stop plus its controls.
 */
@Component({
  selector: 'app-menu-item-card',
  standalone: true,
  imports: [
    NgIf,
    NgFor,
    NgOptimizedImage,
    RouterLink,
    ButtonModule,
    DishGradientDirective,
    MoneyPipe,
    QuantityStepperComponent,
  ],
  templateUrl: './menu-item-card.component.html',
  styleUrls: ['./menu-item-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuItemCardComponent implements OnChanges {
  @Input() item!: MenuItem;
  /** Quantity of this item already in the cart (0 shows the "Add" button). */
  @Input() quantity = 0;
  @Input() maxQuantity = 99;
  @Input() layout: MenuItemCardLayout = 'card';
  /** Load the image eagerly with high priority (only for cards visible on first paint). */
  @Input() priority = false;
  /** Heading level of the item name, to fit the surrounding document outline. */
  @Input() headingLevel: 2 | 3 = 3;
  /** Search words to highlight in the name and description. */
  @Input() highlight = '';

  @Output() readonly add = new EventEmitter<MenuItem>();
  @Output() readonly quantityChange = new EventEmitter<number>();

  badges: readonly TagBadge[] = [];
  nameSegments: readonly TextSegment[] = [];
  descriptionSegments: readonly TextSegment[] = [];
  readonly trackByTag = trackByTag;
  readonly trackBySegment = trackBySegment;

  get detailLink(): string {
    return `/menu/${this.item.slug}`;
  }

  get addLabel(): string {
    return `Add ${this.item.name} to cart`;
  }

  ngOnChanges(): void {
    this.badges = toTagBadges(this.item.tags, this.layout === 'card' ? 3 : 2);
    this.nameSegments = highlightSegments(this.item.name, this.highlight);
    this.descriptionSegments = highlightSegments(this.item.description, this.highlight);
  }
}
