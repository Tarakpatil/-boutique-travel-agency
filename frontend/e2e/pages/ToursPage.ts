import { expect, type Locator, type Page } from '@playwright/test';

export class ToursPage {
  readonly page: Page;
  readonly heading: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: /tours|journeys|discover|explore/i }).first();
  }

  async gotoList(): Promise<void> {
    await this.page.goto('/tours');
    await this.expectLoaded();
  }

  async expectLoaded(): Promise<void> {
    // Either a heading or at least one tour link/card should be visible.
    const tourLink = this.page.getByRole('link', { name: /view|details|explore|book/i }).first();
    const anyHeading = this.page.getByRole('heading').first();
    await expect(anyHeading.or(tourLink)).toBeVisible();
  }

  async openFirstTour(): Promise<void> {
    await this.gotoList();
    const detailsLink = this.page
      .getByRole('link', { name: /view details|details|view tour|explore/i })
      .first();
    if (await detailsLink.isVisible().catch(() => false)) {
      await detailsLink.click();
    } else {
      // Fallback: click the first card-like link inside main.
      await this.page.getByRole('main').getByRole('link').first().click();
    }
    await expect(this.page).toHaveURL(/\/tours\/.+/);
  }

  async addSeatsToCart(seats = 1): Promise<void> {
    // Select a departure if a selector exists.
    const departureCombo = this.page.getByRole('combobox', { name: /departure|date/i }).first();
    if (await departureCombo.isVisible().catch(() => false)) {
      await departureCombo.click();
      const option = this.page.getByRole('option').nth(0);
      if (await option.isVisible().catch(() => false)) {
        await option.click();
      }
    }

    const seatsField = this.page.getByRole('spinbutton', { name: /seat|traveler|guest|quantity/i }).first();
    if (await seatsField.isVisible().catch(() => false)) {
      await seatsField.fill(String(seats));
    } else {
      // Try +/- controls.
      const increase = this.page.getByRole('button', { name: /increase|add|plus|\+/i }).first();
      for (let i = 1; i < seats; i += 1) {
        if (await increase.isVisible().catch(() => false)) {
          await increase.click();
        }
      }
    }

    const addToCart = this.page.getByRole('button', { name: /add to cart|book|reserve/i }).first();
    await expect(addToCart).toBeVisible();
    await addToCart.click();
  }

  async expectSoldOutConflict(): Promise<void> {
    const alert = this.page.getByRole('alert').first();
    await expect(alert).toBeVisible();
  }

  async expectEmptyState(): Promise<void> {
    // Empty state should show a visible message and no navigation into a tour detail.
    const empty = this.page.getByText(/no tours|no results|nothing to show|check back/i).first();
    await expect(empty).toBeVisible();
  }

  async expectServerErrorWithRetry(): Promise<void> {
    const alert = this.page.getByRole('alert').first();
    await expect(alert).toBeVisible();
    const retry = this.page.getByRole('button', { name: /retry|try again|reload/i }).first();
    await expect(retry).toBeVisible();
  }
}
