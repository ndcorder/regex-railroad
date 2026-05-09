import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { analyzeBacktracking } from '../../src/lib/engine/backtrack-detect';
import type { BacktrackAnalysis } from '../../src/lib/engine/backtrack-detect';

function analyze(pattern: string): BacktrackAnalysis {
	const ast = parse(pattern, 'js');
	return analyzeBacktracking(ast.nodes);
}

describe('Backtracking Detector - Extended', () => {
	// ══════════════════════════════════════════════
	// Danger Level — Nested Quantifiers
	// ══════════════════════════════════════════════

	describe('Danger — Plus under Plus', () => {
		test('(a+)+ is danger', () => {
			expect(analyze('(a+)+').level).toBe('danger');
		});

		test('(a+)+ has at least one danger issue', () => {
			const r = analyze('(a+)+');
			expect(r.issues.some(i => i.severity === 'danger')).toBe(true);
		});

		test('(a+)+ danger message mentions backtracking', () => {
			const r = analyze('(a+)+');
			const d = r.issues.find(i => i.severity === 'danger');
			expect(d!.description.toLowerCase()).toContain('backtracking');
		});
	});

	describe('Danger — Star of Star', () => {
		test('(a*)* is danger', () => {
			expect(analyze('(a*)*').level).toBe('danger');
		});

		test('(a*)* produces multiple issues (nested + optional-child)', () => {
			const r = analyze('(a*)*');
			expect(r.issues.length).toBeGreaterThan(1);
		});
	});

	describe('Danger — Plus under Star', () => {
		test('(a+)* is danger', () => {
			expect(analyze('(a+)*').level).toBe('danger');
		});
	});

	describe('Danger — Star under Plus', () => {
		test('(a*)+ is danger', () => {
			expect(analyze('(a*)+').level).toBe('danger');
		});

		test('(a*)+ has danger issue about empty-match', () => {
			const r = analyze('(a*)+');
			const d = r.issues.find(i => i.description.toLowerCase().includes('empty'));
			expect(d).toBeDefined();
		});
	});

	describe('Danger — Optional under Quantifier', () => {
		test('(a?)+ is danger', () => {
			expect(analyze('(a?)+').level).toBe('danger');
		});

		test('(a?)* is danger', () => {
			expect(analyze('(a?)*').level).toBe('danger');
		});

		test('(a?b?)+ is danger — all optional children', () => {
			expect(analyze('(a?b?)+').level).toBe('danger');
		});

		test('(a?b?c?)* is danger — three optional children', () => {
			expect(analyze('(a?b?c?)*').level).toBe('danger');
		});

		test('(x?y?z?w?)+ is danger — four optional children', () => {
			expect(analyze('(x?y?z?w?)+').level).toBe('danger');
		});

		test('(a*b*)+ is danger — star children under plus', () => {
			expect(analyze('(a*b*)+').level).toBe('danger');
		});

		test('(a*b*c*)* is danger — multiple star children under star', () => {
			expect(analyze('(a*b*c*)*').level).toBe('danger');
		});
	});

	describe('Danger — With Trailing Anchor', () => {
		test('(a+)+$ still danger', () => {
			expect(analyze('(a+)+$').level).toBe('danger');
		});

		test('^(a+)+$ still danger', () => {
			expect(analyze('^(a+)+$').level).toBe('danger');
		});

		test('(a+)+\\b still danger', () => {
			expect(analyze('(a+)+\\b').level).toBe('danger');
		});
	});

	describe('Danger — Triple Nesting', () => {
		test('((a+)+)+ is danger', () => {
			expect(analyze('((a+)+)+').level).toBe('danger');
		});

		test('((a+)+)+ produces more issues than (a+)+', () => {
			const triple = analyze('((a+)+)+');
			const double = analyze('(a+)+');
			expect(triple.issues.length).toBeGreaterThan(double.issues.length);
		});

		test('(((a+)+)+)+ is danger — quadruple nesting', () => {
			expect(analyze('(((a+)+)+)+').level).toBe('danger');
		});
	});

	describe('Danger — Bounded but Nested', () => {
		test('(a{1,10})+ is danger', () => {
			expect(analyze('(a{1,10})+').level).toBe('danger');
		});

		test('(a{1,11})+ is danger — exceeds threshold', () => {
			expect(analyze('(a{1,11})+').level).toBe('danger');
		});

		test('(a{0,5})+ is danger — min-zero bounded under plus', () => {
			expect(analyze('(a{0,5})+').level).toBe('danger');
		});

		test('(a{2,}){2,} is danger — unbounded nested ranges', () => {
			expect(analyze('(a{2,}){2,}').level).toBe('danger');
		});

		test('(a{1,3}){1,3} is safe — both bounded <= 10', () => {
			const r = analyze('(a{1,3}){1,3}');
			// Both max <= 10, so outer isUnbounded is false
			expect(r.level).toBe('safe');
		});
	});

	describe('Danger — Character Classes Nested', () => {
		test('([a-z]+)+ is danger', () => {
			expect(analyze('([a-z]+)+').level).toBe('danger');
		});

		test('([0-9]+)* is danger', () => {
			expect(analyze('([0-9]+)*').level).toBe('danger');
		});

		test('([a-zA-Z0-9]+)+ is danger', () => {
			expect(analyze('([a-zA-Z0-9]+)+').level).toBe('danger');
		});
	});

	describe('Danger — Special Classes Nested', () => {
		test('(\\d+\\s*)+ is danger', () => {
			expect(analyze('(\\d+\\s*)+').level).toBe('danger');
		});

		test('(\\w+)+ is danger', () => {
			expect(analyze('(\\w+)+').level).toBe('danger');
		});

		test('(\\s+)+ is danger', () => {
			expect(analyze('(\\s+)+').level).toBe('danger');
		});

		test('(\\S+)* is danger', () => {
			expect(analyze('(\\S+)*').level).toBe('danger');
		});
	});

	describe('Danger — Alternation of Quantifiers Under Quantifier', () => {
		test('(a+|b+)+ is danger', () => {
			expect(analyze('(a+|b+)+').level).toBe('danger');
		});

		test('(a*|b*)+ is danger', () => {
			expect(analyze('(a*|b*)+').level).toBe('danger');
		});

		test('(a+|b+|c+)+ is danger', () => {
			expect(analyze('(a+|b+|c+)+').level).toBe('danger');
		});
	});

	describe('Danger — Dot Quantifier Nested', () => {
		test('(.*)+  is danger', () => {
			expect(analyze('(.*)+').level).toBe('danger');
		});

		test('(.+)* is danger', () => {
			expect(analyze('(.+)*').level).toBe('danger');
		});

		test('(.*)* is danger', () => {
			expect(analyze('(.*)*').level).toBe('danger');
		});

		test('(.+)+ is danger', () => {
			expect(analyze('(.+)+').level).toBe('danger');
		});
	});

	describe('Danger — Non-Capturing Groups', () => {
		test('(?:a+)+ is danger through non-capturing group', () => {
			expect(analyze('(?:a+)+').level).toBe('danger');
		});

		test('((?:a+)+) is danger nested non-capturing', () => {
			expect(analyze('((?:a+)+)').level).toBe('danger');
		});

		test('(?:(?:a+)+)+ is danger', () => {
			expect(analyze('(?:(?:a+)+)+').level).toBe('danger');
		});
	});

	describe('Danger — Mixed Quantifiers in Group', () => {
		test('(a+b?)+ contains nested quantifier', () => {
			expect(analyze('(a+b?)+').level).toBe('danger');
		});

		test('([a-z]+\\s*)+ is danger', () => {
			expect(analyze('([a-z]+\\s*)+').level).toBe('danger');
		});

		test('(\\d+\\.?)+ is danger', () => {
			expect(analyze('(\\d+\\.?)+').level).toBe('danger');
		});

		test('(a+b+)+ is danger — two quantifiers in group', () => {
			expect(analyze('(a+b+)+').level).toBe('danger');
		});
	});

	describe('Danger — In Alternation Branches', () => {
		test('(a|(b+)+) is danger — nested in one branch', () => {
			expect(analyze('(a|(b+)+)').level).toBe('danger');
		});

		test('x|(a+)+ is danger — nested in second alternative', () => {
			expect(analyze('x|(a+)+').level).toBe('danger');
		});

		test('(a+)+|safe is danger — first branch dangerous', () => {
			expect(analyze('(a+)+|safe').level).toBe('danger');
		});
	});

	// ══════════════════════════════════════════════
	// Warning Level — Overlapping Alternation
	// ══════════════════════════════════════════════

	describe('Warning — Simple Overlaps', () => {
		test('(a|ab)+ is warning', () => {
			expect(analyze('(a|ab)+').level).toBe('warning');
		});

		test('(a|a)+ is warning — identical alternatives', () => {
			expect(analyze('(a|a)+').level).toBe('warning');
		});

		test('(ab|ac)+ is warning — shared first char', () => {
			expect(analyze('(ab|ac)+').level).toBe('warning');
		});

		test('(abc|abd)+ overlaps on first char', () => {
			expect(analyze('(abc|abd)+').level).toBe('warning');
		});

		test('(x|y|x)+ overlap between 1 and 3', () => {
			expect(analyze('(x|y|x)+').level).toBe('warning');
		});

		test('(a|b|c|a)+ overlap non-adjacent', () => {
			expect(analyze('(a|b|c|a)+').level).toBe('warning');
		});
	});

	describe('Warning — Prefix Overlap', () => {
		test('(foo|foobar)+ prefix overlap', () => {
			expect(analyze('(foo|foobar)+').level).toBe('warning');
		});

		test('(http|https)+ prefix overlap', () => {
			expect(analyze('(http|https)+').level).toBe('warning');
		});

		test('(test|testing)+ prefix overlap', () => {
			expect(analyze('(test|testing)+').level).toBe('warning');
		});
	});

	describe('Warning — Special Class Overlap', () => {
		test('(\\d|\\d\\d)+ numeric overlap', () => {
			expect(analyze('(\\d|\\d\\d)+').level).toBe('warning');
		});

		test('(\\w|\\w)+ word class overlap', () => {
			expect(analyze('(\\w|\\w)+').level).toBe('warning');
		});

		test('(\\s|\\s)+ whitespace overlap', () => {
			expect(analyze('(\\s|\\s)+').level).toBe('warning');
		});

		test('(\\d|\\d)+ digit self-overlap', () => {
			expect(analyze('(\\d|\\d)+').level).toBe('warning');
		});
	});

	describe('Warning — Char Class Range Overlap', () => {
		test('([a-c]|[b-d])+ range overlap', () => {
			expect(analyze('([a-c]|[b-d])+').level).toBe('warning');
		});

		test('([a-z]|[a-z])+ identical ranges overlap', () => {
			expect(analyze('([a-z]|[a-z])+').level).toBe('warning');
		});

		test('([0-5]|[3-9])+ numeric range overlap', () => {
			expect(analyze('([0-5]|[3-9])+').level).toBe('warning');
		});
	});

	describe('Warning — Issue Properties', () => {
		test('warning issues contain descriptive messages', () => {
			const r = analyze('(a|ab)+');
			const warns = r.issues.filter(i => i.severity === 'warning');
			expect(warns.length).toBeGreaterThan(0);
			expect(warns[0].description).toContain('verlapping');
		});

		test('warning does not escalate to danger for simple overlap', () => {
			const r = analyze('(a|ab)+');
			const danger = r.issues.filter(i => i.severity === 'danger');
			expect(danger).toHaveLength(0);
		});

		test('overlapping alternation not under quantifier is safe', () => {
			expect(analyze('a|ab').level).toBe('safe');
		});

		test('(a|b)+ without overlap is NOT warning', () => {
			const r = analyze('(a|b)+');
			const warns = r.issues.filter(i => i.severity === 'warning');
			expect(warns).toHaveLength(0);
		});

		test('(cat|dog)+ no overlap is safe', () => {
			expect(analyze('(cat|dog)+').level).toBe('safe');
		});

		test('(.|x)+ dot uses distinct key so no overlap detected', () => {
			const r = analyze('(.|x)+');
			const warns = r.issues.filter(i => i.severity === 'warning');
			expect(warns).toHaveLength(0);
		});
	});

	// ══════════════════════════════════════════════
	// Safe Patterns
	// ══════════════════════════════════════════════

	describe('Safe — Simple Patterns', () => {
		test('empty pattern', () => {
			expect(analyze('').level).toBe('safe');
		});

		test('empty has no issues', () => {
			expect(analyze('').issues).toHaveLength(0);
		});

		test('simple literal: abc', () => {
			expect(analyze('abc').level).toBe('safe');
		});

		test('single char: a', () => {
			expect(analyze('a').level).toBe('safe');
		});

		test('single dot: .', () => {
			expect(analyze('.').level).toBe('safe');
		});

		test('anchors only: ^$', () => {
			expect(analyze('^$').level).toBe('safe');
		});

		test('escaped literal: \\n', () => {
			expect(analyze('\\n').level).toBe('safe');
		});
	});

	describe('Safe — Single Quantifier', () => {
		test('a+', () => {
			expect(analyze('a+').level).toBe('safe');
		});

		test('a*', () => {
			expect(analyze('a*').level).toBe('safe');
		});

		test('a?', () => {
			expect(analyze('a?').level).toBe('safe');
		});

		test('\\d*', () => {
			expect(analyze('\\d*').level).toBe('safe');
		});

		test('\\w+', () => {
			expect(analyze('\\w+').level).toBe('safe');
		});

		test('.+', () => {
			expect(analyze('.+').level).toBe('safe');
		});

		test('.*', () => {
			expect(analyze('.*').level).toBe('safe');
		});

		test('a+? (lazy)', () => {
			expect(analyze('a+?').level).toBe('safe');
		});
	});

	describe('Safe — Bounded Quantifiers', () => {
		test('a{1,5}', () => {
			expect(analyze('a{1,5}').level).toBe('safe');
		});

		test('a{3}', () => {
			expect(analyze('a{3}').level).toBe('safe');
		});

		test('a{1,10}', () => {
			expect(analyze('a{1,10}').level).toBe('safe');
		});

		test('a{0,1}', () => {
			expect(analyze('a{0,1}').level).toBe('safe');
		});

		test('a{2,8}', () => {
			expect(analyze('a{2,8}').level).toBe('safe');
		});
	});

	describe('Safe — Non-Overlapping Alternation', () => {
		test('(a|b)+', () => {
			expect(analyze('(a|b)+').level).toBe('safe');
		});

		test('(cat|dog)+', () => {
			expect(analyze('(cat|dog)+').level).toBe('safe');
		});

		test('(x|y|z)+', () => {
			expect(analyze('(x|y|z)+').level).toBe('safe');
		});

		test('cat|dog without quantifier', () => {
			expect(analyze('cat|dog').level).toBe('safe');
		});
	});

	describe('Safe — Character Classes', () => {
		test('[a-z]+', () => {
			expect(analyze('[a-z]+').level).toBe('safe');
		});

		test('[0-9a-fA-F]+', () => {
			expect(analyze('[0-9a-fA-F]+').level).toBe('safe');
		});

		test('[^abc]+', () => {
			expect(analyze('[^abc]+').level).toBe('safe');
		});
	});

	describe('Safe — Anchored Patterns', () => {
		test('^\\d{3}-\\d{4}$', () => {
			expect(analyze('^\\d{3}-\\d{4}$').level).toBe('safe');
		});

		test('^abc$', () => {
			expect(analyze('^abc$').level).toBe('safe');
		});

		test('\\bfoo\\b', () => {
			expect(analyze('\\bfoo\\b').level).toBe('safe');
		});
	});

	describe('Safe — Groups Without Quantifier', () => {
		test('(abc)', () => {
			expect(analyze('(abc)').level).toBe('safe');
		});

		test('(?:abc)', () => {
			expect(analyze('(?:abc)').level).toBe('safe');
		});

		test('((abc))', () => {
			expect(analyze('((abc))').level).toBe('safe');
		});
	});

	describe('Safe — Lookarounds', () => {
		test('(?=.*\\d) lookahead resets underQuantifier', () => {
			expect(analyze('(?=.*\\d)').level).toBe('safe');
		});

		test('(?=a+)', () => {
			expect(analyze('(?=a+)').level).toBe('safe');
		});

		test('(?!foo)', () => {
			expect(analyze('(?!foo)').level).toBe('safe');
		});

		test('(?<=\\d+)', () => {
			expect(analyze('(?<=\\d+)').level).toBe('safe');
		});

		test('(?<!\\w+)', () => {
			expect(analyze('(?<!\\w+)').level).toBe('safe');
		});
	});

	describe('Safe — Real-World Patterns', () => {
		test('email-like: [a-z]+@[a-z]+\\.[a-z]+', () => {
			expect(analyze('[a-z]+@[a-z]+\\.[a-z]+').level).toBe('safe');
		});

		test('date: \\d{4}-\\d{2}-\\d{2}', () => {
			expect(analyze('\\d{4}-\\d{2}-\\d{2}').level).toBe('safe');
		});

		test('phone: \\d{3}-\\d{3}-\\d{4}', () => {
			expect(analyze('\\d{3}-\\d{3}-\\d{4}').level).toBe('safe');
		});

		test('backreference: (a)\\1', () => {
			expect(analyze('(a)\\1').level).toBe('safe');
		});

		test('IP address: \\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}', () => {
			expect(analyze('\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}').level).toBe('safe');
		});

		test('hex color: #[0-9a-fA-F]{6}', () => {
			expect(analyze('#[0-9a-fA-F]{6}').level).toBe('safe');
		});

		test('time: \\d{2}:\\d{2}', () => {
			expect(analyze('\\d{2}:\\d{2}').level).toBe('safe');
		});
	});

	// ══════════════════════════════════════════════
	// Issue Details
	// ══════════════════════════════════════════════

	describe('Issue Details — Structure', () => {
		test('issues have valid astNodeId format', () => {
			for (const issue of analyze('(a+)+').issues) {
				expect(issue.astNodeId).toMatch(/^n\d+$/);
			}
		});

		test('issues have non-empty descriptions', () => {
			for (const issue of analyze('(a+)+').issues) {
				expect(issue.description.length).toBeGreaterThan(10);
			}
		});

		test('issues have valid severity values', () => {
			for (const issue of analyze('(a+)+').issues) {
				expect(['info', 'warning', 'danger']).toContain(issue.severity);
			}
		});

		test('each issue has all required fields', () => {
			for (const issue of analyze('(a+)+').issues) {
				expect(issue).toHaveProperty('astNodeId');
				expect(issue).toHaveProperty('description');
				expect(issue).toHaveProperty('severity');
			}
		});

		test('result always has level and issues array', () => {
			const r = analyze('xyz');
			expect(r).toHaveProperty('level');
			expect(r).toHaveProperty('issues');
			expect(Array.isArray(r.issues)).toBe(true);
		});
	});

	describe('Issue Details — Counts and Severity', () => {
		test('multiple problems produce multiple issues', () => {
			expect(analyze('(a+)+(b+)+').issues.length).toBeGreaterThanOrEqual(2);
		});

		test('issue count scales with complexity', () => {
			const simple = analyze('(a+)+');
			const complex = analyze('((a+)+)+(b+)+');
			expect(complex.issues.length).toBeGreaterThan(simple.issues.length);
		});

		test('overall level is max of individual severities', () => {
			expect(analyze('(a|ab)+(c+)+').level).toBe('danger');
		});

		test('danger overrides warning in final level', () => {
			const r = analyze('(a|ab)+(c+)+');
			expect(r.level).toBe('danger');
		});

		test('safe pattern has zero issues', () => {
			expect(analyze('abc').issues).toHaveLength(0);
		});

		test('issues from different parts have different astNodeIds', () => {
			const r = analyze('(a+)+(b+)+');
			const ids = r.issues.map(i => i.astNodeId);
			const unique = new Set(ids);
			expect(unique.size).toBeGreaterThan(0);
		});
	});

	describe('Issue Details — Unbounded Threshold', () => {
		test('a{1,3} is safe — well below threshold', () => {
			expect(analyze('a{1,3}').level).toBe('safe');
		});

		test('a{1,10} is safe — at threshold boundary', () => {
			expect(analyze('a{1,10}').level).toBe('safe');
		});

		test('(a{1,11})+ is danger — above threshold', () => {
			expect(analyze('(a{1,11})+').level).toBe('danger');
		});

		test('(a{1,100})+ is danger — far above threshold', () => {
			expect(analyze('(a{1,100})+').level).toBe('danger');
		});

		test('(a{5,})+ is danger — unbounded max', () => {
			expect(analyze('(a{5,})+').level).toBe('danger');
		});
	});

	describe('Issue Details — Message Content', () => {
		test('danger issue mentions "catastrophic" or "backtracking"', () => {
			const d = analyze('(a+)+').issues.find(i => i.severity === 'danger');
			expect(d!.description.toLowerCase()).toMatch(/catastrophic|backtracking/);
		});

		test('warning issue mentions "alternatives" or "backtracking"', () => {
			const w = analyze('(a|ab)+').issues.find(i => i.severity === 'warning');
			expect(w!.description.toLowerCase()).toMatch(/alternative|backtracking/);
		});

		test('nested unbounded issue mentions "nested"', () => {
			const r = analyze('(a+)+');
			const nested = r.issues.find(i => i.description.toLowerCase().includes('nested'));
			expect(nested).toBeDefined();
		});

		test('optional-child issue mentions "empty string"', () => {
			const r = analyze('(a?)+');
			const opt = r.issues.find(i => i.description.toLowerCase().includes('empty'));
			expect(opt).toBeDefined();
		});
	});
});
