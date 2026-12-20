import { expect, test } from '@playwright/test';
import { WEB_URL } from '../test-env';

test.use({ storageState: { cookies: [], origins: [] } });

test('cashier can sign in from a logged-out session', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('cashier@riverside.test');
  await page.getByLabel('Password').fill('SmartStock123!');
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page).toHaveURL(`${WEB_URL}/new-sale`);
  await expect(page.getByRole('heading', { name: 'New Sale' })).toBeVisible();
});
