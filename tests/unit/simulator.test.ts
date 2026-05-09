import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { simulate } from '../../src/lib/engine/simulator';

describe('Simulator', () => {
	test('matches simple literal', () => {
		const ast = parse('abc', 'js');
		const result = simulate(ast.nodes, 'xabcy', {});
		expect(result.matched).toBe(true);
		expect(result.matchSpan).toEqual({ start: 1, end: 4 });
	});

	test('captures groups', () => {
		const ast = parse('(\\d{4})-(\\d{2})-(\\d{2})', 'js');
		const result = simulate(ast.nodes, '2024-01-15', {});
		expect(result.groups.get(1)?.value).toBe('2024');
		expect(result.groups.get(2)?.value).toBe('01');
		expect(result.groups.get(3)?.value).toBe('15');
	});

	test('handles alternation', () => {
		const ast = parse('cat|dog', 'js');
		const result = simulate(ast.nodes, 'I have a dog', {});
		expect(result.matched).toBe(true);
		expect(result.matchSpan).toEqual({ start: 9, end: 12 });
	});

	test('handles greedy vs lazy quantifier', () => {
		const astGreedy = parse('".*"', 'js');
		const astLazy = parse('".*?"', 'js');
		const input = '"hello" "world"';

		const greedyResult = simulate(astGreedy.nodes, input, {});
		expect(greedyResult.matched).toBe(true);
		expect(greedyResult.matchSpan).toEqual({ start: 0, end: 15 });

		const lazyResult = simulate(astLazy.nodes, input, {});
		expect(lazyResult.matched).toBe(true);
		expect(lazyResult.matchSpan).toEqual({ start: 0, end: 7 });
	});

	test('handles backtracking', () => {
		const ast = parse('a+ab', 'js');
		const result = simulate(ast.nodes, 'aaab', {});
		expect(result.matched).toBe(true);
		expect(result.steps.some((s) => s.action === 'backtrack')).toBe(true);
	});

	test('respects step limit', () => {
		const ast = parse('(a+)+b', 'js');
		const result = simulate(ast.nodes, 'aaaaaaaaaaaaaaaaac', {}, 1000);
		expect(result.truncated).toBe(true);
	});

	test('handles lookahead', () => {
		const ast = parse('\\d+(?= dollars)', 'js');
		const result = simulate(ast.nodes, 'I have 100 dollars', {});
		expect(result.matched).toBe(true);
		expect(result.matchSpan).toEqual({ start: 7, end: 10 });
	});

	test('handles word boundary', () => {
		const ast = parse('\\bcat\\b', 'js');
		const result1 = simulate(ast.nodes, 'the cat sat', {});
		expect(result1.matched).toBe(true);
		const result2 = simulate(ast.nodes, 'concatenate', {});
		expect(result2.matched).toBe(false);
	});

	test('records debug steps with descriptions', () => {
		const ast = parse('ab', 'js');
		const result = simulate(ast.nodes, 'ab', {});
		expect(result.steps.length).toBeGreaterThan(0);
		expect(result.steps[0].description).toBeTruthy();
		expect(result.steps[0].astNodeId).toBeTruthy();
	});

	test('matches at start of string', () => {
		const ast = parse('abc', 'js');
		const result = simulate(ast.nodes, 'abcdef', {});
		expect(result.matched).toBe(true);
		expect(result.matchSpan).toEqual({ start: 0, end: 3 });
	});

	test('no match returns false', () => {
		const ast = parse('xyz', 'js');
		const result = simulate(ast.nodes, 'abc', {});
		expect(result.matched).toBe(false);
	});

	test('handles character classes', () => {
		const ast = parse('[a-z]+', 'js');
		const result = simulate(ast.nodes, '123abc456', {});
		expect(result.matched).toBe(true);
		expect(result.matchSpan).toEqual({ start: 3, end: 6 });
	});

	test('handles anchored patterns', () => {
		const ast = parse('^abc$', 'js');
		const result = simulate(ast.nodes, 'abc', {});
		expect(result.matched).toBe(true);
		const result2 = simulate(ast.nodes, 'xabc', {});
		expect(result2.matched).toBe(false);
	});

	// --- Additional simulator tests ---

	test('non-capturing group does not create capture', () => {
		const ast = parse('(?:abc)', 'js');
		const result = simulate(ast.nodes, 'abc', {});
		expect(result.matched).toBe(true);
		expect(result.groups.size).toBe(0);
	});

	test('named group captures with name key', () => {
		const ast = parse('(?<word>\\w+)', 'js');
		const result = simulate(ast.nodes, 'hello', {});
		expect(result.matched).toBe(true);
		expect(result.groups.get('word')?.value).toBe('hello');
	});

	test('named group also captures with number key', () => {
		const ast = parse('(?<word>\\w+)', 'js');
		const result = simulate(ast.nodes, 'hello', {});
		expect(result.groups.get(1)?.value).toBe('hello');
	});

	test('case-insensitive matching', () => {
		const ast = parse('hello', 'js');
		const result = simulate(ast.nodes, 'HELLO', { ignoreCase: true });
		expect(result.matched).toBe(true);
	});

	test('case-sensitive by default', () => {
		const ast = parse('hello', 'js');
		const result = simulate(ast.nodes, 'HELLO', {});
		expect(result.matched).toBe(false);
	});

	test('dot matches any character except newline', () => {
		const ast = parse('.', 'js');
		const result1 = simulate(ast.nodes, 'x', {});
		expect(result1.matched).toBe(true);
		const result2 = simulate(ast.nodes, '\n', {});
		expect(result2.matched).toBe(false);
	});

	test('dot matches newline with dotAll flag', () => {
		const ast = parse('.', 'js');
		const result = simulate(ast.nodes, '\n', { dotAll: true });
		expect(result.matched).toBe(true);
	});

	test('\\d matches digits', () => {
		const ast = parse('\\d', 'js');
		expect(simulate(ast.nodes, '5', {}).matched).toBe(true);
		expect(simulate(ast.nodes, 'a', {}).matched).toBe(false);
	});

	test('\\D matches non-digits', () => {
		const ast = parse('\\D', 'js');
		expect(simulate(ast.nodes, 'a', {}).matched).toBe(true);
		expect(simulate(ast.nodes, '5', {}).matched).toBe(false);
	});

	test('\\w matches word characters', () => {
		const ast = parse('\\w', 'js');
		expect(simulate(ast.nodes, 'a', {}).matched).toBe(true);
		expect(simulate(ast.nodes, '5', {}).matched).toBe(true);
		expect(simulate(ast.nodes, '_', {}).matched).toBe(true);
		expect(simulate(ast.nodes, ' ', {}).matched).toBe(false);
	});

	test('\\s matches whitespace', () => {
		const ast = parse('\\s', 'js');
		expect(simulate(ast.nodes, ' ', {}).matched).toBe(true);
		expect(simulate(ast.nodes, '\t', {}).matched).toBe(true);
		expect(simulate(ast.nodes, 'a', {}).matched).toBe(false);
	});

	test('negated character class matches correctly', () => {
		const ast = parse('[^abc]', 'js');
		expect(simulate(ast.nodes, 'd', {}).matched).toBe(true);
		expect(simulate(ast.nodes, 'a', {}).matched).toBe(false);
	});

	test('character class range matches endpoints', () => {
		const ast = parse('[a-z]', 'js');
		expect(simulate(ast.nodes, 'a', {}).matched).toBe(true);
		expect(simulate(ast.nodes, 'z', {}).matched).toBe(true);
		expect(simulate(ast.nodes, 'A', {}).matched).toBe(false);
	});

	test('multiline ^ matches after newline', () => {
		const ast = parse('^abc', 'js');
		const result = simulate(ast.nodes, 'xyz\nabc', { multiline: true });
		expect(result.matched).toBe(true);
	});

	test('multiline $ matches before newline', () => {
		const ast = parse('abc$', 'js');
		const result = simulate(ast.nodes, 'abc\nxyz', { multiline: true });
		expect(result.matched).toBe(true);
	});

	test('\\b at start of string', () => {
		const ast = parse('\\bword', 'js');
		const result = simulate(ast.nodes, 'word here', {});
		expect(result.matched).toBe(true);
		expect(result.matchSpan).toEqual({ start: 0, end: 4 });
	});

	test('\\b at end of string', () => {
		const ast = parse('word\\b', 'js');
		const result = simulate(ast.nodes, 'a word', {});
		expect(result.matched).toBe(true);
	});

	test('\\B non-word boundary', () => {
		const ast = parse('\\Bcat', 'js');
		const result = simulate(ast.nodes, 'concatenate', {});
		expect(result.matched).toBe(true);
		const result2 = simulate(ast.nodes, 'cat sat', {});
		expect(result2.matched).toBe(false);
	});

	test('exact quantifier {3} matches exactly 3', () => {
		const ast = parse('a{3}', 'js');
		const result = simulate(ast.nodes, 'aaa', {});
		expect(result.matched).toBe(true);
		expect(result.matchSpan).toEqual({ start: 0, end: 3 });
	});

	test('exact quantifier {3} does not match 2', () => {
		const ast = parse('^a{3}$', 'js');
		const result = simulate(ast.nodes, 'aa', {});
		expect(result.matched).toBe(false);
	});

	test('range quantifier {2,4}', () => {
		const ast = parse('^a{2,4}$', 'js');
		expect(simulate(ast.nodes, 'a', {}).matched).toBe(false);
		expect(simulate(ast.nodes, 'aa', {}).matched).toBe(true);
		expect(simulate(ast.nodes, 'aaa', {}).matched).toBe(true);
		expect(simulate(ast.nodes, 'aaaa', {}).matched).toBe(true);
		expect(simulate(ast.nodes, 'aaaaa', {}).matched).toBe(false);
	});

	test('optional quantifier ? works', () => {
		const ast = parse('^colou?r$', 'js');
		expect(simulate(ast.nodes, 'color', {}).matched).toBe(true);
		expect(simulate(ast.nodes, 'colour', {}).matched).toBe(true);
	});

	test('negative lookahead', () => {
		const ast = parse('foo(?!bar)', 'js');
		expect(simulate(ast.nodes, 'foobaz', {}).matched).toBe(true);
		expect(simulate(ast.nodes, 'foobar', {}).matched).toBe(false);
	});

	test('positive lookbehind', () => {
		const ast = parse('(?<=\\$)\\d+', 'js');
		const result = simulate(ast.nodes, 'price $100', {});
		expect(result.matched).toBe(true);
		expect(result.matchSpan).toEqual({ start: 7, end: 10 });
	});

	test('negative lookbehind', () => {
		const ast = parse('(?<!\\d)px', 'js');
		expect(simulate(ast.nodes, 'the px value', {}).matched).toBe(true);
		expect(simulate(ast.nodes, '10px', {}).matched).toBe(false);
	});

	test('backreference matches captured text', () => {
		const ast = parse('(\\w+)\\s+\\1', 'js');
		const result = simulate(ast.nodes, 'hello hello', {});
		expect(result.matched).toBe(true);
	});

	test('backreference fails on different text', () => {
		const ast = parse('(\\w+)\\s+\\1', 'js');
		const result = simulate(ast.nodes, 'hello world', {});
		expect(result.matched).toBe(false);
	});

	test('alternation picks first matching alternative', () => {
		const ast = parse('a|ab', 'js');
		const result = simulate(ast.nodes, 'ab', {});
		expect(result.matched).toBe(true);
		expect(result.matchSpan).toEqual({ start: 0, end: 1 });
	});

	test('empty input matches only anchors and empty patterns', () => {
		const ast1 = parse('^$', 'js');
		expect(simulate(ast1.nodes, '', {}).matched).toBe(true);
		const ast2 = parse('a', 'js');
		expect(simulate(ast2.nodes, '', {}).matched).toBe(false);
	});

	test('greedy quantifier with backtracking finds longer match', () => {
		const ast = parse('a+', 'js');
		const result = simulate(ast.nodes, 'aaa', {});
		expect(result.matchSpan).toEqual({ start: 0, end: 3 });
	});

	test('lazy quantifier finds shortest match', () => {
		const ast = parse('a+?', 'js');
		const result = simulate(ast.nodes, 'aaa', {});
		expect(result.matchSpan).toEqual({ start: 0, end: 1 });
	});

	test('step descriptions are human readable', () => {
		const ast = parse('\\d+', 'js');
		const result = simulate(ast.nodes, '123', {});
		for (const step of result.steps) {
			expect(step.description.length).toBeGreaterThan(0);
			expect(typeof step.description).toBe('string');
		}
	});

	test('step astNodeIds reference valid nodes', () => {
		const ast = parse('(a|b)+', 'js');
		const result = simulate(ast.nodes, 'ab', {});
		const nodeIds = new Set<string>();
		function collectIds(nodes: { id: string; child?: unknown; children?: unknown[]; alternatives?: unknown[][] }[]) {
			for (const n of nodes) {
				nodeIds.add(n.id);
				if ('child' in n && n.child) collectIds([n.child as { id: string }]);
				if ('children' in n && n.children) collectIds(n.children as { id: string }[]);
				if ('alternatives' in n && n.alternatives) {
					for (const alt of n.alternatives) collectIds(alt as { id: string }[]);
				}
			}
		}
		collectIds(ast.nodes as unknown as { id: string }[]);
		for (const step of result.steps) {
			expect(nodeIds.has(step.astNodeId)).toBe(true);
		}
	});

	test('capture state snapshots progress during matching', () => {
		const ast = parse('(a)(b)', 'js');
		const result = simulate(ast.nodes, 'ab', {});
		expect(result.matched).toBe(true);
		expect(result.groups.get(1)?.value).toBe('a');
		expect(result.groups.get(2)?.value).toBe('b');
	});

	test('multiple capture groups with complex pattern', () => {
		const ast = parse('(\\w+)@(\\w+)\\.(\\w+)', 'js');
		const result = simulate(ast.nodes, 'user@example.com', {});
		expect(result.matched).toBe(true);
		expect(result.groups.get(1)?.value).toBe('user');
		expect(result.groups.get(2)?.value).toBe('example');
		expect(result.groups.get(3)?.value).toBe('com');
	});

	test('special class inside character class', () => {
		const ast = parse('[\\d.]', 'js');
		expect(simulate(ast.nodes, '5', {}).matched).toBe(true);
		expect(simulate(ast.nodes, '.', {}).matched).toBe(true);
		expect(simulate(ast.nodes, 'a', {}).matched).toBe(false);
	});

	test('nested groups with alternation', () => {
		const ast = parse('((a|b)(c|d))', 'js');
		const result = simulate(ast.nodes, 'ad', {});
		expect(result.matched).toBe(true);
		expect(result.groups.get(1)?.value).toBe('ad');
		expect(result.groups.get(2)?.value).toBe('a');
		expect(result.groups.get(3)?.value).toBe('d');
	});
});
