import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { computeLayout } from '../../src/lib/diagram/layout';
import { renderToSVG } from '../../src/lib/diagram/render';
import { lightTheme, darkTheme } from '../../src/lib/diagram/themes';
import { patterns } from '../../src/lib/library/patterns';

function render(pattern: string, theme = lightTheme): string {
	return renderToSVG(computeLayout(parse(pattern, 'js').nodes), theme);
}

describe('SVG Render - Combinations', () => {
	describe('Group Inside Loop', () => {
		test('(a)+ light', () => {
			const svg = render('(a)+', lightTheme);
			expect(svg).toContain('Group #1');
			expect(svg).toContain('marker-end');
			expect(svg).toContain(lightTheme.track);
		});

		test('(a)+ dark', () => {
			const svg = render('(a)+', darkTheme);
			expect(svg).toContain('Group #1');
			expect(svg).toContain(darkTheme.track);
		});

		test('(?:ab)* non-capturing in star loop', () => {
			const svg = render('(?:ab)*');
			expect(svg).toContain('Non-capturing');
			expect(svg).toContain('0+ times');
		});

		test('(?<n>x){2,5} named in bounded loop', () => {
			const svg = render('(?<n>x){2,5}');
			expect(svg).toContain('2 to 5 times');
		});
	});

	describe('Branch Inside Container', () => {
		test('(a|b) light', () => {
			const svg = render('(a|b)', lightTheme);
			expect(svg).toContain('Group #1');
			expect(svg).toContain('<path');
			expect(svg).toContain(lightTheme.groupColors[0]);
		});

		test('(a|b) dark', () => {
			const svg = render('(a|b)', darkTheme);
			expect(svg).toContain(darkTheme.groupColors[0]);
		});

		test('(?=a|b|c) branch in lookahead', () => {
			const svg = render('(?=a|b|c)');
			expect(svg).toContain('Positive lookahead');
			expect(svg).toContain('stroke-dasharray');
		});

		test('(a|b|c|d) 4-way branch in group', () => {
			const svg = render('(a|b|c|d)');
			const paths = (svg.match(/<path /g) || []).length;
			expect(paths).toBeGreaterThanOrEqual(6);
		});
	});

	describe('Diamond Between Boxes', () => {
		test('^a$ has polygon and rect', () => {
			const svg = render('^a$');
			expect(svg).toContain('<polygon');
			expect(svg).toContain('<rect');
		});

		test('^\\d+$ anchors around loop', () => {
			const svg = render('^\\d+$');
			expect(svg).toContain('<polygon');
			expect(svg).toContain('marker-end');
		});

		test('\\b[a-z]+\\b boundaries around char class', () => {
			const svg = render('\\b[a-z]+\\b');
			expect(svg).toContain('<polygon');
			expect(svg).toContain('<rect');
		});
	});

	describe('Loop Inside Branch', () => {
		test('a+|b* loops in both branches', () => {
			const svg = render('a+|b*');
			expect(svg).toContain('<path');
			const markers = (svg.match(/marker-end/g) || []).length;
			expect(markers).toBeGreaterThanOrEqual(2);
		});

		test('a+|b loop in one branch', () => {
			const svg = render('a+|b');
			expect(svg).toContain('<path');
			expect(svg).toContain('marker-end');
		});
	});

	describe('Container Inside Container', () => {
		test('((a)) nested groups', () => {
			const svg = render('((a))');
			expect(svg).toContain('Group #1');
			expect(svg).toContain('Group #2');
		});

		test('((?=a)) group around lookahead', () => {
			const svg = render('((?=a))');
			expect(svg).toContain('Group #1');
			expect(svg).toContain('Positive lookahead');
		});

		test('(?:(a)) non-capturing around capturing', () => {
			const svg = render('(?:(a))');
			expect(svg).toContain('Non-capturing');
			expect(svg).toContain('Group #1');
		});

		test('(((a))) triple nesting both themes', () => {
			const light = render('(((a)))', lightTheme);
			const dark = render('(((a)))', darkTheme);
			expect((light.match(/Group #\d/g) || []).length).toBeGreaterThanOrEqual(3);
			expect((dark.match(/Group #\d/g) || []).length).toBeGreaterThanOrEqual(3);
		});
	});

	describe('data-ast-id Uniqueness', () => {
		test('simple pattern: unique ids', () => {
			const svg = render('(a)b+');
			const ids = (svg.match(/data-ast-id="([^"]+)"/g) || [])
				.map(m => m.match(/"([^"]+)"/)![1])
				.filter(id => id !== '');
			expect(new Set(ids).size).toBe(ids.length);
		});

		test('complex pattern: unique ids', () => {
			const svg = render('^(a|b)+\\d[c-f]?$');
			const ids = (svg.match(/data-ast-id="([^"]+)"/g) || [])
				.map(m => m.match(/"([^"]+)"/)![1])
				.filter(id => id !== '');
			expect(new Set(ids).size).toBe(ids.length);
		});

		test('nested groups: unique ids', () => {
			const svg = render('((a)(b))');
			const ids = (svg.match(/data-ast-id="([^"]+)"/g) || [])
				.map(m => m.match(/"([^"]+)"/)![1])
				.filter(id => id !== '');
			expect(new Set(ids).size).toBe(ids.length);
		});
	});

	describe('Well-Formed SVG', () => {
		test('matching <g> open/close tags', () => {
			const svg = render('(a|b)+c');
			const opens = (svg.match(/<g[ >]/g) || []).length;
			const closes = (svg.match(/<\/g>/g) || []).length;
			expect(opens).toBe(closes);
		});

		test('complex pattern balanced tags', () => {
			const svg = render('^(?=.*[A-Z])(?=.*\\d)[a-zA-Z\\d]{8,}$');
			const opens = (svg.match(/<g[ >]/g) || []).length;
			const closes = (svg.match(/<\/g>/g) || []).length;
			expect(opens).toBe(closes);
		});

		test('starts with <svg ends with </svg>', () => {
			const svg = render('(a|b)+');
			expect(svg.startsWith('<svg')).toBe(true);
			expect(svg.endsWith('</svg>')).toBe(true);
		});

		test('no raw < in text content', () => {
			const svg = render('[a-z]+');
			const texts = svg.match(/>([^<]*)</g) || [];
			for (const t of texts) {
				expect(t.slice(1, -1)).not.toContain('<');
			}
		});
	});

	describe('Both Themes on Combinations', () => {
		const combos = [
			{ name: 'group-in-loop', pattern: '(a)+' },
			{ name: 'branch-in-group', pattern: '(a|b)' },
			{ name: 'loop-in-branch', pattern: 'a+|b' },
			{ name: 'anchored-loop', pattern: '^a+$' },
			{ name: 'nested-containers', pattern: '((a))' },
			{ name: 'lookahead-in-group', pattern: '((?=a)b)' },
		];

		for (const { name, pattern } of combos) {
			test(`${name} light theme valid`, () => {
				const svg = render(pattern, lightTheme);
				expect(svg).toContain(lightTheme.track);
				expect(svg).toMatch(/<\/svg>$/);
			});

			test(`${name} dark theme valid`, () => {
				const svg = render(pattern, darkTheme);
				expect(svg).toContain(darkTheme.track);
				expect(svg).toMatch(/<\/svg>$/);
			});
		}
	});

	describe('Library Patterns Render Without Error', () => {
		for (const pat of patterns) {
			test(`pattern "${pat.name}" renders with light theme`, () => {
				const svg = render(pat.pattern);
				expect(svg).toMatch(/^<svg/);
				expect(svg).toMatch(/<\/svg>$/);
			});

			test(`pattern "${pat.name}" renders with dark theme`, () => {
				const svg = render(pat.pattern, darkTheme);
				expect(svg).toMatch(/^<svg/);
				expect(svg).toMatch(/<\/svg>$/);
			});
		}
	});
});
