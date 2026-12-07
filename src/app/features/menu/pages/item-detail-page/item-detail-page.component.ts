import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { APP_CONFIG } from '@core/config/app-config';
import { BackNavigationService } from '@core/services/back-navigation.service';
import { HapticsService } from '@core/services/haptics.service';
import { NotificationService } from '@core/services/notification.service';
import { Category, Ingredient, MenuItem, MinuteRange } from '@domain/models';
import { CartStore, MAX_NOTE_LENGTH } from '@domain/state/cart.store';
import { LoadStatus, MenuStore } from '@domain/state/menu.store';
import { EmptyStateComponent } from '@shared/components/empty-state/empty-state.component';
import { QuantityStepperComponent } from '@shared/components/quantity-stepper/quantity-stepper.component';
import { MoneyPipe } from '@shared/pipes/money.pipe';
import { TagBadge, toTagBadges, trackByTag } from '@shared/utils/menu-item-tags';
import { ButtonModule } from 'primeng/button';
import { InputTextareaModule } from 'primeng/inputtextarea';
import { SkeletonModule } from 'primeng/skeleton';
import { combineLatest, map, Observable, startWith, switchMap } from 'rxjs';

import { DishStageComponent } from '../../components/dish-stage/dish-stage.component';

interface ItemDetail {
  readonly item: MenuItem;
  readonly category: Category | null;
  readonly badges: readonly TagBadge[];
  readonly ingredients: readonly Ingredient[];
  readonly deliveryMinutes: MinuteRange;
  readonly inCart: number;
}

export interface ItemDetailViewModel {
  readonly status: LoadStatus;
  /** `undefined` while loading, `null` when the slug matches no item. */
  readonly detail: ItemDetail | null | undefined;
}

/** A single dish (journey steps 6–7): description, quantity, special instructions and "Add to cart". */
@Component({
  selector: 'app-item-detail-page',
  standalone: true,
  imports: [
    AsyncPipe,
    NgIf,
    NgFor,
    RouterLink,
    ReactiveFormsModule,
    ButtonModule,
    InputTextareaModule,
    SkeletonModule,
    DishStageComponent,
    EmptyStateComponent,
    QuantityStepperComponent,
    MoneyPipe,
  ],
  templateUrl: './item-detail-page.component.html',
  styleUrls: ['./item-detail-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ItemDetailPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly navigation = inject(BackNavigationService);
  private readonly menu = inject(MenuStore);
  private readonly cart = inject(CartStore);
  private readonly notifications = inject(NotificationService);
  private readonly haptics = inject(HapticsService);

  readonly maxQuantity = inject(APP_CONFIG).maxItemQuantity;
  readonly maxNoteLength = MAX_NOTE_LENGTH;
  readonly note = new FormControl('', {
    nonNullable: true,
    validators: [Validators.maxLength(MAX_NOTE_LENGTH)],
  });
  readonly trackByTag = trackByTag;
  quantity = 1;

  readonly vm$: Observable<ItemDetailViewModel> = this.route.paramMap.pipe(
    map((params) => params.get('itemSlug') ?? ''),
    switchMap((slug) =>
      combineLatest([
        this.menu.status$,
        this.menu.catalog$.pipe(startWith(null)),
        this.cart.lines$,
      ]).pipe(
        map(([status, catalog, lines]) => {
          if (!catalog) {
            return { status, detail: undefined };
          }
          const item = catalog.items.find((i) => i.slug === slug);
          const detail: ItemDetail | null = item
            ? {
                item,
                category: catalog.categories.find((c) => c.id === item.categoryId) ?? null,
                badges: toTagBadges(item.tags),
                ingredients: item.ingredients ?? [],
                deliveryMinutes: catalog.restaurant.deliveryMinutes,
                inCart: lines.find((line) => line.itemId === item.id)?.quantity ?? 0,
              }
            : null;
          return { status, detail };
        }),
      ),
    ),
  );

  get noteLength(): number {
    return this.note.value.length;
  }

  setQuantity(quantity: number): void {
    this.quantity = quantity;
  }

  retry(): void {
    this.menu.load();
  }

  addToCart(item: MenuItem): void {
    const note = this.note.value.trim();
    if (!this.cart.add(item, this.quantity, note || undefined)) {
      return;
    }
    this.haptics.tap();
    this.notifications.success('Added to cart', `${this.quantity} × ${item.name}`);
    this.quantity = 1;
    this.note.reset();
    this.goBack();
  }

  trackByName(_index: number, ingredient: Ingredient): string {
    return ingredient.name;
  }

  goBack(): void {
    this.navigation.back('/menu');
  }
}
