import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';

describe('Parser', () => {
	test('parses simple string', () => {
		const ast = parse('abc', 'js');
		expect(ast.nodes).toHaveLength(3);
		expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: 'a' });
		expect(ast.nodes[1]).toMatchObject({ type: 'literal', char: 'b' });
		expect(ast.nodes[2]).toMatchObject({ type: 'literal', char: 'c' });
	});

	test('parses character class with range', () => {
		const ast = parse('[a-z0-9]', 'js');
		expect(ast.nodes[0]).toMatchObject({
			type: 'charClass',
			negated: false,
			members: [
				{ type: 'range', from: 'a', to: 'z' },
				{ type: 'range', from: '0', to: '9' }
			]
		});
	});

	test('parses negated character class', () => {
		const ast = parse('[^abc]', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'charClass', negated: true });
	});

	test('parses capturing group', () => {
		const ast = parse('(abc)', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'capturing', number: 1 });
	});

	test('parses named group (JS flavor)', () => {
		const ast = parse('(?<year>\\d{4})', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'year' });
	});

	test('parses named group (Python flavor)', () => {
		const ast = parse('(?P<year>\\d{4})', 'python');
		expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'year' });
	});

	test('parses greedy quantifier', () => {
		const ast = parse('a{2,5}', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 2, max: 5, greedy: true });
	});

	test('parses lazy quantifier', () => {
		const ast = parse('a+?', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null, greedy: false });
	});

	test('parses alternation', () => {
		const ast = parse('cat|dog', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'alternation' });
		const altNode = ast.nodes[0] as { type: 'alternation'; alternatives: unknown[][] };
		expect(altNode.alternatives).toHaveLength(2);
	});

	test('parses positive lookahead', () => {
		const ast = parse('(?=abc)', 'js');
		expect(ast.nodes[0]).toMatchObject({
			type: 'lookaround',
			direction: 'ahead',
			positive: true
		});
	});

	test('parses anchors', () => {
		const ast = parse('^abc$', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'anchor', kind: 'start' });
		expect(ast.nodes[ast.nodes.length - 1]).toMatchObject({ type: 'anchor', kind: 'end' });
	});

	test('reports error for unmatched parenthesis', () => {
		const ast = parse('(abc', 'js');
		expect(ast.errors).toHaveLength(1);
		expect(ast.errors[0].message).toContain('nmatched');
	});

	test('parses email-like pattern', () => {
		const ast = parse('[\\w.+-]+@[\\w-]+\\.[a-zA-Z]{2,}', 'js');
		expect(ast.errors).toHaveLength(0);
	});

	test('parses dot', () => {
		const ast = parse('.', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'dot' });
	});

	test('parses special classes', () => {
		const ast = parse('\\d\\w\\s', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'specialClass', name: 'd' });
		expect(ast.nodes[1]).toMatchObject({ type: 'specialClass', name: 'w' });
		expect(ast.nodes[2]).toMatchObject({ type: 'specialClass', name: 's' });
	});

	test('parses word boundary', () => {
		const ast = parse('\\b', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'anchor', kind: 'wordBoundary' });
	});

	test('parses non-capturing group', () => {
		const ast = parse('(?:abc)', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'nonCapturing' });
	});

	test('parses star quantifier', () => {
		const ast = parse('a*', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: null, greedy: true });
	});

	test('parses plus quantifier', () => {
		const ast = parse('a+', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null, greedy: true });
	});

	test('parses optional quantifier', () => {
		const ast = parse('a?', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: 1, greedy: true });
	});

	test('parses exact quantifier', () => {
		const ast = parse('a{3}', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 3, max: 3 });
	});

	test('parses backreference', () => {
		const ast = parse('(a)\\1', 'js');
		expect(ast.nodes[1]).toMatchObject({ type: 'backreference', ref: 1 });
	});

	test('parses negative lookahead', () => {
		const ast = parse('(?!abc)', 'js');
		expect(ast.nodes[0]).toMatchObject({
			type: 'lookaround',
			direction: 'ahead',
			positive: false
		});
	});

	test('parses lookbehind', () => {
		const ast = parse('(?<=abc)', 'js');
		expect(ast.nodes[0]).toMatchObject({
			type: 'lookaround',
			direction: 'behind',
			positive: true
		});
	});

	// --- Additional parser tests ---

	test('parses negative lookbehind', () => {
		const ast = parse('(?<!abc)', 'js');
		expect(ast.nodes[0]).toMatchObject({
			type: 'lookaround',
			direction: 'behind',
			positive: false
		});
	});

	test('parses negated special classes', () => {
		const ast = parse('\\D\\W\\S', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'specialClass', name: 'D' });
		expect(ast.nodes[1]).toMatchObject({ type: 'specialClass', name: 'W' });
		expect(ast.nodes[2]).toMatchObject({ type: 'specialClass', name: 'S' });
	});

	test('parses non-word boundary', () => {
		const ast = parse('\\B', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'anchor', kind: 'nonWordBoundary' });
	});

	test('parses unicode property', () => {
		const ast = parse('\\p{Letter}', 'js');
		expect(ast.nodes[0]).toMatchObject({
			type: 'unicodeProperty',
			property: 'Letter',
			negated: false
		});
	});

	test('parses negated unicode property', () => {
		const ast = parse('\\P{Digit}', 'js');
		expect(ast.nodes[0]).toMatchObject({
			type: 'unicodeProperty',
			property: 'Digit',
			negated: true
		});
	});

	test('parses named backreference with \\k<name>', () => {
		const ast = parse('(?<word>\\w+)\\k<word>', 'js');
		expect(ast.nodes[1]).toMatchObject({ type: 'backreference', ref: 'word' });
	});

	test('parses Python backreference (?P=name)', () => {
		const ast = parse('(?P<word>\\w+)(?P=word)', 'python');
		expect(ast.nodes[1]).toMatchObject({ type: 'backreference', ref: 'word' });
	});

	test('parses escaped literal characters', () => {
		const ast = parse('\\(\\)\\[\\]\\{\\}', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: '(', escaped: true });
		expect(ast.nodes[1]).toMatchObject({ type: 'literal', char: ')', escaped: true });
		expect(ast.nodes[2]).toMatchObject({ type: 'literal', char: '[', escaped: true });
	});

	test('parses unbounded range quantifier {n,}', () => {
		const ast = parse('a{3,}', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 3, max: null, greedy: true });
	});

	test('parses lazy star quantifier *?', () => {
		const ast = parse('a*?', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: null, greedy: false });
	});

	test('parses lazy optional quantifier ??', () => {
		const ast = parse('a??', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: 1, greedy: false });
	});

	test('parses lazy range quantifier {2,5}?', () => {
		const ast = parse('a{2,5}?', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 2, max: 5, greedy: false });
	});

	test('parses empty regex', () => {
		const ast = parse('', 'js');
		expect(ast.nodes).toHaveLength(0);
		expect(ast.errors).toHaveLength(0);
	});

	test('parses alternation with three alternatives', () => {
		const ast = parse('cat|dog|bird', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'alternation' });
		const altNode = ast.nodes[0] as { type: 'alternation'; alternatives: unknown[][] };
		expect(altNode.alternatives).toHaveLength(3);
	});

	test('parses nested groups', () => {
		const ast = parse('((a)(b))', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'capturing', number: 1 });
		const outer = ast.nodes[0] as { children: { type: string; number?: number }[] };
		expect(outer.children[0]).toMatchObject({ type: 'group', kind: 'capturing', number: 2 });
		expect(outer.children[1]).toMatchObject({ type: 'group', kind: 'capturing', number: 3 });
	});

	test('parses multiple groups with correct numbering', () => {
		const ast = parse('(a)(b)(c)', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'group', number: 1 });
		expect(ast.nodes[1]).toMatchObject({ type: 'group', number: 2 });
		expect(ast.nodes[2]).toMatchObject({ type: 'group', number: 3 });
	});

	test('non-capturing groups do not get numbers', () => {
		const ast = parse('(a)(?:b)(c)', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'capturing', number: 1 });
		expect(ast.nodes[1]).toMatchObject({ type: 'group', kind: 'nonCapturing' });
		expect((ast.nodes[1] as { number?: number }).number).toBeUndefined();
		expect(ast.nodes[2]).toMatchObject({ type: 'group', kind: 'capturing', number: 2 });
	});

	test('handles unmatched closing paren gracefully', () => {
		const ast = parse('abc)', 'js');
		// Parser stops concatenation at the ')' — the literal portion still parses
		expect(ast.nodes.length).toBeGreaterThanOrEqual(3);
	});

	test('parses character class with special class inside', () => {
		const ast = parse('[\\d\\w]', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'charClass' });
		const cc = ast.nodes[0] as { members: { type: string; name?: string }[] };
		expect(cc.members[0]).toMatchObject({ type: 'class', name: '\\d' });
		expect(cc.members[1]).toMatchObject({ type: 'class', name: '\\w' });
	});

	test('parses character class with single literal', () => {
		const ast = parse('[x]', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'charClass', negated: false });
		const cc = ast.nodes[0] as { members: { type: string; char?: string }[] };
		expect(cc.members[0]).toMatchObject({ type: 'literal', char: 'x' });
	});

	test('parses alternation inside group', () => {
		const ast = parse('(a|b)', 'js');
		const group = ast.nodes[0] as { type: string; children: { type: string }[] };
		expect(group.type).toBe('group');
		expect(group.children[0]).toMatchObject({ type: 'alternation' });
	});

	test('parses quantifier on group', () => {
		const ast = parse('(abc)+', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null });
		const q = ast.nodes[0] as { child: { type: string } };
		expect(q.child.type).toBe('group');
	});

	test('parses quantifier on character class', () => {
		const ast = parse('[a-z]{2,4}', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 2, max: 4 });
		const q = ast.nodes[0] as { child: { type: string } };
		expect(q.child.type).toBe('charClass');
	});

	test('parses quantifier on dot', () => {
		const ast = parse('.+', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null });
		const q = ast.nodes[0] as { child: { type: string } };
		expect(q.child.type).toBe('dot');
	});

	test('parses complex IP address pattern without errors', () => {
		const ast = parse(
			'(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)',
			'js'
		);
		expect(ast.errors).toHaveLength(0);
	});

	test('parses password validation pattern with lookaheads', () => {
		const ast = parse('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$', 'js');
		expect(ast.errors).toHaveLength(0);
		expect(ast.nodes[0]).toMatchObject({ type: 'anchor', kind: 'start' });
		expect(ast.nodes[1]).toMatchObject({ type: 'lookaround', positive: true });
		expect(ast.nodes[2]).toMatchObject({ type: 'lookaround', positive: true });
		expect(ast.nodes[3]).toMatchObject({ type: 'lookaround', positive: true });
	});

	test('parses PCRE named group with angle brackets', () => {
		const ast = parse('(?<name>\\w+)', 'pcre');
		expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'name' });
	});

	test('raw property contains original regex text', () => {
		const ast = parse('[a-z]+', 'js');
		expect(ast.nodes[0].raw).toBe('[a-z]+');
	});

	test('start/end properties span the correct portion', () => {
		const ast = parse('abc', 'js');
		expect(ast.nodes[0]).toMatchObject({ start: 0, end: 1 });
		expect(ast.nodes[1]).toMatchObject({ start: 1, end: 2 });
		expect(ast.nodes[2]).toMatchObject({ start: 2, end: 3 });
	});

	test('node ids are unique', () => {
		const ast = parse('(a+|[b-z]){2,5}', 'js');
		const ids = new Set<string>();
		function collectIds(nodes: { id?: string; child?: unknown; children?: unknown[]; alternatives?: unknown[][] }[]) {
			for (const n of nodes) {
				if (n.id) ids.add(n.id);
				if ('child' in n && n.child) collectIds([n.child as { id?: string }]);
				if ('children' in n && n.children) collectIds(n.children as { id?: string }[]);
				if ('alternatives' in n && n.alternatives) {
					for (const alt of n.alternatives) collectIds(alt as { id?: string }[]);
				}
			}
		}
		collectIds(ast.nodes as unknown as { id?: string }[]);
		expect(ids.size).toBeGreaterThan(3);
	});

	test('brace without valid quantifier is parsed as literal', () => {
		const ast = parse('{abc}', 'js');
		expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: '{' });
	});

	test('handles backslash at end of pattern', () => {
		const ast = parse('abc\\', 'js');
		// Should not throw, may produce error or literal
		expect(ast.nodes.length).toBeGreaterThan(0);
	});

	test('handles unclosed character class', () => {
		const ast = parse('[a-z', 'js');
		expect(ast.errors.length).toBeGreaterThan(0);
	});
});
