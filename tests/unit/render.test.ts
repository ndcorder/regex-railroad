import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { computeLayout } from '../../src/lib/diagram/layout';
import { renderToSVG } from '../../src/lib/diagram/render';
import { lightTheme, darkTheme } from '../../src/lib/diagram/themes';

describe('SVG Render', () => {
	test('renders simple literal as SVG string', () => {
		const ast = parse('abc', 'js');
		const layout = computeLayout(ast.nodes);
		const svg = renderToSVG(layout, lightTheme);
		expect(svg).toContain('<svg');
		expect(svg).toContain('</svg>');
	});

	test('SVG contains data-ast-id attributes', () => {
		const ast = parse('abc', 'js');
		const layout = computeLayout(ast.nodes);
		const svg = renderToSVG(layout, lightTheme);
		expect(svg).toContain('data-ast-id');
	});

	test('SVG contains text labels for literals', () => {
		const ast = parse('abc', 'js');
		const layout = computeLayout(ast.nodes);
		const svg = renderToSVG(layout, lightTheme);
		expect(svg).toContain('>a<');
		expect(svg).toContain('>b<');
		expect(svg).toContain('>c<');
	});

	test('SVG uses theme colors', () => {
		const ast = parse('abc', 'js');
		const layout = computeLayout(ast.nodes);
		const svg = renderToSVG(layout, lightTheme);
		expect(svg).toContain(lightTheme.track);
		expect(svg).toContain(lightTheme.nodeBackground);
	});

	test('dark theme produces different colors', () => {
		const ast = parse('abc', 'js');
		const layout = computeLayout(ast.nodes);
		const svgLight = renderToSVG(layout, lightTheme);
		const svgDark = renderToSVG(layout, darkTheme);
		expect(svgLight).not.toEqual(svgDark);
	});

	test('SVG has viewBox attribute', () => {
		const ast = parse('abc', 'js');
		const layout = computeLayout(ast.nodes);
		const svg = renderToSVG(layout, lightTheme);
		expect(svg).toContain('viewBox');
	});

	test('SVG contains filter definition for glow', () => {
		const ast = parse('abc', 'js');
		const layout = computeLayout(ast.nodes);
		const svg = renderToSVG(layout, lightTheme);
		expect(svg).toContain('active-glow');
	});

	test('SVG contains arrowhead marker', () => {
		const ast = parse('abc', 'js');
		const layout = computeLayout(ast.nodes);
		const svg = renderToSVG(layout, lightTheme);
		expect(svg).toContain('arrowhead');
	});

	test('renders group with container rectangle', () => {
		const ast = parse('(abc)', 'js');
		const layout = computeLayout(ast.nodes);
		const svg = renderToSVG(layout, lightTheme);
		expect(svg).toContain('Group #1');
	});

	test('renders alternation with branching paths', () => {
		const ast = parse('a|b', 'js');
		const layout = computeLayout(ast.nodes);
		const svg = renderToSVG(layout, lightTheme);
		// Should contain curve paths for branches
		expect(svg).toContain('<path');
	});

	test('renders loop for quantifier', () => {
		const ast = parse('a+', 'js');
		const layout = computeLayout(ast.nodes);
		const svg = renderToSVG(layout, lightTheme);
		// Should contain loop arrow
		expect(svg).toContain('arrowhead');
	});

	test('renders anchor as diamond/polygon', () => {
		const ast = parse('^', 'js');
		const layout = computeLayout(ast.nodes);
		const svg = renderToSVG(layout, lightTheme);
		expect(svg).toContain('<polygon');
	});

	test('escapes special XML characters in labels', () => {
		const ast = parse('<', 'js');
		const layout = computeLayout(ast.nodes);
		const svg = renderToSVG(layout, lightTheme);
		expect(svg).toContain('&lt;');
		expect(svg).not.toMatch(/<text[^>]*>[^<]*<[^/]/);
	});

	test('entry and exit tracks are rendered', () => {
		const ast = parse('a', 'js');
		const layout = computeLayout(ast.nodes);
		const svg = renderToSVG(layout, lightTheme);
		// Entry and exit lines
		expect(svg).toContain('<line');
	});

	test('renders complex pattern without error', () => {
		const ast = parse('(?:https?://)([\\w.-]+)(?:\\.[a-z]{2,})(/.*)?', 'js');
		const layout = computeLayout(ast.nodes);
		expect(() => renderToSVG(layout, lightTheme)).not.toThrow();
	});

	test('ARIA labels are present on nodes', () => {
		const ast = parse('abc', 'js');
		const layout = computeLayout(ast.nodes);
		const svg = renderToSVG(layout, lightTheme);
		expect(svg).toContain('aria-label');
	});

	test('group colors from theme are used', () => {
		const ast = parse('(a)(b)', 'js');
		const layout = computeLayout(ast.nodes);
		const svg = renderToSVG(layout, lightTheme);
		expect(svg).toContain(lightTheme.groupColors[0]);
	});
});
