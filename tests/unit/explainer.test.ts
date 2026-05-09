import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { explain } from '../../src/lib/explain/explainer';

describe('Explainer', () => {
	test('explains literal characters', () => {
		const ast = parse('abc', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('a');
	});

	test('explains quantifier with greediness', () => {
		const ast = parse('a+?', 'js');
		const entries = explain(ast.nodes);
		const qEntry = entries.find((e) => e.fragment.includes('+?'));
		expect(qEntry?.description).toContain('lazy');
	});

	test('explains character class', () => {
		const ast = parse('[a-z]', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain("'a' to 'z'");
	});

	test('explains named group', () => {
		const ast = parse('(?<year>\\d{4})', 'js');
		const entries = explain(ast.nodes);
		const groupEntry = entries.find((e) => e.groupInfo);
		expect(groupEntry?.description).toContain('year');
	});

	test('explains dot', () => {
		const ast = parse('.', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('any character');
	});

	test('explains special classes', () => {
		const ast = parse('\\d', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('digit');
	});

	test('explains anchors', () => {
		const ast = parse('^', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('start');
	});

	test('explains alternation', () => {
		const ast = parse('a|b', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('alternative');
	});

	test('explains negated character class', () => {
		const ast = parse('[^a-zA-Z]', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('NOT');
	});

	test('explains lookaround', () => {
		const ast = parse('(?=abc)', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('lookahead');
	});

	// --- Additional explainer tests ---

	test('explains negative lookahead', () => {
		const ast = parse('(?!abc)', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('Negative');
		expect(entries[0].description).toContain('does not match');
	});

	test('explains lookbehind', () => {
		const ast = parse('(?<=abc)', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('lookbehind');
		expect(entries[0].description).toContain('precedes');
	});

	test('explains non-capturing group', () => {
		const ast = parse('(?:abc)', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('Non-capturing');
	});

	test('explains capturing group with number', () => {
		const ast = parse('(abc)', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('#1');
		expect(entries[0].groupInfo?.number).toBe(1);
	});

	test('explains escaped literal', () => {
		const ast = parse('\\.', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('escaped');
	});

	test('explains star quantifier as greedy', () => {
		const ast = parse('a*', 'js');
		const entries = explain(ast.nodes);
		const qEntry = entries.find((e) => e.fragment.includes('*'));
		expect(qEntry?.description).toContain('greedy');
		expect(qEntry?.description).toContain('zero or more');
	});

	test('explains plus quantifier', () => {
		const ast = parse('a+', 'js');
		const entries = explain(ast.nodes);
		const qEntry = entries.find((e) => e.fragment.includes('+'));
		expect(qEntry?.description).toContain('one or more');
	});

	test('explains optional quantifier', () => {
		const ast = parse('a?', 'js');
		const entries = explain(ast.nodes);
		const qEntry = entries.find((e) => e.fragment.includes('?'));
		expect(qEntry?.description).toContain('optional');
	});

	test('explains exact quantifier', () => {
		const ast = parse('a{3}', 'js');
		const entries = explain(ast.nodes);
		const qEntry = entries.find((e) => e.fragment.includes('{3}'));
		expect(qEntry?.description).toContain('exactly 3');
	});

	test('explains range quantifier', () => {
		const ast = parse('a{2,5}', 'js');
		const entries = explain(ast.nodes);
		const qEntry = entries.find((e) => e.fragment.includes('{2,5}'));
		expect(qEntry?.description).toContain('between 2 and 5');
	});

	test('explains \\w', () => {
		const ast = parse('\\w', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('word');
	});

	test('explains \\s', () => {
		const ast = parse('\\s', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('whitespace');
	});

	test('explains \\D (negated)', () => {
		const ast = parse('\\D', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('non-digit');
	});

	test('explains $ anchor', () => {
		const ast = parse('$', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('end');
	});

	test('explains word boundary', () => {
		const ast = parse('\\b', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('word boundary');
	});

	test('explains non-word boundary', () => {
		const ast = parse('\\B', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('NOT');
		expect(entries[0].description).toContain('word boundary');
	});

	test('explains backreference', () => {
		const ast = parse('(a)\\1', 'js');
		const entries = explain(ast.nodes);
		const bref = entries.find((e) => e.fragment.includes('\\1'));
		expect(bref?.description).toContain('group #1');
	});

	test('explains unicode property', () => {
		const ast = parse('\\p{Letter}', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('Unicode');
		expect(entries[0].description).toContain('Letter');
	});

	test('explains alternation with multiple alternatives', () => {
		const ast = parse('a|b|c', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain('alternative');
		const altEntries = entries.filter((e) => e.description.startsWith('Alternative'));
		expect(altEntries).toHaveLength(3);
	});

	test('explanation depth increases for nested structures', () => {
		const ast = parse('(a+)', 'js');
		const entries = explain(ast.nodes);
		const groupEntry = entries.find((e) => e.description.includes('Capturing'));
		const childEntry = entries.find((e) => e.description.includes('Repeat'));
		expect(groupEntry?.depth).toBe(0);
		expect(childEntry?.depth).toBe(1);
	});

	test('explanation fragment contains the regex text', () => {
		const ast = parse('[a-z]', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].fragment).toBe('[a-z]');
	});

	test('character class with mixed member types', () => {
		const ast = parse('[a-z0\\d]', 'js');
		const entries = explain(ast.nodes);
		expect(entries[0].description).toContain("'a' to 'z'");
	});
});
