import { test as base, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { AuthPage } from '../pages/AuthPage';
import { ToursPage } from '../pages/ToursPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { AccountPage } from '../pages/AccountPage';
import { AdminPage } from '../pages/AdminPage';

type Fixtures = {
  authPage: AuthPage;
  toursPage: ToursPage;
  checkoutPage: CheckoutPage;
  accountPage: AccountPage;
  adminPage: AdminPage;
  makeUser: () => { fullName: string; email: string; password: string; phone: string };
  assertNoSeriousA11yViolations: (page: Page, contextName: string) => Promise<void>;
};

export const test = base.extend<Fixtures>({
  authPage: async ({ page }, use) => {
    await use(new AuthPage(page));
  },
  toursPage: async ({ page }, use) => {
    await use(new ToursPage(page));
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
  accountPage: async ({ page }, use) => {
    await use(new AccountPage(page));
  },
  adminPage: async ({ page }, use) => {
    await use(new AdminPage(page));
  },
  makeUser: async ({}, use) => {
    await use(() => {
      const nonce = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      return {
        fullName: `E2E Traveler ${nonce}`,
        email: `e2e.${nonce}@example.test`,
        password: 'Passw0rd!12345',
        phone: '9876543210',
      };
    });
  },
  assertNoSeriousA11yViolations: async ({}, use) => {
    await use(async (page: Page, contextName: string) => {
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter((violation) => {
        const impact = violation.impact ?? '';
        return impact === 'serious' || impact === 'critical';
      });
      expect(
        serious,
        `Serious/critical accessibility violations in ${contextName}:\n${JSON.stringify(serious, null, 2)}`,
      ).toEqual([]);
    });
  },
});

export { expect };
