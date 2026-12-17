import { test, expect } from '../fixtures/test';

test.describe('Authentication', () => {
  test('shows an error for invalid login', async ({ page, authPage, assertNoSeriousA11yViolations }) => {
    await authPage.gotoLogin();
    await assertNoSeriousA11yViolations(page, 'login page');

    await authPage.emailField.fill('nobody@example.test');
    await authPage.passwordField.fill('WrongPassword!123');
    await authPage.loginButton.click();

    await authPage.expectAuthError();
    await expect(page).toHaveURL(/\/login/);
  });

  test('redirects unauthenticated user from protected route to login', async ({ page }) => {
    await page.goto('/account/orders');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('textbox', { name: /email/i })).toBeVisible();
  });

  test('handles session expiry by refreshing or logging out cleanly', async ({ page, authPage, makeUser }) => {
    const user = makeUser();
    await authPage.register(user);
    await authPage.expectLoggedIn();

    // Simulate an expired access token on the next protected API call. The app should
    // either refresh (and retry) or redirect to login. Both are acceptable; no crash/loop.
    let protectedCalls = 0;
    await page.route('**/api/v1/orders**', async (route) => {
      protectedCalls += 1;
      if (protectedCalls === 1) {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ title: 'Unauthorized', status: 401, detail: 'Token expired' }),
        });
        return;
      }
      await route.continue();
    });

    await page.goto('/account/orders');

    const ordersHeading = page.getByRole('heading', { name: /orders|bookings/i }).first();
    const loginField = page.getByRole('textbox', { name: /email/i }).first();
    await expect(ordersHeading.or(loginField)).toBeVisible();

    // If we ended up logged out, the login page should be usable.
    if (await loginField.isVisible().catch(() => false)) {
      await expect(page).toHaveURL(/\/login/);
    }
  });
});
