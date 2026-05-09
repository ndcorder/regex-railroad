import { describe, test, expect } from 'vitest';
import { lightTheme, darkTheme, type Theme } from '../../src/lib/diagram/themes';

describe('Themes', () => {
	function validateTheme(theme: Theme, name: string) {
		test(`${name} has all required color fields`, () => {
			expect(theme.track).toBeTruthy();
			expect(theme.nodeBackground).toBeTruthy();
			expect(theme.nodeBorder).toBeTruthy();
			expect(theme.nodeText).toBeTruthy();
			expect(theme.containerBorder).toBeTruthy();
			expect(theme.containerFill).toBeTruthy();
			expect(theme.activeGlow).toBeTruthy();
			expect(theme.tracePath).toBeTruthy();
			expect(theme.errorHighlight).toBeTruthy();
		});

		test(`${name} has 12 group colors`, () => {
			expect(theme.groupColors).toHaveLength(12);
		});

		test(`${name} group colors are valid hex or rgba`, () => {
			for (const color of theme.groupColors) {
				expect(color).toMatch(/^#[0-9a-f]{6}$/i);
			}
		});

		test(`${name} group colors are all distinct`, () => {
			expect(new Set(theme.groupColors).size).toBe(12);
		});
	}

	validateTheme(lightTheme, 'lightTheme');
	validateTheme(darkTheme, 'darkTheme');

	test('light and dark themes differ', () => {
		expect(lightTheme.track).not.toBe(darkTheme.track);
		expect(lightTheme.nodeBackground).not.toBe(darkTheme.nodeBackground);
	});
});
