import { test, expect } from '@playwright/test';
import { rmSync } from 'node:fs';
import { waitForReady } from './session';
import { RAW_DIR, VIDEO_VIEWPORT, showcaseMonth } from './settings';
import {
  finishRecording,
  glideClick,
  markReady,
  pause,
  scrollToTarget,
  startRecording,
  typeInto,
} from './video';

// Two screen recordings, each of a flow that is already on screen when the
// video starts. `readme/make-gifs.mjs` turns them into the GIFs.

test.beforeAll(() => {
  // Playwright names raw videos at random; only the `<name>.webm` kept by
  // `finishRecording` matters, so earlier runs' leftovers go.
  rmSync(RAW_DIR, { recursive: true, force: true });
});

const DESKTOP_RECORDING = {
  viewport: VIDEO_VIEWPORT,
  size: VIDEO_VIEWPORT,
  deviceScaleFactor: 1,
  locale: 'en',
  timezoneId: 'UTC',
  colorScheme: 'dark' as const,
};

test('tour: dashboard, transactions, calendar, investments', async ({ browser }) => {
  const recording = await startRecording(browser, 'tour', DESKTOP_RECORDING);
  const { page } = recording;

  await page.goto('/dashboard');
  await waitForReady(page);
  await expect(page.getByText('Car Insurance').first()).toBeVisible();
  await page.mouse.move(700, 420);
  markReady(recording);
  await pause(page, 1500);

  await glideClick(page, page.locator('header').getByText('Transactions', { exact: true }), 200);
  await expect(page.getByRole('table')).toBeVisible();
  await waitForReady(page);
  await pause(page, 700);
  await scrollToTarget(page, page.getByText(/Showing 1 - \d+ of/), 100, 10);
  await pause(page, 1500);

  await glideClick(page, page.getByRole('button', { name: 'Calendar', exact: true }), 300);
  const grid = page.getByRole('grid');
  await expect(grid).toBeVisible();
  for (let i = 0; i < showcaseMonth().monthsBack; i++) {
    await glideClick(page, page.getByRole('button', { name: 'Previous month' }), 300);
  }
  await expect(grid.getByText('Parents visiting').first()).toBeVisible();
  await waitForReady(page);
  await pause(page, 1900);

  await glideClick(page, page.locator('header').getByText('Investments', { exact: true }), 200);
  await expect(page.getByRole('heading', { name: /Portfolio Summary/ })).toBeVisible();
  await waitForReady(page);
  await pause(page, 1900);

  await finishRecording(recording);
});

test('rules: build a rule and test it on existing transactions', async ({ browser }) => {
  const recording = await startRecording(browser, 'rules', DESKTOP_RECORDING);
  const { page } = recording;

  await page.goto('/rules');
  await waitForReady(page);
  await expect(page.getByText('Costco receipts')).toBeVisible();
  await page.mouse.move(700, 300);
  markReady(recording);
  await pause(page, 1000);

  await glideClick(page, page.getByRole('link', { name: 'Create rule' }).first(), 200);
  await expect(page.getByRole('heading', { name: 'New rule' })).toBeVisible();
  await typeInto(page, page.getByLabel('Name'), 'Restaurant meals over $50', 30);
  await pause(page, 250);

  await scrollToTarget(page, page.getByRole('heading', { name: 'If', exact: true }), 120, 10);
  await glideClick(page, page.getByRole('button', { name: '+ Add condition' }), 200);
  await page.getByLabel('Field').first().selectOption({ label: 'Category' });
  await pause(page, 350);
  const category = page.getByPlaceholder('Choose a category');
  await typeInto(page, category, 'Restau', 55);
  await glideClick(page, page.getByText('Food: Restaurants', { exact: true }), 250);

  await glideClick(page, page.getByRole('button', { name: '+ Add condition' }), 200);
  await page.getByLabel('Field').nth(1).selectOption({ label: 'Amount (ignoring sign)' });
  await page.getByLabel('Operator').nth(1).selectOption({ label: 'is at least' });
  await typeInto(page, page.getByLabel('Amount'), '50', 70);
  await pause(page, 300);

  await scrollToTarget(page, page.getByRole('heading', { name: 'Then', exact: true }), 120, 10);
  await glideClick(page, page.getByRole('button', { name: '+ Add action' }), 200);
  await page.getByLabel('Action type').selectOption({ label: 'Add tags' });
  await glideClick(page, page.getByText('Choose tags'), 200);
  await glideClick(page, page.getByRole('checkbox', { name: 'Date night' }), 300);
  await page.keyboard.press('Escape');
  await pause(page, 300);

  await scrollToTarget(page, page.getByRole('heading', { name: 'Test', exact: true }), 90, 10);
  await glideClick(page, page.getByRole('button', { name: 'Test rule', exact: true }), 200);
  await expect(page.getByText(/transactions? would change/)).toBeVisible();
  await waitForReady(page);
  await pause(page, 600);
  await scrollToTarget(page, page.getByText(/transactions? would change/), 140, 10);
  await pause(page, 2200);

  await glideClick(page, page.getByText('Cancel', { exact: true }), 200);
  await expect(page.getByRole('heading', { name: 'Rules', exact: true })).toBeVisible();
  await expect(page.getByText('Restaurant meals over $50')).toHaveCount(0);
  await pause(page, 800);

  await finishRecording(recording);
});
