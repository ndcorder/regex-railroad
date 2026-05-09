import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { computeLayout } from '../../src/lib/diagram/layout';
import { renderToSVG } from '../../src/lib/diagram/render';
import { lightTheme, darkTheme } from '../../src/lib/diagram/themes';

function render(pattern: string, theme = lightTheme): string {
	return renderToSVG(computeLayout(parse(pattern, 'js').nodes), theme);
}

describe('SVG Render - Comprehensive', () => {
	describe('Groups Inside Loops', () => {
		test('(a)+ has loop wrapping container', () => {
			const svg = render('(a)+');
			expect(svg).toContain('Group #1');
			expect(svg).toContain('marker-end');
		});

		test('(?:a)+ non-capturing in loop', () => {
			const svg = render('(?:a)+');
			expect(svg).toContain('Non-capturing');
			expect(svg).toContain('marker-end');
		});

		test('(?<name>a)+ named group in loop', () => {
			const svg = render('(?<name>a)+');
			expect(svg).toContain('name');
			expect(svg).toContain('marker-end');
		});

		test('(a){2,5} bounded loop with group', () => {
			const svg = render('(a){2,5}');
			expect(svg).toContain('2 to 5 times');
			expect(svg).toContain('Group #1');
		});
	});

	describe('Branches Inside Containers', () => {
		test('(a|b) branch inside group', () => {
			const svg = render('(a|b)');
			expect(svg).toContain('Group #1');
			expect(svg).toContain('<path');
		});

		test('(a|b|c) three-way branch in group', () => {
			const svg = render('(a|b|c)');
			const paths = svg.match(/<path /g);
			expect(paths!.length).toBeGreaterThanOrEqual(4);
		});

		test('(?:a|b) branch in non-capturing', () => {
			const svg = render('(?:a|b)');
			expect(svg).toContain('Non-capturing');
			expect(svg).toContain('<path');
		});

		test('(?=a|b) branch in lookahead', () => {
			const svg = render('(?=a|b)');
			expect(svg).toContain('Positive lookahead');
			expect(svg).toContain('<path');
		});
	});

	describe('Diamonds Between Boxes', () => {
		test('^a$ has polygon between rects', () => {
			const svg = render('^a$');
			expect(svg).toContain('<polygon');
			expect(svg).toContain('<rect');
		});

		test('\\ba\\b word boundaries around literal', () => {
			const svg = render('\\ba\\b');
			const polygons = svg.match(/<polygon/g);
			expect(polygons!.length).toBeGreaterThanOrEqual(2);
		});

		test('^\\d+$ anchors around loop', () => {
			const svg = render('^\\d+$');
			expect(svg).toContain('<polygon');
			expect(svg).toContain('marker-end');
		});
	});

	describe('Nested Containers', () => {
		test('((a)) two nested groups', () => {
			const svg = render('((a))');
			expect(svg).toContain('Group #1');
			expect(svg).toContain('Group #2');
		});

		test('((?=a)) group wrapping lookahead', () => {
			const svg = render('((?=a))');
			expect(svg).toContain('Group #1');
			expect(svg).toContain('Positive lookahead');
		});

		test('(?:(a)) non-capturing wrapping capturing', () => {
			const svg = render('(?:(a))');
			expect(svg).toContain('Non-capturing');
			expect(svg).toContain('Group #1');
		});

		test('(((a))) triple nesting renders', () => {
			const svg = render('(((a)))');
			const groupMatches = svg.match(/Group #\d/g);
			expect(groupMatches!.length).toBeGreaterThanOrEqual(3);
		});
	});

	describe('Lookarounds Inside Groups Inside Loops', () => {
		test('((?=a))+ lookahead in group in loop', () => {
			const svg = render('((?=a))+');
			expect(svg).toContain('Positive lookahead');
			expect(svg).toContain('Group #1');
			expect(svg).toContain('marker-end');
		});

		test('((?!b)a)+ negative lookahead in group in loop', () => {
			const svg = render('((?!b)a)+');
			expect(svg).toContain('Negative lookahead');
			expect(svg).toContain('marker-end');
		});

		test('((?<=x)y)* lookbehind in group in star-loop', () => {
			const svg = render('((?<=x)y)*');
			expect(svg).toContain('Positive lookbehind');
			expect(svg).toContain('0+ times');
		});
	});

	describe('data-ast-id Uniqueness', () => {
		test('all non-empty ast-ids are unique in simple pattern', () => {
			const svg = render('(a)b+');
			const matches = svg.match(/data-ast-id="([^"]+)"/g) || [];
			const ids = matches.map(m => m.match(/"([^"]+)"/)![1]).filter(id => id !== '');
			expect(new Set(ids).size).toBe(ids.length);
		});

		test('all non-empty ast-ids are unique in complex pattern', () => {
			const svg = render('^(a|b)+\\d$');
			const matches = svg.match(/data-ast-id="([^"]+)"/g) || [];
			const ids = matches.map(m => m.match(/"([^"]+)"/)![1]).filter(id => id !== '');
			expect(new Set(ids).size).toBe(ids.length);
		});

		test('empty pattern has no ast-ids', () => {
			const svg = render('');
			const matches = svg.match(/data-ast-id="([^"]+)"/g) || [];
			const nonEmpty = matches.map(m => m.match(/"([^"]+)"/)![1]).filter(id => id !== '');
			expect(nonEmpty).toHaveLength(0);
		});
	});

	describe('Well-Formed SVG', () => {
		test('no unescaped < in text content', () => {
			const svg = render('[a-z]+');
			const textContents = svg.match(/>([^<]*)</g) || [];
			for (const t of textContents) {
				const inner = t.slice(1, -1);
				expect(inner).not.toContain('<');
			}
		});

		test('all opened <g> tags are closed', () => {
			const svg = render('(a|b)+c');
			const opens = (svg.match(/<g[ >]/g) || []).length;
			const closes = (svg.match(/<\/g>/g) || []).length;
			expect(opens).toBe(closes);
		});

		test('SVG starts and ends correctly', () => {
			const svg = render('(a|b)+');
			expect(svg.startsWith('<svg')).toBe(true);
			expect(svg.endsWith('</svg>')).toBe(true);
		});

		test('no dangling unclosed tags for complex pattern', () => {
			const svg = render('^(?=.*[A-Z])(?=.*\\d)[a-zA-Z\\d]{8,}$');
			const opens = (svg.match(/<g[ >]/g) || []).length;
			const closes = (svg.match(/<\/g>/g) || []).length;
			expect(opens).toBe(closes);
		});
	});

	describe('Both Themes on Every Pattern Type', () => {
		const patterns = [
			{ name: 'literal', pattern: 'a' },
			{ name: 'dot', pattern: '.' },
			{ name: 'anchor', pattern: '^' },
			{ name: 'charClass', pattern: '[a-z]' },
			{ name: 'specialClass', pattern: '\\d' },
			{ name: 'group', pattern: '(a)' },
			{ name: 'alternation', pattern: 'a|b' },
			{ name: 'quantifier', pattern: 'a+' },
			{ name: 'lookahead', pattern: '(?=a)' },
			{ name: 'backreference', pattern: '(a)\\1' },
		];

		for (const { name, pattern } of patterns) {
			test(`${name} renders with light theme`, () => {
				const svg = render(pattern, lightTheme);
				expect(svg).toContain(lightTheme.track);
				expect(svg).toContain(lightTheme.nodeBackground);
			});

			test(`${name} renders with dark theme`, () => {
				const svg = render(pattern, darkTheme);
				expect(svg).toContain(darkTheme.track);
				expect(svg).toContain(darkTheme.nodeBackground);
			});
		}
	});
});
