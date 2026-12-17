import { expect, type Page } from '@playwright/test';

export class AccountPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async gotoOrders(): Promise<void> {
    // Prefer direct navigation for stability.
    await this.page.goto('/account/orders');
    if (await this.page.getByRole('heading', { name: /orders|bookings/i }).first().isVisible().catch(() => false)) {
      return;
    }
    // Fallback via nav link.
    const ordersLink = this.page.getByRole('link', { name: /my orders|orders|bookings/i }).first();
    if (await ordersLink.isVisible().catch(() => false)) {
      await ordersLink.click();
    }
  }

  async openFirstOrder(): Promise<void> {
    await this.gotoOrders();
    const openLink = this.page.getByRole('link', { name: /view|details|open/i }).first();
    if (await openLink.isVisible().catch(() => false)) {
      await openLink.click();
    } else {
      // Click first row/action button fallback.
      const rowButton = this.page.getByRole('button', { name: /view|details|open/i }).first();
      if (await rowButton.isVisible().catch(() => false)) {
        await rowButton.click();
      }
    }
    await expect(this.page.getByText(/order|booking/i).first()).toBeVisible();
  }

  async downloadInvoiceAndAssert(): Promise<void> {
    const [download] = await Promise.all([
      this.page.waitForEvent('download'),
      this.page.getByRole('button', { name: /download invoice|invoice/i }).first().click(),
    ]);
    const suggested = download.suggestedFilename();
    expect(suggested.toLowerCase()).toContain('invoice');
    expect(suggested.toLowerCase()).toMatch(/\.pdf$/);

    const savePath = await download.path();
    expect(savePath).toBeTruthy();
    // Read the downloaded file header to verify it is a PDF.
    const fs = await import('node:fs/promises');
    const buffer = await fs.readFile(String(savePath));
    const header = buffer.subarray(0, 5).toString('utf8');
    expect(header).toBe('%PDF-');
  }

  async requestRefund(reason = 'E2E test refund request'): Promise<void> {
    const refundButton = this.page.getByRole('button', { name: /request refund|refund/i }).first();
    await expect(refundButton).toBeVisible();
    await refundButton.click();

    const reasonField = this.page.getByRole('textbox', { name: /reason|note|comment/i }).first();
    if (await reasonField.isVisible().catch(() => false)) {
      await reasonField.fill(reason);
    }
    const confirm = this.page.getByRole('button', { name: /submit|confirm|request refund/i }).last();
    await confirm.click();
    await expect(this.page.getByText(/refund|requested|pending/i).first()).toBeVisible();
  }

  async openCreditNoteIfPresent(): Promise<void> {
    const creditNote = this.page.getByRole('link', { name: /credit note/i }).first()
      .or(this.page.getByRole('button', { name: /credit note/i }).first());
    if (await creditNote.isVisible().catch(() => false)) {
      await creditNote.click();
      await expect(this.page.getByText(/credit note/i).first()).toBeVisible();
    }
  }

  async createSupportTicket(subject: string, message: string): Promise<void> {
    await this.page.goto('/support');
    const newTicket = this.page.getByRole('link', { name: /new ticket|create ticket|contact support/i }).first()
      .or(this.page.getByRole('button', { name: /new ticket|create ticket|contact support/i }).first());
    if (await newTicket.isVisible().catch(() => false)) {
      await newTicket.click();
    }

    const subjectField = this.page.getByRole('textbox', { name: /subject|title/i }).first();
    await expect(subjectField).toBeVisible();
    await subjectField.fill(subject);

    const messageField = this.page.getByRole('textbox', { name: /message|description|details/i }).first();
    await expect(messageField).toBeVisible();
    await messageField.fill(message);

    // Optional category select.
    const category = this.page.getByRole('combobox', { name: /category|type/i }).first();
    if (await category.isVisible().catch(() => false)) {
      await category.click();
      const option = this.page.getByRole('option').first();
      if (await option.isVisible().catch(() => false)) {
        await option.click();
      }
    }

    const submit = this.page.getByRole('button', { name: /submit|create|send/i }).first();
    await submit.click();
    await expect(this.page.getByText(/ticket|support|submitted|created/i).first()).toBeVisible();
  }
}
