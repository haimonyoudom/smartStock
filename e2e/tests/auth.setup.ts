import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, test as setup } from '@playwright/test';
import { STATE, users } from '../test-env';

setup('log in as the seeded owner and cashier', async ({ browser }) => {
  await mkdir(fileURLToPath(new URL('../.auth/', import.meta.url)), { recursive: true });

  for (const [role, destination] of [['owner', '/dashboard'], ['cashier', '/new-sale']] as const) {
    const account = users[role];
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto('/login');
    await page.getByLabel('Email').fill(account.email);
    await page.getByLabel('Password').fill(account.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(new RegExp(`${destination}$`));
    await context.storageState({ path: STATE[role] });
    await context.close();
  }
});
