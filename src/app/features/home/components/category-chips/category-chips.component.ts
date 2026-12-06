import { NgFor, NgIf, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, Input, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Category, ImageAsset } from '@domain/models';
import { MoneyPipe } from '@shared/pipes/money.pipe';

/** A category with a representative dish photo and its lowest available price. */
export interface CategoryChipView {
  readonly category: Category;
  readonly image: ImageAsset | null;
  /** Cheapest available item in minor units, or `null` when nothing is available. */
  readonly fromPriceMinor: number | null;
}

/** Number of pastel tones the capsules cycle through. */
const TONES = 5;

/** Category shortcuts into the menu: a carousel of capsule cards with previous/next buttons. */
@Component({
  selector: 'app-category-chips',
  standalone: true,
  imports: [NgFor, NgIf, NgOptimizedImage, RouterLink, MoneyPipe],
  template: `
    <div class="carousel">
      <button
        type="button"
        class="carousel__arrow"
        aria-label="Scroll categories back"
        data-testid="category-prev"
        (click)="scroll(-1)"
      >
        <i class="pi pi-chevron-left" aria-hidden="true"></i>
      </button>

      <ul #track class="chips" aria-label="Menu categories">
        <li *ngFor="let view of categories; let i = index; trackBy: trackById">
          <a
            class="chip chip--tone-{{ i % tones }}"
            routerLink="/menu"
            [queryParams]="{ category: view.category.slug }"
            [attr.data-testid]="'category-chip-' + view.category.slug"
          >
            <span class="chip__media">
              <img
                *ngIf="view.image; else icon"
                class="chip__image"
                [ngSrc]="view.image.src"
                [width]="view.image.width"
                [height]="view.image.height"
                alt=""
              />
              <ng-template #icon>
                <i class="pi {{ view.category.icon }}" aria-hidden="true"></i>
              </ng-template>
            </span>
            <span class="chip__name">{{ view.category.name }}</span>
            <span *ngIf="view.fromPriceMinor !== null" class="chip__price">
              <span class="chip__from">from</span> {{ view.fromPriceMinor | money }}
            </span>
          </a>
        </li>
      </ul>

      <button
        type="button"
        class="carousel__arrow"
        aria-label="Scroll categories forward"
        data-testid="category-next"
        (click)="scroll(1)"
      >
        <i class="pi pi-chevron-right" aria-hidden="true"></i>
      </button>
    </div>
  `,
  styleUrls: ['./category-chips.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryChipsComponent {
  @Input() categories: readonly CategoryChipView[] = [];

  @ViewChild('track', { static: true }) private readonly track!: ElementRef<HTMLElement>;

  readonly tones = TONES;

  /** Scrolls the track by most of its visible width. */
  scroll(direction: -1 | 1): void {
    const track = this.track.nativeElement;
    const reduceMotion =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({
      left: direction * Math.max(track.clientWidth * 0.8, 120),
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  }

  trackById(_index: number, view: CategoryChipView): string {
    return view.category.id;
  }
}
