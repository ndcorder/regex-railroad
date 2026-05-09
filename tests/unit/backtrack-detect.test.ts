import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { analyzeBacktracking } from '../../src/lib/engine/backtrack-detect';

describe('Backtracking Detector', () => {
	test('detects nested quantifiers as danger', () => {
		const ast = parse('(a+)+', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(analysis.level).toBe('danger');
	});

	test('detects star-of-star as danger', () => {
		const ast = parse('(a*)*', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(analysis.level).toBe('danger');
	});

	test('safe pattern reports safe', () => {
		const ast = parse('[a-z]+@[a-z]+', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(analysis.level).toBe('safe');
	});

	test('overlapping alternation under quantifier is warning', () => {
		const ast = parse('(a|ab)+', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(['warning', 'danger']).toContain(analysis.level);
	});

	// --- Additional backtracking detector tests ---

	test('simple literal is safe', () => {
		const ast = parse('abc', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(analysis.level).toBe('safe');
		expect(analysis.issues).toHaveLength(0);
	});

	test('single quantifier is safe', () => {
		const ast = parse('a+', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(analysis.level).toBe('safe');
	});

	test('bounded quantifier is safe', () => {
		const ast = parse('a{1,5}', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(analysis.level).toBe('safe');
	});

	test('(a?)+  is danger (star-of-optional)', () => {
		const ast = parse('(a?)+', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(analysis.level).toBe('danger');
	});

	test('(a+)+ is danger (nested quantifiers)', () => {
		const ast = parse('(a+)+', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(analysis.level).toBe('danger');
	});

	test('non-overlapping alternation under quantifier is safe', () => {
		const ast = parse('(a|b)+', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(analysis.level).toBe('safe');
	});

	test('pattern with anchors and simple quantifier is safe', () => {
		const ast = parse('^\\d{3}-\\d{4}$', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(analysis.level).toBe('safe');
	});

	test('detects danger in catastrophic backtracking pattern (a+)+$', () => {
		const ast = parse('(a+)+$', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(analysis.level).toBe('danger');
	});

	test('issues contain descriptive messages', () => {
		const ast = parse('(a+)+', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(analysis.issues.length).toBeGreaterThan(0);
		for (const issue of analysis.issues) {
			expect(issue.description.length).toBeGreaterThan(0);
			expect(issue.astNodeId.length).toBeGreaterThan(0);
			expect(['info', 'warning', 'danger']).toContain(issue.severity);
		}
	});

	test('character class + simple quantifier is safe', () => {
		const ast = parse('[a-zA-Z0-9]+', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(analysis.level).toBe('safe');
	});

	test('email pattern is safe', () => {
		const ast = parse('[\\w.+-]+@[\\w-]+\\.[a-zA-Z]{2,}', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(analysis.level).toBe('safe');
	});

	test('lookaround with internal quantifier does not trigger false positive', () => {
		const ast = parse('(?=.*\\d)', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(analysis.level).toBe('safe');
	});

	test('multiple issues reported for deeply nested pattern', () => {
		const ast = parse('((a+)+)+', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(analysis.level).toBe('danger');
		expect(analysis.issues.length).toBeGreaterThan(1);
	});

	test('empty pattern is safe', () => {
		const ast = parse('', 'js');
		const analysis = analyzeBacktracking(ast.nodes);
		expect(analysis.level).toBe('safe');
	});
});
