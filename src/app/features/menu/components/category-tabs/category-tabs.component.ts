import { NgFor, NgIf, NgOptimizedImage } from '@angular/common';
import {
  AfterViewChecked,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Input,
  OnChanges,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Category, ImageAsset } from '@domain/models';

export interface CategoryTab {
  readonly category: Category;
  /** Photo of one of its dishes, or `null` to show the category's icon. */
  readonly image: ImageAsset | null;
}

/**
 * Sticky, horizontally scrolling category filter. Each tab is a link (`?category=`), so the back
 * button steps through previous filters and the current filter survives a reload.
 */
@Component({
  selector: 'app-category-tabs',
  standalone: true,
  imports: [NgFor, NgIf, NgOptimizedImage, RouterLink],
  template: `
    <nav class="tabs" aria-label="Menu categories">
      <ul class="tabs__list">
        <li>
          <a
            class="tabs__tab"
            routerLink="."
            [queryParams]="{ category: null }"
            queryParamsHandling="merge"
            [attr.aria-current]="activeSlug === null ? 'page' : null"
            data-testid="category-tab-all"
          >
            <span class="tabs__photo"><i class="pi pi-th-large" aria-hidden="true"></i></span>
            All
          </a>
        </li>
        <li *ngFor="let tab of tabs; trackBy: trackById">
          <a
            class="tabs__tab"
            routerLink="."
            [queryParams]="{ category: tab.category.slug }"
            queryParamsHandling="merge"
            [attr.aria-current]="activeSlug === tab.category.slug ? 'page' : null"
            [attr.data-testid]="'category-tab-' + tab.category.slug"
          >
            <span class="tabs__photo">
              <img
                *ngIf="tab.image as image; else icon"
                [ngSrc]="image.src"
                [width]="image.width"
                [height]="image.height"
                alt=""
              />
              <ng-template #icon>
                <i class="pi {{ tab.category.icon }}" aria-hidden="true"></i>
              </ng-template>
            </span>
            {{ tab.category.name }}
          </a>
        </li>
      </ul>
    </nav>
  `,
  styleUrls: ['./category-tabs.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryTabsComponent implements OnChanges, AfterViewChecked {
  @Input() tabs: readonly CategoryTab[] = [];
  @Input() activeSlug: string | null = null;

  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private revealActive = true;

  ngOnChanges(): void {
    this.revealActive = true;
  }

  /** Keeps the active tab visible in the scroller (e.g. after arriving from a home-page chip). */
  ngAfterViewChecked(): void {
    if (!this.revealActive) {
      return;
    }
    this.revealActive = false;
    const active = this.host.nativeElement.querySelector<HTMLElement>('[aria-current="page"]');
    const list = active?.closest('ul');
    if (active && list) {
      const offset = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2;
      list.scrollTo({ left: Math.max(0, offset) });
    }
  }

  trackById(_index: number, tab: CategoryTab): string {
    return tab.category.id;
  }
}
