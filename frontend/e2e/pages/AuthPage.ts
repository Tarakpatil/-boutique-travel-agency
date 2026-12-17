import { expect, type Locator, type Page } from '@playwright/test';

export type RegistrationInput = {
  fullName: string;
  email: string;
  password: string;
  phone: string;
};

export class AuthPage {
  readonly page: Page;
  readonly signInLink: Locator;
  readonly signUpLink: Locator;
  readonly emailField: Locator;
  readonly passwordField: Locator;
  readonly fullNameField: Locator;
  readonly phoneField: Locator;
  readonly loginButton: Locator;
  readonly registerButton: Locator;
  readonly logoutButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.signInLink = page.getByRole('link', { name: /sign in|log in/i }).first();
    this.signUpLink = page.getByRole('link', { name: /sign up|register|create account/i }).first();
    this.emailField = page.getByRole('textbox', { name: /email/i }).first();
    this.passwordField = page.getByLabel(/password/i).first();
    this.fullNameField = page.getByRole('textbox', { name: /full name|name/i }).first();
    this.phoneField = page.getByRole('textbox', { name: /phone|mobile/i }).first();
    this.loginButton = page.getByRole('button', { name: /sign in|log in/i }).first();
    this.registerButton = page.getByRole('button', { name: /sign up|register|create account/i }).first();
    this.logoutButton = page.getByRole('button', { name: /log out|sign out/i }).first();
  }

  async gotoLogin(): Promise<void> {
    await this.page.goto('/login');
    await expect(this.emailField).toBeVisible();
  }

  async gotoRegister(): Promise<void> {
    await this.page.goto('/register');
    await expect(this.emailField).toBeVisible();
  }

  async login(email: string, password: string): Promise<void> {
    await this.gotoLogin();
    await this.emailField.fill(email);
    await this.passwordField.fill(password);
    await this.loginButton.click();
  }

  async register(input: RegistrationInput): Promise<void> {
    await this.gotoRegister();
    await this.fullNameField.fill(input.fullName);
    await this.emailField.fill(input.email);
    if (await this.phoneField.isVisible().catch(() => false)) {
      await this.phoneField.fill(input.phone);
    }
    await this.passwordField.fill(input.password);
    const passwordFields = this.page.getByLabel(/password/i);
    const count = await passwordFields.count();
    if (count > 1) {
      await passwordFields.nth(1).fill(input.password);
    }
    await this.fillIfVisible(/address line 1|address/i, '123 Test Street');
    await this.fillIfVisible(/city/i, 'Bengaluru');
    await this.fillIfVisible(/state code|state/i, '29');
    await this.fillIfVisible(/postal|pincode|zip/i, '560001');
    await this.registerButton.click();
  }

  async expectLoggedIn(): Promise<void> {
    const accountSignal = this.page
      .getByRole('button', { name: /log out|sign out|account|profile/i })
      .first()
      .or(this.page.getByRole('link', { name: /my orders|account|profile|dashboard/i }).first());
    await expect(accountSignal).toBeVisible();
  }

  async logoutIfVisible(): Promise<void> {
    if (await this.logoutButton.isVisible().catch(() => false)) {
      await this.logoutButton.click();
    }
  }

  async expectAuthError(): Promise<void> {
    const alert = this.page.getByRole('alert').first();
    await expect(alert).toBeVisible();
  }

  private async fillIfVisible(label: RegExp, value: string): Promise<void> {
    const field = this.page.getByLabel(label).first();
    if (await field.isVisible().catch(() => false)) {
      const current = await field.inputValue().catch(() => '');
      if (!current) {
        await field.fill(value);
      }
    }
  }
}
