import { NgFor } from '@angular/common';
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
import { Category } from '@domain/models';

/**
 * Sticky, horizontally scrolling category filter. Each tab is a link (`?category=`), so the back
 * button steps through previous filters and the current filter survives a reload.
 */
@Component({
  selector: 'app-category-tabs',
  standalone: true,
  imports: [NgFor, RouterLink],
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
            >All</a
          >
        </li>
        <li *ngFor="let category of categories; trackBy: trackById">
          <a
            class="tabs__tab"
            routerLink="."
            [queryParams]="{ category: category.slug }"
            queryParamsHandling="merge"
            [attr.aria-current]="activeSlug === category.slug ? 'page' : null"
            [attr.data-testid]="'category-tab-' + category.slug"
            >{{ category.name }}</a
          >
        </li>
      </ul>
    </nav>
  `,
  styleUrls: ['./category-tabs.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryTabsComponent implements OnChanges, AfterViewChecked {
  @Input() categories: readonly Category[] = [];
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

  trackById(_index: number, category: Category): string {
    return category.id;
  }
}
