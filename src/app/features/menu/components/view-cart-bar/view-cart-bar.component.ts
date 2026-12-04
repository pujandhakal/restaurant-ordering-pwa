import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MoneyPipe } from '@shared/pipes/money.pipe';

/** Floating "View cart" shortcut for phones and tablets, shown while the cart has items. */
@Component({
  selector: 'app-view-cart-bar',
  standalone: true,
  imports: [RouterLink, MoneyPipe],
  template: `
    <a class="bar" routerLink="/cart" data-testid="view-cart-bar">
      <span class="bar__count" aria-hidden="true">{{ count }}</span>
      <span class="bar__label"
        >View cart<span class="visually-hidden">, {{ itemsLabel }}</span></span
      >
      <span class="bar__total">{{ subtotalMinor | money }}</span>
    </a>
  `,
  styleUrls: ['./view-cart-bar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ViewCartBarComponent {
  @Input() count = 0;
  @Input() subtotalMinor = 0;

  get itemsLabel(): string {
    return `${this.count} ${this.count === 1 ? 'item' : 'items'}`;
  }
}
