import { expect, type Locator, type Page } from '@playwright/test';

export class CheckoutPage {
  readonly page: Page;
  readonly checkoutHeading: Locator;
  readonly placeOrderButton: Locator;
  readonly payButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.checkoutHeading = page.getByRole('heading', { name: /checkout|review|cart/i }).first();
    this.placeOrderButton = page.getByRole('button', { name: /place order|confirm|checkout|continue to payment/i }).first();
    this.payButton = page.getByRole('button', { name: /pay|complete payment|confirm payment|mock pay/i }).first();
  }

  async goto(): Promise<void> {
    await this.page.goto('/checkout');
  }

  async expectLoaded(): Promise<void> {
    await expect(this.checkoutHeading).toBeVisible();
  }

  async fillGuestDetailsIfNeeded(): Promise<void> {
    const fullName = this.page.getByRole('textbox', { name: /full name|name/i }).first();
    if (await fullName.isVisible().catch(() => false)) {
      const val = await fullName.inputValue().catch(() => '');
      if (!val) await fullName.fill('E2E Traveler');
    }
    const email = this.page.getByRole('textbox', { name: /email/i }).first();
    if (await email.isVisible().catch(() => false)) {
      const val = await email.inputValue().catch(() => '');
      if (!val) await email.fill(`e2e.${Date.now()}@example.test`);
    }
    const phone = this.page.getByRole('textbox', { name: /phone|mobile/i }).first();
    if (await phone.isVisible().catch(() => false)) {
      const val = await phone.inputValue().catch(() => '');
      if (!val) await phone.fill('9876543210');
    }
    const address = this.page.getByLabel(/address line 1|address/i).first();
    if (await address.isVisible().catch(() => false)) {
      const val = await address.inputValue().catch(() => '');
      if (!val) await address.fill('123 Test Street');
    }
    const city = this.page.getByLabel(/city/i).first();
    if (await city.isVisible().catch(() => false)) {
      const val = await city.inputValue().catch(() => '');
      if (!val) await city.fill('Bengaluru');
    }
    const state = this.page.getByLabel(/state code|state/i).first();
    if (await state.isVisible().catch(() => false)) {
      const val = await state.inputValue().catch(() => '');
      if (!val) await state.fill('29');
    }
    const postal = this.page.getByLabel(/postal|pincode|zip/i).first();
    if (await postal.isVisible().catch(() => false)) {
      const val = await postal.inputValue().catch(() => '');
      if (!val) await postal.fill('560001');
    }
  }

  async placeOrder(): Promise<void> {
    await this.fillGuestDetailsIfNeeded();
    await expect(this.placeOrderButton).toBeVisible();
    await this.placeOrderButton.click();
  }

  async completeMockPayment(): Promise<void> {
    // Payment may be a separate step/button on the same or next screen.
    const payButton = this.payButton;
    if (await payButton.isVisible().catch(() => false)) {
      await payButton.click();
      return;
    }
    // If the UI uses a method selector + confirm, pick the first available then confirm.
    const method = this.page.getByRole('radio').first();
    if (await method.isVisible().catch(() => false)) {
      await method.check();
    }
    const confirm = this.page.getByRole('button', { name: /pay|confirm|complete/i }).first();
    await expect(confirm).toBeVisible();
    await confirm.click();
  }

  async expectOrderConfirmed(): Promise<void> {
    const confirmation = this.page
      .getByText(/order confirmed|payment successful|confirmed|paid|thank you/i)
      .first();
    await expect(confirmation).toBeVisible();
  }
}
