import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

async function add(page: Page, name: string, attended: number, total: number) {
  const form = page.getByRole('form', { name: 'Add subject' });
  await form.getByRole('textbox', { name: 'Subject' }).fill(name);
  await form.getByLabel('Attended').fill(String(attended));
  await form.getByLabel('Total held').fill(String(total));
  await form.getByRole('button', { name: 'Add' }).click();
}

const card = (page: Page, name: string) =>
  page.getByRole('listitem').filter({ has: page.getByRole('heading', { name }) });

test('shows safe skips and needed classes, and keeps them after a reload', async ({ page }) => {
  await add(page, 'Maths', 31, 40);
  await add(page, 'Physics', 20, 30);

  await expect(card(page, 'Maths')).toContainText('77.5%');
  await expect(card(page, 'Maths')).toContainText('Safe skips: 1');
  await expect(card(page, 'Physics')).toContainText('Needed: 10');

  await page.reload();
  await expect(card(page, 'Maths')).toContainText('31/40 attended');
  await expect(card(page, 'Physics')).toContainText('20/30 attended');
});

test('logging a class updates the count and can be undone', async ({ page }) => {
  await add(page, 'Maths', 3, 4);
  const maths = card(page, 'Maths');

  await maths.getByRole('button', { name: 'Missed today' }).click();
  await expect(maths).toContainText('3/5 attended');
  await maths.getByRole('button', { name: 'Undo missed' }).click();
  await expect(maths).toContainText('3/4 attended');
});

test('rejects more classes attended than held', async ({ page }) => {
  await add(page, 'Maths', 5, 4);
  await expect(page.getByRole('alert')).toContainText('no larger than total');
  await expect(page.getByRole('heading', { name: 'Maths' })).toHaveCount(0);
});

test('a subject can be added with the keyboard alone', async ({ page }) => {
  await page.getByRole('textbox', { name: 'Subject' }).focus();
  await page.keyboard.type('Chemistry');
  await page.keyboard.press('Tab');
  await page.keyboard.type('9');
  await page.keyboard.press('Tab');
  await page.keyboard.type('10');
  await page.keyboard.press('Enter');
  await expect(card(page, 'Chemistry')).toContainText('90.0%');
});

test('a backup restores the data in a fresh browser', async ({ page, browser }) => {
  await add(page, 'Maths', 31, 40);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup' }).click();
  const file = await (await download).path();

  const context = await browser.newContext();
  const fresh = await context.newPage();
  await fresh.goto('http://localhost:4173');
  await fresh.locator('input[type=file]').setInputFiles(file);
  await expect(card(fresh, 'Maths')).toContainText('31/40 attended');
  await context.close();
});

test('a broken backup is refused and keeps the current data', async ({ page }) => {
  await add(page, 'Maths', 31, 40);
  await page.locator('input[type=file]').setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"target":500}'),
  });
  await expect(page.getByRole('alert')).toContainText('Import failed');
  await expect(card(page, 'Maths')).toContainText('31/40 attended');
});
