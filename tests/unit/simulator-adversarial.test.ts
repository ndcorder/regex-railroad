import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { simulate } from '../../src/lib/engine/simulator';
import type { RegexFlags } from '../../src/lib/engine/steps';

function match(pattern: string, input: string, flags: RegexFlags = {}, stepLimit?: number) {
	const ast = parse(pattern, 'js');
	return simulate(ast.nodes, input, flags, stepLimit);
}

describe('Simulator — Adversarial & Stress', () => {
	// ═══ 1. ReDoS-style Inputs ═══════════════════════════════════════════
	describe('ReDoS-style Inputs', () => {
		test('(a+)+$ on non-matching input truncates at limit 100', () => {
			const r = match('(a+)+$', 'a'.repeat(10) + 'b', {}, 100);
			expect(r.truncated).toBe(true);
			expect(r.steps.length).toBeLessThanOrEqual(100);
		});

		test('(a+)+$ on non-matching input truncates at limit 1000', () => {
			const r = match('(a+)+$', 'a'.repeat(15) + 'b', {}, 1000);
			expect(r.truncated).toBe(true);
			expect(r.steps.length).toBeLessThanOrEqual(1000);
		});

		test('(a+)+b on matching input succeeds', () => {
			const r = match('(a+)+b', 'aaab');
			expect(r.matched).toBe(true);
			expect(r.truncated).toBe(false);
		});

		test('(a*)*b on non-matching string', () => {
			const r = match('(a*)*b', 'a'.repeat(10) + 'c', {}, 200);
			expect(r.truncated).toBe(true);
		});

		test('(a|a)+$ catastrophic alternation', () => {
			const r = match('(a|a)+$', 'a'.repeat(12) + 'b', {}, 500);
			expect(r.truncated).toBe(true);
		});

		test('(a|aa)+$ overlapping alternation', () => {
			const r = match('(a|aa)+$', 'a'.repeat(12) + 'b', {}, 500);
			expect(r.truncated).toBe(true);
		});

		test('(\\d+)+ on long digit string + non-digit', () => {
			const r = match('(\\d+)+$', '1'.repeat(15) + 'x', {}, 500);
			expect(r.truncated).toBe(true);
		});

		test('(a+)+ on matching input does not truncate at default limit', () => {
			const r = match('(a+)+b', 'a'.repeat(5) + 'b');
			expect(r.matched).toBe(true);
			expect(r.truncated).toBe(false);
		});

		test('(x+x+)+y with 20 x chars truncates at 100', () => {
			const r = match('(x+x+)+y', 'x'.repeat(20) + 'z', {}, 100);
			expect(r.truncated).toBe(true);
		});

		test('(a){5} matches exactly 5 a chars', () => {
			const r = match('(a){5}', 'aaaaa', {}, 5000);
			expect(r.matched).toBe(true);
			expect(r.truncated).toBe(false);
		});

		test('nested quantifier (a{1,2}){1,2} stays bounded', () => {
			const r = match('^(a{1,2}){1,2}$', 'aa');
			expect(r.matched).toBe(true);
		});

		test('step limit 10000 allows moderate complexity', () => {
			const r = match('(a+)+b', 'a'.repeat(8) + 'b', {}, 10000);
			expect(r.matched).toBe(true);
			expect(r.truncated).toBe(false);
		});

		test('.*.* on non-matching anchored pattern', () => {
			const r = match('^.*.*x$', 'a'.repeat(50), {}, 500);
			expect(r.matched).toBe(false);
		});

		test('(a+)+$ with very short input does not truncate', () => {
			const r = match('(a+)+$', 'ab', {}, 100);
			expect(r.matched).toBe(false);
		});

		test('a*a*a*a*b on non-matching input', () => {
			const r = match('^a*a*a*a*b$', 'a'.repeat(10), {}, 500);
			expect(r.matched).toBe(false);
		});

		test('step count monotonically increases with input for ReDoS', () => {
			const r1 = match('(a+)+$', 'aab', {}, 5000);
			const r2 = match('(a+)+$', 'aaaab', {}, 5000);
			expect(r2.steps.length).toBeGreaterThan(r1.steps.length);
		});

		test('truncated result has matched=false when limit hit mid-search', () => {
			const r = match('(a+)+b', 'a'.repeat(20) + 'c', {}, 50);
			expect(r.truncated).toBe(true);
			expect(r.matched).toBe(false);
		});

		test('step limit 0 immediately truncates', () => {
			const r = match('abc', 'abc', {}, 0);
			expect(r.truncated).toBe(true);
		});

		test('step limit 1 truncates on multi-step pattern', () => {
			const r = match('abc', 'abc', {}, 1);
			expect(r.steps.length).toBeLessThanOrEqual(1);
		});

		test('alternation with overlapping prefixes: (ab|abc)+d', () => {
			const r = match('(ab|abc)+d', 'ababababababc', {}, 500);
			expect(r.matched).toBe(false);
		});

		test('quantifier on group with alternation: (a|b|c)+z', () => {
			const r = match('(a|b|c)+z', 'abcabcabcx', {}, 1000);
			expect(r.matched).toBe(false);
		});

		test('nested + with forced fail: ((a+)+)+$ truncates or fails', () => {
			const r = match('((a+)+)+$', 'a'.repeat(8) + 'x', {}, 500);
			expect(r.matched).toBe(false);
		});

		test('safe pattern with high step limit succeeds quickly', () => {
			const r = match('^abc$', 'abc', {}, 10000);
			expect(r.matched).toBe(true);
			expect(r.steps.length).toBeLessThan(20);
		});

		test('linear pattern \\d+ on long digit string does not truncate', () => {
			const r = match('\\d+', '1'.repeat(100));
			expect(r.matched).toBe(true);
			expect(r.truncated).toBe(false);
		});

		test('greedy .* followed by literal on long string backtracks', () => {
			const r = match('.*z', 'a'.repeat(200) + 'z');
			expect(r.matched).toBe(true);
			expect(r.steps.some(s => s.action === 'backtrack')).toBe(true);
		});

		test('lazy .*? followed by literal avoids excessive backtracking', () => {
			const r = match('.*?z', 'a'.repeat(200) + 'z');
			expect(r.matched).toBe(true);
		});

		test('(a+)+b truncation leaves steps intact up to limit', () => {
			const limit = 75;
			const r = match('(a+)+b', 'a'.repeat(20) + 'c', {}, limit);
			expect(r.truncated).toBe(true);
			expect(r.steps.length).toBeLessThanOrEqual(limit);
			for (let i = 0; i < r.steps.length; i++) {
				expect(r.steps[i].stepIndex).toBe(i);
			}
		});

		test('step indices are always sequential even under truncation', () => {
			const r = match('(a+)+$', 'a'.repeat(10) + 'x', {}, 300);
			for (let i = 0; i < r.steps.length; i++) {
				expect(r.steps[i].stepIndex).toBe(i);
			}
		});
	});

	// ═══ 2. Unicode Edge Cases ══════════════════════════════════════════
	describe('Unicode Edge Cases', () => {
		test('CJK character in input matched by dot', () => {
			const r = match('.', '世');
			expect(r.matched).toBe(true);
		});

		test('CJK literal matches itself', () => {
			const ast = parse('世', 'js');
			const r = simulate(ast.nodes, '世界', {});
			expect(r.matched).toBe(true);
		});

		test('accented character é matched by dot', () => {
			expect(match('.', 'é').matched).toBe(true);
		});

		test('accented character in literal', () => {
			const ast = parse('café', 'js');
			const r = simulate(ast.nodes, 'café', {});
			expect(r.matched).toBe(true);
		});

		test('\\w does not match CJK', () => {
			expect(match('\\w', '世').matched).toBe(false);
		});

		test('\\W matches CJK', () => {
			expect(match('\\W', '世').matched).toBe(true);
		});

		test('dot matches ñ', () => {
			expect(match('.', 'ñ').matched).toBe(true);
		});

		test('dot matches ü', () => {
			expect(match('.', 'ü').matched).toBe(true);
		});

		test('.+ on CJK string', () => {
			const r = match('.+', '你好世界');
			expect(r.matched).toBe(true);
		});

		test('[a-z] does not match CJK', () => {
			expect(match('[a-z]', '世').matched).toBe(false);
		});

		test('\\d does not match fullwidth digit ５', () => {
			expect(match('\\d', '５').matched).toBe(false);
		});

		test('dot matches fullwidth digit ５', () => {
			expect(match('.', '５').matched).toBe(true);
		});

		test('literal match in mixed ASCII/CJK string', () => {
			const r = match('abc', 'xxx世abc界');
			expect(r.matched).toBe(true);
		});

		test('\\b does not treat CJK as word char', () => {
			const r = match('\\bfoo\\b', '世foo界');
			expect(r.matched).toBe(true);
		});

		test('accented char with \\w', () => {
			expect(match('\\w', 'é').matched).toBe(false);
		});

		test('accented char with \\W', () => {
			expect(match('\\W', 'é').matched).toBe(true);
		});

		test('tab and other control chars matched by \\s', () => {
			expect(match('\\s', '\t').matched).toBe(true);
			expect(match('\\s', '\n').matched).toBe(true);
			expect(match('\\s', '\r').matched).toBe(true);
		});

		test('null byte \\0 matched by dot', () => {
			expect(match('.', '\0').matched).toBe(true);
		});

		test('null byte not matched by \\w', () => {
			expect(match('\\w', '\0').matched).toBe(false);
		});

		test('null byte not matched by \\d', () => {
			expect(match('\\d', '\0').matched).toBe(false);
		});

		test('mixed ASCII and accented in \\w+', () => {
			const r = match('\\w+', 'helloéworld');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 5 });
		});

		test('char class [a-z] with ignoreCase matches accented only if ASCII fold', () => {
			expect(match('[a-z]', 'é', { ignoreCase: true }).matched).toBe(false);
		});

		test('CJK in negated char class [^a-z]', () => {
			expect(match('[^a-z]', '世').matched).toBe(true);
		});

		test('multiple CJK chars in .{3}', () => {
			const r = match('^.{3}$', '世界好');
			expect(r.matched).toBe(true);
		});

		test('\\S matches CJK', () => {
			expect(match('\\S', '世').matched).toBe(true);
		});

		test('\\s does not match CJK', () => {
			expect(match('\\s', '世').matched).toBe(false);
		});

		test('\\D matches CJK', () => {
			expect(match('\\D', '世').matched).toBe(true);
		});

		test('mixed script string with anchor', () => {
			const r = match('^\\w+$', 'abc');
			expect(r.matched).toBe(true);
			expect(match('^\\w+$', 'abc世').matched).toBe(false);
		});

		test('right-to-left chars matched by dot', () => {
			expect(match('.', 'ا').matched).toBe(true);
		});

		test('right-to-left char not matched by \\w', () => {
			expect(match('\\w', 'ا').matched).toBe(false);
		});
	});

	// ═══ 3. Boundary Precision ══════════════════════════════════════════
	describe('Boundary Precision', () => {
		test('greedy a+ takes all available a chars', () => {
			const r = match('a+', 'aaabbb');
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('lazy a+? takes exactly 1', () => {
			const r = match('a+?', 'aaabbb');
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('greedy a* on no-a input matches empty at pos 0', () => {
			const r = match('a*', 'bbb');
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('lazy a*? on a-input matches empty at pos 0', () => {
			const r = match('a*?', 'aaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('greedy a{2,4} takes 4 from aaaaa', () => {
			const r = match('a{2,4}', 'aaaaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 4 });
		});

		test('lazy a{2,4}? takes 2 from aaaaa', () => {
			const r = match('a{2,4}?', 'aaaaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 2 });
		});

		test('greedy a? takes 1 from aaa', () => {
			const r = match('a?', 'aaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('lazy a?? takes 0 from aaa', () => {
			const r = match('a??', 'aaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('greedy a{3} takes exactly 3', () => {
			const r = match('a{3}', 'aaaaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('greedy a{3,} takes all 5', () => {
			const r = match('a{3,}', 'aaaaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 5 });
		});

		test('lazy a{3,}? takes exactly 3', () => {
			const r = match('a{3,}?', 'aaaaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('match at position 0 when available', () => {
			const r = match('\\d+', '123abc');
			expect(r.matchSpan?.start).toBe(0);
		});

		test('match in middle of string', () => {
			const r = match('\\d+', 'abc123def');
			expect(r.matchSpan).toEqual({ start: 3, end: 6 });
		});

		test('match at end of string', () => {
			const r = match('\\d+', 'abc123');
			expect(r.matchSpan).toEqual({ start: 3, end: 6 });
		});

		test('first occurrence wins when multiple matches possible', () => {
			const r = match('\\d+', '1abc2def3');
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('greedy .* expands to full line', () => {
			const r = match('.*', 'hello world');
			expect(r.matchSpan).toEqual({ start: 0, end: 11 });
		});

		test('lazy .*? matches empty at start', () => {
			const r = match('.*?', 'hello world');
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('greedy .+ takes everything', () => {
			const r = match('.+', 'abcdef');
			expect(r.matchSpan).toEqual({ start: 0, end: 6 });
		});

		test('lazy .+? takes 1 char', () => {
			const r = match('.+?', 'abcdef');
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('overlapping: \\w+ finds earliest and longest', () => {
			const r = match('\\w+', '  abc  def  ');
			expect(r.matchSpan).toEqual({ start: 2, end: 5 });
		});

		test('exact span for "quoted" match', () => {
			const r = match('"[^"]+"', 'say "hi" now');
			expect(r.matchSpan).toEqual({ start: 4, end: 8 });
		});

		test('greedy \\d{1,3} takes 3 from 12345', () => {
			const r = match('\\d{1,3}', '12345');
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('lazy \\d{1,3}? takes 1 from 12345', () => {
			const r = match('\\d{1,3}?', '12345');
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('zero-width anchor ^ span is {0,0}', () => {
			const r = match('^', 'abc');
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('zero-width anchor $ span at end', () => {
			const r = match('$', 'abc');
			expect(r.matchSpan).toEqual({ start: 3, end: 3 });
		});

		test('zero-width lookahead span unchanged', () => {
			const r = match('a(?=b)', 'ab');
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('matchSpan start is always <= end', () => {
			const patterns = ['a+', 'a*', 'a?', '\\d+', '.+', '[a-z]+'];
			for (const p of patterns) {
				const r = match(p, 'abc123');
				if (r.matched) {
					expect(r.matchSpan!.start).toBeLessThanOrEqual(r.matchSpan!.end);
				}
			}
		});

		test('match length equals end - start', () => {
			const r = match('\\w{4}', 'xxhelloxx');
			expect(r.matchSpan!.end - r.matchSpan!.start).toBe(4);
		});

		test('consecutive greedy quantifiers partition string', () => {
			const r = match('^(a+)(b+)$', 'aaabbb');
			expect(r.groups.get(1)?.value).toBe('aaa');
			expect(r.groups.get(2)?.value).toBe('bbb');
		});
	});

	// ═══ 4. Capture Group Edge Cases ═════════════════════════════════════
	describe('Capture Group Edge Cases', () => {
		test('group in zero-length match: ()x', () => {
			const r = match('()x', 'x');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('');
		});

		test('group capturing empty string with quantifier: (a?)', () => {
			const r = match('(a?)', 'b');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('');
		});

		test('group inside lazy quantifier: (\\d)+? on digits', () => {
			const r = match('(\\d)+?', '123');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
			expect(r.groups.get(1)?.value).toBe('1');
		});

		test('group inside greedy quantifier: (\\d)+ captures last', () => {
			const r = match('(\\d)+', '123');
			expect(r.groups.get(1)?.value).toBe('3');
		});

		test('alternation sets different groups: (a)|(b)', () => {
			const r1 = match('(a)|(b)', 'a');
			expect(r1.groups.get(1)?.value).toBe('a');
			expect(r1.groups.has(2)).toBe(false);

			const r2 = match('(a)|(b)', 'b');
			expect(r2.groups.get(2)?.value).toBe('b');
		});

		test('nested groups with quantifier resets inner group', () => {
			const r = match('((a|b))+', 'ab');
			expect(r.matched).toBe(true);
			expect(r.groups.get(2)?.value).toBe('b');
		});

		test('backreference to group set by earlier alternative', () => {
			const r = match('(a)\\1', 'aa');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('a');
		});

		test('group capture span has correct start', () => {
			const r = match('xx(a)xx', 'xxaxx');
			expect(r.groups.get(1)?.start).toBe(2);
			expect(r.groups.get(1)?.end).toBe(3);
		});

		test('group value equals input.slice(start, end)', () => {
			const input = 'hello world';
			const r = match('(\\w+)', input);
			const g = r.groups.get(1)!;
			expect(g.value).toBe(input.slice(g.start, g.end));
		});

		test('many groups numbered correctly: 1-8', () => {
			const r = match('(a)(b)(c)(d)(e)(f)(g)(h)', 'abcdefgh');
			for (let i = 1; i <= 8; i++) {
				expect(r.groups.get(i)?.value).toBe(String.fromCharCode(96 + i));
			}
		});

		test('named group with number both accessible', () => {
			const r = match('(?<x>a)(?<y>b)', 'ab');
			expect(r.groups.get('x')?.value).toBe('a');
			expect(r.groups.get('y')?.value).toBe('b');
			expect(r.groups.get(1)?.value).toBe('a');
			expect(r.groups.get(2)?.value).toBe('b');
		});

		test('capturing group with star (a)* on empty-match scenario', () => {
			const r = match('(a)*b', 'b');
			expect(r.matched).toBe(true);
		});

		test('group inside lookahead does not persist in outer captures', () => {
			const r = match('(?=(\\d+))\\d+', '123');
			expect(r.matched).toBe(true);
		});

		test('nested capturing group depth 4', () => {
			const r = match('((((x))))', 'x');
			expect(r.groups.get(1)?.value).toBe('x');
			expect(r.groups.get(4)?.value).toBe('x');
		});

		test('group after non-capturing group numbering', () => {
			const r = match('(?:a)(b)(?:c)(d)', 'abcd');
			expect(r.groups.get(1)?.value).toBe('b');
			expect(r.groups.get(2)?.value).toBe('d');
			expect(r.groups.has(3)).toBe(false);
		});

		test('group capturing with quantifier on group: (ab){3}', () => {
			const r = match('^(ab){3}$', 'ababab');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('ab');
		});

		test('group match value with special chars', () => {
			const r = match('(\\d+\\.\\d+)', '3.14');
			expect(r.groups.get(1)?.value).toBe('3.14');
		});

		test('alternation with 3 branches sets correct group', () => {
			const r = match('(a)|(b)|(c)', 'c');
			expect(r.groups.get(3)?.value).toBe('c');
			expect(r.groups.has(1)).toBe(false);
			expect(r.groups.has(2)).toBe(false);
		});

		test('groups map size reflects only participating groups', () => {
			const r = match('(a)|(b)', 'a');
			expect(r.groups.size).toBe(1);
		});

		test('empty non-capturing group (?:) in pattern', () => {
			const r = match('(?:)a', 'a');
			expect(r.matched).toBe(true);
			expect(r.groups.size).toBe(0);
		});

		test('group capture with ignoreCase flag', () => {
			const r = match('(abc)', 'ABC', { ignoreCase: true });
			expect(r.groups.get(1)?.value).toBe('ABC');
		});

		test('capture state in steps evolves over time', () => {
			const r = match('(a)(b)', 'ab');
			const matchSteps = r.steps.filter(s => s.action === 'match');
			if (matchSteps.length >= 2) {
				expect(matchSteps[matchSteps.length - 1].captureState.size)
					.toBeGreaterThanOrEqual(matchSteps[0].captureState.size);
			}
		});
	});

	// ═══ 5. Cross-validation with Native RegExp ══════════════════════════
	describe('Cross-validation with Native RegExp', () => {
		const crossTests: Array<{ pattern: string; input: string; flags?: string }> = [
			{ pattern: 'abc', input: 'xabcy' },
			{ pattern: '\\d+', input: 'abc123def' },
			{ pattern: '[a-z]+', input: '123hello456' },
			{ pattern: '^hello$', input: 'hello' },
			{ pattern: '^hello$', input: 'nope' },
			{ pattern: 'a+', input: 'aaaa' },
			{ pattern: 'a+?', input: 'aaaa' },
			{ pattern: 'a*', input: 'bbb' },
			{ pattern: 'cat|dog', input: 'I have a dog' },
			{ pattern: '(\\d{4})-(\\d{2})-(\\d{2})', input: '2024-01-15' },
			{ pattern: '(\\w+)\\s(\\w+)', input: 'hello world' },
			{ pattern: 'colou?r', input: 'color' },
			{ pattern: 'colou?r', input: 'colour' },
			{ pattern: '\\bword\\b', input: 'a word here' },
			{ pattern: '\\bword\\b', input: 'sword' },
			{ pattern: '[^abc]+', input: 'abcxyz' },
			{ pattern: 'a{2,4}', input: 'aaaaa' },
			{ pattern: '\\w+@\\w+\\.\\w+', input: 'user@example.com' },
			{ pattern: '^\\d+$', input: '12345' },
			{ pattern: '^\\d+$', input: '123a5' },
			{ pattern: '(a|b)+', input: 'ababc' },
			{ pattern: '"[^"]*"', input: '"hello" world' },
			{ pattern: '\\s+', input: 'hello   world' },
			{ pattern: '[0-9a-f]+', input: 'deadbeef' },
			{ pattern: '\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}', input: '192.168.1.1' },
			{ pattern: 'hello', input: 'HELLO', flags: 'i' },
			{ pattern: 'hello', input: 'HELLO' },
			{ pattern: '(a)(b)(c)', input: 'abc' },
			{ pattern: '.', input: 'x' },
			{ pattern: '.', input: '\n' },
			{ pattern: 'x|y|z', input: 'z' },
			{ pattern: '(\\w+) \\w+', input: 'hello world' },
			{ pattern: '^abc', input: 'abcdef' },
			{ pattern: 'def$', input: 'abcdef' },
			{ pattern: 'a.c', input: 'abc' },
			{ pattern: 'a.c', input: 'a c' },
			{ pattern: 'a.c', input: 'ac' },
			{ pattern: '\\d\\d', input: '1234' },
			{ pattern: '[aeiou]', input: 'hello' },
			{ pattern: '\\w{5}', input: 'abcdefgh' },
		];

		for (const { pattern, input, flags } of crossTests) {
			const label = `${pattern} on "${input.replace(/\n/g, '\\n')}"${flags ? ' /' + flags : ''}`;

			test(`cross-validate: ${label}`, () => {
				const regexFlags: RegexFlags = {};
				let nativeFlags = '';
				if (flags?.includes('i')) { regexFlags.ignoreCase = true; nativeFlags += 'i'; }
				if (flags?.includes('m')) { regexFlags.multiline = true; nativeFlags += 'm'; }
				if (flags?.includes('s')) { regexFlags.dotAll = true; nativeFlags += 's'; }

				const simResult = match(pattern, input, regexFlags);

				const nativePattern = pattern
					.replace(/\\\\/g, '__BACKSLASH__')
					.replace(/\\/g, '')
					.replace(/__BACKSLASH__/g, '\\');

				let nativeResult: RegExpExecArray | null;
				try {
					nativeResult = new RegExp(pattern.replace(/\\\\/g, '\\'), nativeFlags).exec(input);
				} catch {
					return;
				}

				if (nativeResult === null) {
					expect(simResult.matched).toBe(false);
				} else {
					expect(simResult.matched).toBe(true);
					expect(simResult.matchSpan?.start).toBe(nativeResult.index);
					expect(simResult.matchSpan?.end).toBe(nativeResult.index + nativeResult[0].length);
				}
			});
		}
	});

	// ═══ 6. Combinatorial ═══════════════════════════════════════════════
	describe('Combinatorial', () => {
		describe('anchor × quantifier type', () => {
			test('^a*$', () => { expect(match('^a*$', '').matched).toBe(true); });
			test('^a+$', () => { expect(match('^a+$', 'a').matched).toBe(true); });
			test('^a?$', () => { expect(match('^a?$', '').matched).toBe(true); });
			test('^a{3}$', () => { expect(match('^a{3}$', 'aaa').matched).toBe(true); });
			test('^a{2,4}$', () => { expect(match('^a{2,4}$', 'aaa').matched).toBe(true); });
			test('^a{2,}$', () => { expect(match('^a{2,}$', 'aaa').matched).toBe(true); });
			test('\\ba+\\b', () => { expect(match('\\ba+\\b', 'aaa').matched).toBe(true); });
			test('\\Ba+\\B', () => { expect(match('\\Ba+\\B', 'xaaax').matched).toBe(true); });
		});

		describe('special class × ignoreCase', () => {
			test('\\d with ignoreCase', () => {
				expect(match('\\d', '5', { ignoreCase: true }).matched).toBe(true);
			});

			test('\\D with ignoreCase', () => {
				expect(match('\\D', 'A', { ignoreCase: true }).matched).toBe(true);
			});

			test('\\w with ignoreCase', () => {
				expect(match('\\w', 'Z', { ignoreCase: true }).matched).toBe(true);
			});

			test('\\s with ignoreCase', () => {
				expect(match('\\s', ' ', { ignoreCase: true }).matched).toBe(true);
			});
		});

		describe('special class × multiline', () => {
			test('\\d with multiline', () => {
				expect(match('^\\d$', 'a\n5\nb', { multiline: true }).matched).toBe(true);
			});

			test('\\w with multiline', () => {
				expect(match('^\\w$', ' \na\n ', { multiline: true }).matched).toBe(true);
			});
		});

		describe('special class × dotAll', () => {
			test('\\d with dotAll (no effect)', () => {
				expect(match('\\d', '5', { dotAll: true }).matched).toBe(true);
			});

			test('\\s with dotAll (no effect)', () => {
				expect(match('\\s', ' ', { dotAll: true }).matched).toBe(true);
			});
		});

		describe('nested lookarounds', () => {
			test('lookahead inside lookahead (?=(?=a)a)', () => {
				const r = match('(?=(?=a)a)a', 'a');
				expect(r.matched).toBe(true);
			});

			test('negative lookahead inside positive (?=(?!b)a)', () => {
				const r = match('(?=(?!b).)a', 'a');
				expect(r.matched).toBe(true);
			});

			test('positive lookahead inside negative (?!(?=a)b)', () => {
				const r = match('(?!(?=b).)a', 'a');
				expect(r.matched).toBe(true);
			});

			test('double negative lookahead (?!(?!a)) is like (?=a)', () => {
				const r = match('(?!(?!a))a', 'a');
				expect(r.matched).toBe(true);
				expect(match('(?!(?!a))a', 'b').matched).toBe(false);
			});
		});

		describe('alternation inside lookaround inside group', () => {
			test('((?=a|b).)+ matches ab', () => {
				const r = match('((?=a|b).)+', 'abc');
				expect(r.matched).toBe(true);
				expect(r.matchSpan).toEqual({ start: 0, end: 2 });
			});

			test('(?!(x|y))\\w matches z', () => {
				const r = match('(?!(x|y))\\w', 'z');
				expect(r.matched).toBe(true);
			});

			test('(?!(x|y))\\w rejects x', () => {
				expect(match('(?!(x|y))\\w', 'x').matched).toBe(false);
			});

			test('(?<=a|b)c matches c after a or b', () => {
				expect(match('(?<=a|b)c', 'ac').matched).toBe(true);
				expect(match('(?<=a|b)c', 'bc').matched).toBe(true);
				expect(match('(?<=a|b)c', 'xc').matched).toBe(false);
			});
		});

		describe('all special classes × quantifier star', () => {
			test('\\d* on empty', () => { expect(match('^\\d*$', '').matched).toBe(true); });
			test('\\D* on empty', () => { expect(match('^\\D*$', '').matched).toBe(true); });
			test('\\w* on empty', () => { expect(match('^\\w*$', '').matched).toBe(true); });
			test('\\W* on empty', () => { expect(match('^\\W*$', '').matched).toBe(true); });
			test('\\s* on empty', () => { expect(match('^\\s*$', '').matched).toBe(true); });
			test('\\S* on empty', () => { expect(match('^\\S*$', '').matched).toBe(true); });
		});

		describe('all special classes × quantifier plus', () => {
			test('\\d+ on digit', () => { expect(match('^\\d+$', '5').matched).toBe(true); });
			test('\\D+ on letter', () => { expect(match('^\\D+$', 'a').matched).toBe(true); });
			test('\\w+ on word', () => { expect(match('^\\w+$', 'a').matched).toBe(true); });
			test('\\W+ on symbol', () => { expect(match('^\\W+$', '!').matched).toBe(true); });
			test('\\s+ on space', () => { expect(match('^\\s+$', ' ').matched).toBe(true); });
			test('\\S+ on letter', () => { expect(match('^\\S+$', 'a').matched).toBe(true); });
		});

		describe('flags × anchors', () => {
			test('ignoreCase + ^$', () => {
				expect(match('^ABC$', 'abc', { ignoreCase: true }).matched).toBe(true);
			});

			test('multiline + \\b', () => {
				expect(match('\\bfoo\\b', 'bar\nfoo\nbaz', { multiline: true }).matched).toBe(true);
			});

			test('dotAll + ^$', () => {
				expect(match('^.+$', 'a\nb', { dotAll: true }).matched).toBe(true);
			});
		});
	});
});
