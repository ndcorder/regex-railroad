import { describe, test, expect } from 'vitest';
import { patterns } from '../../src/lib/library/patterns';
import { parse } from '../../src/lib/parser/parser';

describe('Pattern Library', () => {
	test('has at least 20 patterns', () => {
		expect(patterns.length).toBeGreaterThanOrEqual(20);
	});

	test('every pattern has required fields', () => {
		for (const p of patterns) {
			expect(p.id).toBeTruthy();
			expect(p.name).toBeTruthy();
			expect(p.category).toBeTruthy();
			expect(typeof p.pattern).toBe('string');
			expect(typeof p.flags).toBe('string');
			expect(['js', 'python', 'pcre']).toContain(p.flavor);
			expect(p.description).toBeTruthy();
			expect(p.examples.length).toBeGreaterThan(0);
		}
	});

	test('pattern IDs are unique', () => {
		const ids = patterns.map((p) => p.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	test('all patterns parse without errors', () => {
		for (const p of patterns) {
			const ast = parse(p.pattern, p.flavor);
			expect(ast.errors).toHaveLength(0);
		}
	});

	test('covers required categories', () => {
		const categories = new Set(patterns.map((p) => p.category));
		expect(categories.has('Email')).toBe(true);
		expect(categories.has('URL')).toBe(true);
		expect(categories.has('IP Address')).toBe(true);
		expect(categories.has('Date')).toBe(true);
		expect(categories.has('Phone Number')).toBe(true);
		expect(categories.has('Numbers')).toBe(true);
		expect(categories.has('Web/HTML')).toBe(true);
		expect(categories.has('Security/Passwords')).toBe(true);
	});

	test('examples have input and matches fields', () => {
		for (const p of patterns) {
			for (const ex of p.examples) {
				expect(typeof ex.input).toBe('string');
				expect(typeof ex.matches).toBe('boolean');
			}
		}
	});
});
