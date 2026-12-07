import { expect, Locator, Page } from '@playwright/test';

export class MenuPage {
  readonly resultsStatus: Locator;

  constructor(private readonly page: Page) {
    this.resultsStatus = page.getByTestId('menu-results-status');
  }

  async goto(query = ''): Promise<void> {
    await this.page.goto(`/menu${query}`);
    await expect(this.resultsStatus).toContainText(/\d+ dish/);
  }

  /** Large screens have a search field on the page; phones open one from the app bar. */
  async searchFor(term: string): Promise<void> {
    const open = this.page.getByTestId('bar-search-open');
    if (await open.isVisible()) {
      await open.click();
      await this.page.getByTestId('bar-search').fill(term);
    } else {
      await this.page.getByTestId('menu-search').fill(term);
    }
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
