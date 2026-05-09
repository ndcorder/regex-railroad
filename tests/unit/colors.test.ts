import { describe, test, expect } from 'vitest';
import { getGroupColor, getGroupColorWithAlpha } from '../../src/lib/utils/colors';

describe('Colors', () => {
	test('getGroupColor returns a hex string', () => {
		const color = getGroupColor(0);
		expect(color).toMatch(/^#[0-9a-f]{6}$/i);
	});

	test('getGroupColor wraps around palette', () => {
		const color0 = getGroupColor(0);
		const color12 = getGroupColor(12);
		expect(color0).toBe(color12);
	});

	test('different indices return different colors', () => {
		const colors = new Set<string>();
		for (let i = 0; i < 12; i++) {
			colors.add(getGroupColor(i));
		}
		expect(colors.size).toBe(12);
	});

	test('getGroupColorWithAlpha returns rgba string', () => {
		const color = getGroupColorWithAlpha(0, 0.5);
		expect(color).toMatch(/^rgba\(\d+, \d+, \d+, 0\.5\)$/);
	});

	test('getGroupColorWithAlpha with alpha 1', () => {
		const color = getGroupColorWithAlpha(0, 1);
		expect(color).toContain(', 1)');
	});

	test('getGroupColorWithAlpha with alpha 0', () => {
		const color = getGroupColorWithAlpha(0, 0);
		expect(color).toContain(', 0)');
	});

	test('getGroupColorWithAlpha wraps index like getGroupColor', () => {
		const c1 = getGroupColorWithAlpha(0, 0.5);
		const c2 = getGroupColorWithAlpha(12, 0.5);
		expect(c1).toBe(c2);
	});
});
