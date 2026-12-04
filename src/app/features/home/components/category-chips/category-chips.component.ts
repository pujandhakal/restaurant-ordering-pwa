import { NgFor } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Category } from '@domain/models';

/** Horizontally scrolling category shortcuts into the menu. */
@Component({
  selector: 'app-category-chips',
  standalone: true,
  imports: [NgFor, RouterLink],
  template: `
    <ul class="chips" aria-label="Menu categories">
      <li>
        <a class="chip" routerLink="/menu" data-testid="category-chip-all">
          <i class="pi pi-th-large" aria-hidden="true"></i>All items
        </a>
      </li>
      <li *ngFor="let category of categories; trackBy: trackById">
        <a
          class="chip"
          routerLink="/menu"
          [queryParams]="{ category: category.slug }"
          [attr.data-testid]="'category-chip-' + category.slug"
        >
          <i class="pi {{ category.icon }}" aria-hidden="true"></i>{{ category.name }}
        </a>
      </li>
    </ul>
  `,
  styleUrls: ['./category-chips.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryChipsComponent {
  @Input() categories: readonly Category[] = [];

  trackById(_index: number, category: Category): string {
    return category.id;
  }
}
