import { test, expect } from '@playwright/test';

test('step-through debugger advances correctly', async ({ page }) => {
	await page.goto('/');
	await page.fill('[data-testid="regex-input"]', 'ab');
	await page.fill('[data-testid="test-input"]', 'ab');
	await page.click('[data-testid="step-forward"]');
	await expect(page.locator('[data-testid="step-counter"]')).toContainText('Step 2');
});

test('debugger shows match status', async ({ page }) => {
	await page.goto('/');
	await page.fill('[data-testid="regex-input"]', 'a+ab');
	await page.fill('[data-testid="test-input"]', 'aaab');
	await expect(page.locator('[data-testid="debugger-status"]')).toContainText('Match found');
});
