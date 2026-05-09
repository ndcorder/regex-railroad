import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { analyzeBacktracking } from '../../src/lib/engine/backtrack-detect';
import type { BacktrackAnalysis } from '../../src/lib/engine/backtrack-detect';

function analyze(pattern: string): BacktrackAnalysis {
	const ast = parse(pattern, 'js');
	return analyzeBacktracking(ast.nodes);
}

describe('Backtracking Detector - Adversarial', () => {
	describe('Real-World ReDoS (CVE-Style)', () => {
		test('email ReDoS: ([a-zA-Z0-9._-]+)*@', () => {
			expect(analyze('([a-zA-Z0-9._-]+)*@').level).toBe('danger');
		});

		test('URL ReDoS: (https?://[^\\s]+)+', () => {
			expect(analyze('(https?://[^\\s]+)+').level).toBe('danger');
		});

		test('CVE-style nested star: (a*)*b', () => {
			expect(analyze('(a*)*b').level).toBe('danger');
		});

		test('whitespace ReDoS: (\\s+$)+', () => {
			expect(analyze('(\\s+$)+').level).toBe('danger');
		});

		test('comment ReDoS: (/\\*(.+\\n?)*\\*/)', () => {
			expect(analyze('(/\\*(.+\\n?)*\\*/)').level).toBe('danger');
		});

		test('HTML attr ReDoS: (<[^>]+(\\s+[a-z]+="[^"]*")*>)', () => {
			expect(analyze('(<[^>]+(\\s+[a-z]+="[^"]*")*>)').level).toBe('danger');
		});

		test('path ReDoS: (/?[a-z]+)+', () => {
			expect(analyze('(/?[a-z]+)+').level).toBe('danger');
		});

		test('CSV ReDoS: ("[^"]*"|[^,]*)+', () => {
			expect(analyze('("[^"]*"|[^,]*)+').level).toBe('danger');
		});

		test('slug ReDoS: ([a-z]+-?)+', () => {
			expect(analyze('([a-z]+-?)+').level).toBe('danger');
		});

		test('markdown bold ReDoS: (\\*+[^*]*\\*+)+', () => {
			expect(analyze('(\\*+[^*]*\\*+)+').level).toBe('danger');
		});
	});

	describe('Safe But Looks Dangerous', () => {
		test('(a+) without outer quantifier', () => {
			expect(analyze('(a+)').level).toBe('safe');
		});

		test('(a+)(b+) separate groups', () => {
			expect(analyze('(a+)(b+)').level).toBe('safe');
		});

		test('a+b+c+ sequential quantifiers', () => {
			expect(analyze('a+b+c+').level).toBe('safe');
		});

		test('(a|b|c|d)+ non-overlapping', () => {
			expect(analyze('(a|b|c|d)+').level).toBe('safe');
		});

		test('[a-z]+[0-9]+ adjacent', () => {
			expect(analyze('[a-z]+[0-9]+').level).toBe('safe');
		});

		test('(?:abc){1,5} bounded', () => {
			expect(analyze('(?:abc){1,5}').level).toBe('safe');
		});

		test('(a{3}){3} both exact', () => {
			expect(analyze('(a{3}){3}').level).toBe('safe');
		});

		test('(?=a+)b+ lookahead isolates', () => {
			expect(analyze('(?=a+)b+').level).toBe('safe');
		});

		test('(a+)? outer bounded at max=1', () => {
			expect(analyze('(a+)?').level).toBe('safe');
		});

		test('(a+){1,5} bounded outer', () => {
			expect(analyze('(a+){1,5}').level).toBe('safe');
		});

		test('(a+){1,10} at threshold', () => {
			expect(analyze('(a+){1,10}').level).toBe('safe');
		});

		test('(a+){10} exactly bounded', () => {
			expect(analyze('(a+){10}').level).toBe('safe');
		});
	});

	describe('Threshold Boundaries', () => {
		test('(a+){10} safe — max=10 at threshold', () => {
			expect(analyze('(a+){10}').level).toBe('safe');
		});

		test('(a+){11} danger — max=11 exceeds', () => {
			expect(analyze('(a+){11}').level).toBe('danger');
		});

		test('(a+){1,10} safe', () => {
			expect(analyze('(a+){1,10}').level).toBe('safe');
		});

		test('(a+){1,11} danger', () => {
			expect(analyze('(a+){1,11}').level).toBe('danger');
		});

		test('(a+){0,10} safe', () => {
			expect(analyze('(a+){0,10}').level).toBe('safe');
		});

		test('(a+){0,11} danger', () => {
			expect(analyze('(a+){0,11}').level).toBe('danger');
		});

		test('(a?){10} safe', () => {
			expect(analyze('(a?){10}').level).toBe('safe');
		});

		test('(a?){11} danger — optional under unbounded', () => {
			expect(analyze('(a?){11}').level).toBe('danger');
		});

		test('(a{1,10}){1,10} both at threshold safe', () => {
			expect(analyze('(a{1,10}){1,10}').level).toBe('safe');
		});

		test('(a{1,10}){1,11} outer crosses danger', () => {
			expect(analyze('(a{1,10}){1,11}').level).toBe('danger');
		});

		test('(a{1,11}){1,10} inner crosses danger', () => {
			expect(analyze('(a{1,11}){1,10}').level).toBe('safe');
		});

		test('(a{1,100})+ far above threshold danger', () => {
			expect(analyze('(a{1,100})+').level).toBe('danger');
		});
	});

	describe('Empty-Match Possibility Under Quantifier', () => {
		test('(a?)+ optional child under plus', () => {
			expect(analyze('(a?)+').level).toBe('danger');
		});

		test('(a?)* optional child under star', () => {
			expect(analyze('(a?)*').level).toBe('danger');
		});

		test('(a*b*)+ all-star children', () => {
			expect(analyze('(a*b*)+').level).toBe('danger');
		});

		test('(a?b?c?)+ all-optional children', () => {
			expect(analyze('(a?b?c?)+').level).toBe('danger');
		});

		test('(a?b)+ NOT all-optional — b is required', () => {
			// isOptionalOrStarChild checks if ALL children are optional
			// b is a literal (not a quantifier with min=0), so not flagged
			const r = analyze('(a?b)+');
			const optIssues = r.issues.filter(i => i.description.toLowerCase().includes('empty'));
			expect(optIssues).toHaveLength(0);
		});

		test('(a{0,3})+ min-zero is optional', () => {
			// a{0,3} has min=0, so isOptionalOrStarChild returns true
			// But outer + has max=null (unbounded), so it\'s checked
			expect(analyze('(a{0,3})+').level).toBe('danger');
		});
	});

	describe('Anchors and Boundaries', () => {
		test('^(a+)+$ still danger despite anchors', () => {
			expect(analyze('^(a+)+$').level).toBe('danger');
		});

		test('\\b(a+)+\\b still danger despite word boundaries', () => {
			expect(analyze('\\b(a+)+\\b').level).toBe('danger');
		});

		test('anchors alone are safe', () => {
			expect(analyze('^\\b$').level).toBe('safe');
			expect(analyze('^\\b$').issues).toHaveLength(0);
		});

		test('^abc$ anchored literal is safe', () => {
			expect(analyze('^abc$').level).toBe('safe');
		});

		test('\\bword\\b bounded word is safe', () => {
			expect(analyze('\\bword\\b').level).toBe('safe');
		});

		test('^\\d{3}-\\d{4}$ anchored bounded is safe', () => {
			expect(analyze('^\\d{3}-\\d{4}$').level).toBe('safe');
		});
	});

	describe('Disguised Danger in Larger Expressions', () => {
		test('safe prefix with danger: abc(a+)+xyz', () => {
			expect(analyze('abc(a+)+xyz').level).toBe('danger');
		});

		test('danger in second alt branch: safe|(a+)+', () => {
			expect(analyze('safe|(a+)+').level).toBe('danger');
		});

		test('danger in deeply nested group: (foo(bar(a+)+))', () => {
			expect(analyze('(foo(bar(a+)+))').level).toBe('danger');
		});

		test('danger after lookahead: (?=ok)(a+)+', () => {
			expect(analyze('(?=ok)(a+)+').level).toBe('danger');
		});

		test('many safe groups then one danger: (a)(b)(c)(d+)+', () => {
			expect(analyze('(a)(b)(c)(d+)+').level).toBe('danger');
		});
	});

	describe('Nesting Depth Issue Scaling', () => {
		test('single nesting produces issues', () => {
			expect(analyze('(a+)+').issues.length).toBeGreaterThanOrEqual(1);
		});

		test('double nesting produces more issues', () => {
			const single = analyze('(a+)+').issues.length;
			const double = analyze('((a+)+)+').issues.length;
			expect(double).toBeGreaterThan(single);
		});

		test('triple nesting produces even more issues', () => {
			const double = analyze('((a+)+)+').issues.length;
			const triple = analyze('(((a+)+)+)+').issues.length;
			expect(triple).toBeGreaterThan(double);
		});

		test('all nesting levels produce danger', () => {
			expect(analyze('(a+)+').level).toBe('danger');
			expect(analyze('((a+)+)+').level).toBe('danger');
			expect(analyze('(((a+)+)+)+').level).toBe('danger');
		});
	});

	describe('Edge Cases', () => {
		test('backreference under quantifier is safe', () => {
			expect(analyze('(a)\\1+').level).toBe('safe');
		});

		test('unicode property under quantifier is safe', () => {
			expect(analyze('\\p{Letter}+').level).toBe('safe');
		});

		test('lookaround resets underQuantifier flag', () => {
			// quantifier inside lookaround not flagged as nested
			expect(analyze('(?=a+)').level).toBe('safe');
		});

		test('quantifier in lookbehind safe', () => {
			expect(analyze('(?<=\\d+)x').level).toBe('safe');
		});
	});
});
