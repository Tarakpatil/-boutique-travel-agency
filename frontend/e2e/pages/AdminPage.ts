import { expect, type Page } from '@playwright/test';

export class AdminPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto(): Promise<void> {
    await this.page.goto('/admin');
  }

  async gotoRefunds(): Promise<void> {
    await this.goto();
    const refundsLink = this.page.getByRole('link', { name: /refund/i }).first();
    if (await refundsLink.isVisible().catch(() => false)) {
      await refundsLink.click();
    } else {
      await this.page.goto('/admin/refunds');
    }
    await expect(this.page.getByText(/refund/i).first()).toBeVisible();
  }

  async approveFirstPendingRefund(): Promise<void> {
    await this.gotoRefunds();
    // Find a row containing a pending status and an approve action.
    const approveButton = this.page.getByRole('button', { name: /approve/i }).first();
    await expect(approveButton).toBeVisible();
    await approveButton.click();

    // Optional confirmation dialog.
    const confirm = this.page.getByRole('button', { name: /confirm|yes|approve/i }).last();
    if (await confirm.isVisible().catch(() => false)) {
      const label = await confirm.textContent();
      if (label && /confirm|yes|approve/i.test(label)) {
        // avoid double-clicking the same approve button when no dialog exists
        const approveCount = await this.page.getByRole('button', { name: /approve/i }).count();
        if (approveCount > 1 || /confirm|yes/i.test(label)) {
          await confirm.click();
        }
      }
    }

    await expect(this.page.getByText(/approved|completed|success/i).first()).toBeVisible();
  }
}
