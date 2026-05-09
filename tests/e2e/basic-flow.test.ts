import { test, expect } from '@playwright/test';

test('renders railroad diagram for simple regex', async ({ page }) => {
	await page.goto('/');
	await page.fill('[data-testid="regex-input"]', 'abc');
	await expect(page.locator('svg [data-ast-id]').first()).toBeVisible();
});

test('shows explanation panel', async ({ page }) => {
	await page.goto('/');
	await page.fill('[data-testid="regex-input"]', '\\d+');
	await expect(page.locator('[data-testid="explanation-panel"]')).toContainText('digit');
});

test('highlights matches in test string', async ({ page }) => {
	await page.goto('/');
	await page.fill('[data-testid="regex-input"]', '\\d+');
	await page.fill('[data-testid="test-input"]', 'abc 123 def');
	await expect(page.locator('[data-testid="match-highlight"]')).toBeVisible();
});

test('toggles dark mode', async ({ page }) => {
	await page.goto('/');
	await page.click('[data-testid="theme-toggle"]');
	await expect(page.locator('html')).toHaveClass(/dark/);
});

test('shows backtracking warning for dangerous pattern', async ({ page }) => {
	await page.goto('/');
	await page.fill('[data-testid="regex-input"]', '(a+)+$');
	await expect(page.locator('[data-testid="backtrack-warning"]')).toBeVisible();
});
