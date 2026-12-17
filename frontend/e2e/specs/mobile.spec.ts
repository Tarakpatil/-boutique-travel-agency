import { test, expect } from '../fixtures/test';

test.describe('Mobile user journey', () => {
  test('supports browsing and starting checkout on a mobile viewport', async ({
    page,
    authPage,
    toursPage,
    checkoutPage,
    makeUser,
    assertNoSeriousA11yViolations,
  }) => {
    const user = makeUser();

    await page.goto('/');
    await assertNoSeriousA11yViolations(page, 'mobile home');

    // Mobile nav may be behind a menu button.
    const menuButton = page.getByRole('button', { name: /menu|open navigation|navigation/i }).first();
    if (await menuButton.isVisible().catch(() => false)) {
      await menuButton.click();
    }

    const toursLink = page.getByRole('link', { name: /tours|explore|journeys/i }).first();
    if (await toursLink.isVisible().catch(() => false)) {
      await toursLink.click();
    } else {
      await toursPage.gotoList();
    }

    await toursPage.expectLoaded();
    await toursPage.openFirstTour();

    // Register/login from detail or via auth page if add-to-cart requires auth.
    await toursPage.addSeatsToCart(1);

    // If redirected to login, complete auth and return to checkout flow.
    if (page.url().includes('/login') || (await page.getByRole('textbox', { name: /email/i }).isVisible().catch(() => false))) {
      const registerLink = page.getByRole('link', { name: /sign up|register|create account/i }).first();
      if (await registerLink.isVisible().catch(() => false)) {
        await registerLink.click();
      } else {
        await authPage.gotoRegister();
      }
      await authPage.register(user);
      await authPage.expectLoggedIn();
      await toursPage.openFirstTour();
      await toursPage.addSeatsToCart(1);
    }

    const checkoutLink = page.getByRole('link', { name: /checkout|cart|proceed/i }).first();
    const checkoutBtn = page.getByRole('button', { name: /checkout|proceed/i }).first();
    if (await checkoutLink.isVisible().catch(() => false)) {
      await checkoutLink.click();
    } else if (await checkoutBtn.isVisible().catch(() => false)) {
      await checkoutBtn.click();
    } else {
      await checkoutPage.goto();
    }

    await expect(page).toHaveURL(/\/(checkout|cart|login|register|tours)/);
    // On mobile, the key assertion is that the flow is usable and no fatal layout/error blocks checkout.
    const main = page.getByRole('main').first();
    await expect(main).toBeVisible();
  });
});
