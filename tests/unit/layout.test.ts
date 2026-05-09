import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { computeLayout, type LayoutNode } from '../../src/lib/diagram/layout';

describe('Layout', () => {
	test('computes layout for simple literal', () => {
		const ast = parse('abc', 'js');
		const layout = computeLayout(ast.nodes);
		expect(layout).toBeDefined();
		expect(layout.width).toBeGreaterThan(0);
		expect(layout.height).toBeGreaterThan(0);
	});

	test('layout has children for concatenation', () => {
		const ast = parse('abc', 'js');
		const layout = computeLayout(ast.nodes);
		expect(layout.children).toBeDefined();
		expect(layout.children!.length).toBe(3);
	});

	test('layout for empty pattern has minimal size', () => {
		const ast = parse('', 'js');
		const layout = computeLayout(ast.nodes);
		expect(layout).toBeDefined();
		expect(layout.type).toBe('connector');
	});

	test('character class produces box layout', () => {
		const ast = parse('[a-z]', 'js');
		const layout = computeLayout(ast.nodes);
		const child = layout.children![0];
		expect(child.type).toBe('box');
	});

	test('anchor produces diamond layout', () => {
		const ast = parse('^', 'js');
		const layout = computeLayout(ast.nodes);
		const child = layout.children![0];
		expect(child.type).toBe('diamond');
	});

	test('group produces container layout', () => {
		const ast = parse('(abc)', 'js');
		const layout = computeLayout(ast.nodes);
		const child = layout.children![0];
		expect(child.type).toBe('container');
	});

	test('container has label for capturing group', () => {
		const ast = parse('(abc)', 'js');
		const layout = computeLayout(ast.nodes);
		const child = layout.children![0];
		expect(child.containerLabel).toContain('Group #1');
	});

	test('container has label for named group', () => {
		const ast = parse('(?<name>abc)', 'js');
		const layout = computeLayout(ast.nodes);
		const child = layout.children![0];
		expect(child.containerLabel).toContain('name');
	});

	test('non-capturing group label', () => {
		const ast = parse('(?:abc)', 'js');
		const layout = computeLayout(ast.nodes);
		const child = layout.children![0];
		expect(child.containerLabel).toContain('Non-capturing');
	});

	test('alternation produces branch layout', () => {
		const ast = parse('a|b', 'js');
		const layout = computeLayout(ast.nodes);
		const child = layout.children![0];
		expect(child.type).toBe('branch');
	});

	test('branch has children for each alternative', () => {
		const ast = parse('a|b|c', 'js');
		const layout = computeLayout(ast.nodes);
		const child = layout.children![0];
		expect(child.children).toBeDefined();
		expect(child.children!.length).toBe(3);
	});

	test('quantifier produces loop layout', () => {
		const ast = parse('a+', 'js');
		const layout = computeLayout(ast.nodes);
		const child = layout.children![0];
		expect(child.type).toBe('loop');
	});

	test('loop has quantifier label', () => {
		const ast = parse('a{2,5}', 'js');
		const layout = computeLayout(ast.nodes);
		const child = layout.children![0];
		expect(child.label).toContain('2 to 5');
	});

	test('lazy quantifier label includes lazy', () => {
		const ast = parse('a+?', 'js');
		const layout = computeLayout(ast.nodes);
		const child = layout.children![0];
		expect(child.label).toContain('lazy');
	});

	test('dot produces box with "any char" label', () => {
		const ast = parse('.', 'js');
		const layout = computeLayout(ast.nodes);
		const child = layout.children![0];
		expect(child.type).toBe('box');
		expect(child.label).toContain('any char');
	});

	test('special class produces box with descriptive label', () => {
		const ast = parse('\\d', 'js');
		const layout = computeLayout(ast.nodes);
		const child = layout.children![0];
		expect(child.type).toBe('box');
		expect(child.label).toContain('digit');
	});

	test('all layout nodes have non-negative coordinates', () => {
		const ast = parse('(a|b)+[c-z]', 'js');
		const layout = computeLayout(ast.nodes);
		function checkCoords(node: LayoutNode) {
			expect(node.x).toBeGreaterThanOrEqual(0);
			expect(node.y).toBeGreaterThanOrEqual(0);
			expect(node.width).toBeGreaterThan(0);
			expect(node.height).toBeGreaterThan(0);
			if (node.children) node.children.forEach(checkCoords);
		}
		checkCoords(layout);
	});

	test('lookaround produces container with dashed style', () => {
		const ast = parse('(?=abc)', 'js');
		const layout = computeLayout(ast.nodes);
		const child = layout.children![0];
		expect(child.type).toBe('container');
		expect(child.style?.strokeDasharray).toBeDefined();
	});

	test('backreference produces box', () => {
		const ast = parse('(a)\\1', 'js');
		const layout = computeLayout(ast.nodes);
		expect(layout.children).toBeDefined();
		expect(layout.children!.length).toBe(2);
	});

	test('complex pattern layout does not throw', () => {
		const ast = parse(
			'^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$',
			'js'
		);
		expect(() => computeLayout(ast.nodes)).not.toThrow();
	});
});
