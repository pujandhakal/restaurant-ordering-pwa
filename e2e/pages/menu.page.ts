import { expect, Locator, Page } from '@playwright/test';

export class MenuPage {
  readonly search: Locator;
  readonly resultsStatus: Locator;

  constructor(private readonly page: Page) {
    this.search = page.getByTestId('menu-search');
    this.resultsStatus = page.getByTestId('menu-results-status');
  }

  async goto(query = ''): Promise<void> {
    await this.page.goto(`/menu${query}`);
    await expect(this.resultsStatus).toContainText(/\d+ dish/);
  }

  card(slug: string): Locator {
    return this.page.getByTestId(`menu-item-${slug}`);
  }

  cards(): Locator {
    return this.page.locator('[data-testid^="menu-item-"]:is(article)');
  }

  async add(slug: string): Promise<void> {
    await this.card(slug).getByTestId('menu-item-add').click();
  }

  category(slug: string): Locator {
    return this.page.getByTestId(`category-tab-${slug}`);
  }
}
