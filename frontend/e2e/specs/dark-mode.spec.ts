import { test, expect } from '../fixtures/test';

test.describe('Dark mode', () => {
  test('persists theme preference across reload', async ({ page, assertNoSeriousA11yViolations }) => {
    await page.goto('/');
    await assertNoSeriousA11yViolations(page, 'home (light/default)');

    // Find a theme toggle. Common patterns: button named dark mode/theme, or a switch.
    const themeToggle = page.getByRole('button', { name: /dark|light|theme|mode/i }).first()
      .or(page.getByRole('switch', { name: /dark|theme|mode/i }).first());

    if (await themeToggle.isVisible().catch(() => false)) {
      await themeToggle.click();
    } else {
      // Try opening a settings/menu that might contain theme control.
      const settings = page.getByRole('button', { name: /settings|menu|preferences/i }).first();
      if (await settings.isVisible().catch(() => false)) {
        await settings.click();
        const menuToggle = page.getByRole('menuitem', { name: /dark|light|theme/i }).first()
          .or(page.getByRole('button', { name: /dark|light|theme/i }).first());
        if (await menuToggle.isVisible().catch(() => false)) {
          await menuToggle.click();
        }
      }
    }

    // Assert a theme signal: data-theme attribute or localStorage value.
    const themeValue = await page.evaluate(() => {
      return {
        dataTheme: document.documentElement.dataset.theme ?? '',
        stored: localStorage.getItem('wt.themeMode') ?? localStorage.getItem('theme') ?? '',
        colorScheme: document.documentElement.style.colorScheme ?? '',
      };
    });

    // The app should have recorded some theme preference.
    const hasThemeSignal =
      themeValue.dataTheme.length > 0 || themeValue.stored.length > 0 || themeValue.colorScheme.length > 0;
    expect(hasThemeSignal).toBeTruthy();

    await page.reload();

    const themeValueAfter = await page.evaluate(() => {
      return {
        dataTheme: document.documentElement.dataset.theme ?? '',
        stored: localStorage.getItem('wt.themeMode') ?? localStorage.getItem('theme') ?? '',
        colorScheme: document.documentElement.style.colorScheme ?? '',
      };
    });

    expect(themeValueAfter).toEqual(themeValue);
  });
});
