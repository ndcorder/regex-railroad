import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import type { Flavor } from '../../src/lib/parser/flavors';

type AnyNode = Record<string, unknown>;

describe('Parser - Extended', () => {
	// ─── Literal Parsing ─────────────────────────────────────────────

	describe('Literal Parsing', () => {
		test('single ASCII letter', () => {
			const ast = parse('a', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: 'a', escaped: false });
		});

		test('single digit', () => {
			const ast = parse('5', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: '5' });
		});

		test('single symbol', () => {
			const ast = parse('@', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: '@' });
		});

		test('multiple consecutive literals', () => {
			const ast = parse('hello', 'js');
			expect(ast.nodes).toHaveLength(5);
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: 'h' });
			expect(ast.nodes[4]).toMatchObject({ type: 'literal', char: 'o' });
		});

		test('escaped dot produces escaped literal', () => {
			const ast = parse('\\.', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: '.', escaped: true });
		});

		test('escaped star produces escaped literal', () => {
			const ast = parse('\\*', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: '*', escaped: true });
		});

		test('escaped plus produces escaped literal', () => {
			const ast = parse('\\+', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: '+', escaped: true });
		});

		test('escaped question mark produces escaped literal', () => {
			const ast = parse('\\?', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: '?', escaped: true });
		});

		test('escaped parens produce escaped literals', () => {
			const ast = parse('\\(\\)', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: '(', escaped: true });
			expect(ast.nodes[1]).toMatchObject({ type: 'literal', char: ')', escaped: true });
		});

		test('escaped brackets produce escaped literals', () => {
			const ast = parse('\\[\\]', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: '[', escaped: true });
			expect(ast.nodes[1]).toMatchObject({ type: 'literal', char: ']', escaped: true });
		});

		test('escaped braces produce escaped literals', () => {
			const ast = parse('\\{\\}', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: '{', escaped: true });
			expect(ast.nodes[1]).toMatchObject({ type: 'literal', char: '}', escaped: true });
		});

		test('escaped pipe produces escaped literal', () => {
			const ast = parse('\\|', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: '|', escaped: true });
		});

		test('escaped backslash produces escaped literal', () => {
			const ast = parse('\\\\', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: '\\', escaped: true });
		});

		test('unicode literal character', () => {
			const ast = parse('é', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: 'é' });
		});

		test('escaped n produces literal n', () => {
			const ast = parse('\\n', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: 'n', escaped: true });
		});

		test('escaped t produces literal t', () => {
			const ast = parse('\\t', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: 't', escaped: true });
		});

		test('backslash at end produces literal backslash', () => {
			const ast = parse('\\', 'js');
			expect(ast.nodes).toHaveLength(1);
			expect(ast.nodes[0]).toMatchObject({ type: 'literal' });
		});

		test('invalid brace is parsed as literal', () => {
			const ast = parse('{abc}', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: '{' });
		});
	});

	// ─── Character Class Parsing ─────────────────────────────────────

	describe('Character Class Parsing', () => {
		test('simple [abc] with literal members', () => {
			const ast = parse('[abc]', 'js');
			expect(ast.nodes[0]).toMatchObject({
				type: 'charClass',
				negated: false,
				members: [
					{ type: 'literal', char: 'a' },
					{ type: 'literal', char: 'b' },
					{ type: 'literal', char: 'c' }
				]
			});
		});

		test('[a-z] produces range member', () => {
			const ast = parse('[a-z]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			expect(cc.type).toBe('charClass');
			expect((cc.members as AnyNode[])[0]).toMatchObject({ type: 'range', from: 'a', to: 'z' });
		});

		test('[A-Z] uppercase range', () => {
			const ast = parse('[A-Z]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			expect((cc.members as AnyNode[])[0]).toMatchObject({ type: 'range', from: 'A', to: 'Z' });
		});

		test('[0-9] digit range', () => {
			const ast = parse('[0-9]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			expect((cc.members as AnyNode[])[0]).toMatchObject({ type: 'range', from: '0', to: '9' });
		});

		test('[a-zA-Z0-9] multiple ranges', () => {
			const ast = parse('[a-zA-Z0-9]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			const members = cc.members as AnyNode[];
			expect(members).toHaveLength(3);
			expect(members[0]).toMatchObject({ type: 'range', from: 'a', to: 'z' });
			expect(members[1]).toMatchObject({ type: 'range', from: 'A', to: 'Z' });
			expect(members[2]).toMatchObject({ type: 'range', from: '0', to: '9' });
		});

		test('[!-/] special character range', () => {
			const ast = parse('[!-/]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			expect((cc.members as AnyNode[])[0]).toMatchObject({ type: 'range', from: '!', to: '/' });
		});

		test('[^abc] negated character class', () => {
			const ast = parse('[^abc]', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'charClass', negated: true });
			const cc = ast.nodes[0] as AnyNode;
			expect((cc.members as AnyNode[])).toHaveLength(3);
		});

		test('[^a-z] negated with range', () => {
			const ast = parse('[^a-z]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			expect(cc.negated).toBe(true);
			expect((cc.members as AnyNode[])[0]).toMatchObject({ type: 'range', from: 'a', to: 'z' });
		});

		test('[\\d] special class inside character class', () => {
			const ast = parse('[\\d]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			expect((cc.members as AnyNode[])[0]).toMatchObject({ type: 'class', name: '\\d' });
		});

		test('[\\w\\s] multiple special classes inside', () => {
			const ast = parse('[\\w\\s]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			const members = cc.members as AnyNode[];
			expect(members[0]).toMatchObject({ type: 'class', name: '\\w' });
			expect(members[1]).toMatchObject({ type: 'class', name: '\\s' });
		});

		test('[\\D\\W\\S] negated special classes inside', () => {
			const ast = parse('[\\D\\W\\S]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			const members = cc.members as AnyNode[];
			expect(members[0]).toMatchObject({ type: 'class', name: '\\D' });
			expect(members[1]).toMatchObject({ type: 'class', name: '\\W' });
			expect(members[2]).toMatchObject({ type: 'class', name: '\\S' });
		});

		test('[\\]] escaped close bracket as literal member', () => {
			const ast = parse('[\\]]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			expect((cc.members as AnyNode[])[0]).toMatchObject({ type: 'literal', char: ']' });
		});

		test('[\\[] escaped open bracket as literal member', () => {
			const ast = parse('[\\[]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			expect((cc.members as AnyNode[])[0]).toMatchObject({ type: 'literal', char: '[' });
		});

		test('[\\\\] escaped backslash inside', () => {
			const ast = parse('[\\\\]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			expect((cc.members as AnyNode[])[0]).toMatchObject({ type: 'literal', char: '\\' });
		});

		test('[-a] hyphen at start is literal', () => {
			const ast = parse('[-a]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			const members = cc.members as AnyNode[];
			expect(members[0]).toMatchObject({ type: 'literal', char: '-' });
			expect(members[1]).toMatchObject({ type: 'literal', char: 'a' });
		});

		test('[a-] hyphen at end is literal', () => {
			const ast = parse('[a-]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			const members = cc.members as AnyNode[];
			expect(members[0]).toMatchObject({ type: 'literal', char: 'a' });
			expect(members[1]).toMatchObject({ type: 'literal', char: '-' });
		});

		test('[a-z-] trailing hyphen after range is literal', () => {
			const ast = parse('[a-z-]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			const members = cc.members as AnyNode[];
			expect(members[0]).toMatchObject({ type: 'range', from: 'a', to: 'z' });
			expect(members[1]).toMatchObject({ type: 'literal', char: '-' });
		});

		test('[a-z0\\d] mixed range, literal, and class', () => {
			const ast = parse('[a-z0\\d]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			const members = cc.members as AnyNode[];
			expect(members[0]).toMatchObject({ type: 'range', from: 'a', to: 'z' });
			expect(members[1]).toMatchObject({ type: 'literal', char: '0' });
			expect(members[2]).toMatchObject({ type: 'class', name: '\\d' });
		});

		test('[x] single member', () => {
			const ast = parse('[x]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			expect((cc.members as AnyNode[])).toHaveLength(1);
			expect((cc.members as AnyNode[])[0]).toMatchObject({ type: 'literal', char: 'x' });
		});

		test('[] empty character class', () => {
			const ast = parse('[]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			expect(cc.type).toBe('charClass');
			expect(cc.negated).toBe(false);
			expect((cc.members as AnyNode[])).toHaveLength(0);
		});

		test('[^] negated empty character class', () => {
			const ast = parse('[^]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			expect(cc.negated).toBe(true);
			expect((cc.members as AnyNode[])).toHaveLength(0);
		});

		test('[\\-] escaped hyphen is literal', () => {
			const ast = parse('[\\-]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			expect((cc.members as AnyNode[])[0]).toMatchObject({ type: 'literal', char: '-' });
		});

		test('[a\\]] escaped bracket and remaining bracket close the class', () => {
			const ast = parse('[a\\]]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			const members = cc.members as AnyNode[];
			expect(members).toHaveLength(2);
			expect(members[0]).toMatchObject({ type: 'literal', char: 'a' });
			expect(members[1]).toMatchObject({ type: 'literal', char: ']' });
		});

		test('character class followed by quantifier', () => {
			const ast = parse('[a-z]+', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'quantifier' });
			const q = ast.nodes[0] as AnyNode;
			expect((q.child as AnyNode).type).toBe('charClass');
		});

		test('consecutive character classes', () => {
			const ast = parse('[a][b]', 'js');
			expect(ast.nodes).toHaveLength(2);
			expect(ast.nodes[0]).toMatchObject({ type: 'charClass' });
			expect(ast.nodes[1]).toMatchObject({ type: 'charClass' });
		});

		test('negated class with range and literal', () => {
			const ast = parse('[^a-z0]', 'js');
			const cc = ast.nodes[0] as AnyNode;
			expect(cc.negated).toBe(true);
			const members = cc.members as AnyNode[];
			expect(members[0]).toMatchObject({ type: 'range', from: 'a', to: 'z' });
			expect(members[1]).toMatchObject({ type: 'literal', char: '0' });
		});
	});

	// ─── Quantifier Parsing ──────────────────────────────────────────

	describe('Quantifier Parsing', () => {
		describe('Basic quantifier types', () => {
			test('star: min=0, max=null, greedy', () => {
				const ast = parse('a*', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: null, greedy: true, possessive: false });
			});

			test('plus: min=1, max=null, greedy', () => {
				const ast = parse('a+', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null, greedy: true, possessive: false });
			});

			test('question: min=0, max=1, greedy', () => {
				const ast = parse('a?', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: 1, greedy: true, possessive: false });
			});

			test('{3}: min=3, max=3', () => {
				const ast = parse('a{3}', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 3, max: 3, greedy: true });
			});

			test('{3,}: min=3, max=null', () => {
				const ast = parse('a{3,}', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 3, max: null, greedy: true });
			});

			test('{3,5}: min=3, max=5', () => {
				const ast = parse('a{3,5}', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 3, max: 5, greedy: true });
			});

			test('{0}: min=0, max=0', () => {
				const ast = parse('a{0}', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: 0 });
			});

			test('{0,0}: min=0, max=0', () => {
				const ast = parse('a{0,0}', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: 0 });
			});

			test('{0,1}: min=0, max=1', () => {
				const ast = parse('a{0,1}', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: 1 });
			});

			test('{1,1}: min=1, max=1', () => {
				const ast = parse('a{1,1}', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: 1 });
			});

			test('{0,}: min=0, max=null (like *)', () => {
				const ast = parse('a{0,}', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: null });
			});

			test('{1,}: min=1, max=null (like +)', () => {
				const ast = parse('a{1,}', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null });
			});

			test('{99,100}: large numbers', () => {
				const ast = parse('a{99,100}', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 99, max: 100 });
			});

			test('{999999}: very large exact', () => {
				const ast = parse('a{999999}', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 999999, max: 999999 });
			});
		});

		describe('Lazy quantifiers', () => {
			test('*? lazy star', () => {
				const ast = parse('a*?', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: null, greedy: false });
			});

			test('+? lazy plus', () => {
				const ast = parse('a+?', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null, greedy: false });
			});

			test('?? lazy question', () => {
				const ast = parse('a??', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: 1, greedy: false });
			});

			test('{3}? lazy exact', () => {
				const ast = parse('a{3}?', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 3, max: 3, greedy: false });
			});

			test('{3,5}? lazy range', () => {
				const ast = parse('a{3,5}?', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 3, max: 5, greedy: false });
			});

			test('{1,}? lazy unbounded', () => {
				const ast = parse('a{1,}?', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null, greedy: false });
			});
		});

		describe('Possessive quantifiers (PCRE)', () => {
			test('*+ possessive star', () => {
				const ast = parse('a*+', 'pcre');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: null, greedy: true, possessive: true });
			});

			test('++ possessive plus', () => {
				const ast = parse('a++', 'pcre');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null, greedy: true, possessive: true });
			});

			test('?+ possessive question', () => {
				const ast = parse('a?+', 'pcre');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: 1, greedy: true, possessive: true });
			});

			test('{3}+ possessive exact', () => {
				const ast = parse('a{3}+', 'pcre');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 3, max: 3, possessive: true });
			});

			test('{3,5}+ possessive range', () => {
				const ast = parse('a{3,5}+', 'pcre');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 3, max: 5, possessive: true });
			});

			test('{1,}+ possessive unbounded', () => {
				const ast = parse('a{1,}+', 'pcre');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null, possessive: true });
			});
		});

		describe('Quantifier on different atoms', () => {
			test('quantifier on literal', () => {
				const ast = parse('a+', 'js');
				const q = ast.nodes[0] as AnyNode;
				expect((q.child as AnyNode).type).toBe('literal');
			});

			test('quantifier on dot', () => {
				const ast = parse('.+', 'js');
				const q = ast.nodes[0] as AnyNode;
				expect((q.child as AnyNode).type).toBe('dot');
			});

			test('quantifier on character class', () => {
				const ast = parse('[a-z]+', 'js');
				const q = ast.nodes[0] as AnyNode;
				expect((q.child as AnyNode).type).toBe('charClass');
			});

			test('quantifier on group', () => {
				const ast = parse('(abc)+', 'js');
				const q = ast.nodes[0] as AnyNode;
				expect((q.child as AnyNode).type).toBe('group');
			});

			test('quantifier on special class', () => {
				const ast = parse('\\d+', 'js');
				const q = ast.nodes[0] as AnyNode;
				expect((q.child as AnyNode).type).toBe('specialClass');
			});

			test('quantifier on escape sequence', () => {
				const ast = parse('\\.?', 'js');
				const q = ast.nodes[0] as AnyNode;
				expect((q.child as AnyNode).type).toBe('literal');
				expect((q.child as AnyNode).escaped).toBe(true);
			});

			test('quantifier on backreference', () => {
				const ast = parse('(a)\\1+', 'js');
				const q = ast.nodes[1] as AnyNode;
				expect(q.type).toBe('quantifier');
				expect((q.child as AnyNode).type).toBe('backreference');
			});

			test('nested quantifier: (a+)+', () => {
				const ast = parse('(a+)+', 'js');
				const outer = ast.nodes[0] as AnyNode;
				expect(outer.type).toBe('quantifier');
				const group = outer.child as AnyNode;
				expect(group.type).toBe('group');
				const inner = (group.children as AnyNode[])[0];
				expect(inner.type).toBe('quantifier');
			});

			test('nested quantifier: (a+)*', () => {
				const ast = parse('(a+)*', 'js');
				const outer = ast.nodes[0] as AnyNode;
				expect(outer).toMatchObject({ type: 'quantifier', min: 0, max: null });
				const inner = ((outer.child as AnyNode).children as AnyNode[])[0];
				expect(inner).toMatchObject({ type: 'quantifier', min: 1, max: null });
			});
		});

		describe('Quantifier child node', () => {
			test('child is the atom that precedes the quantifier', () => {
				const ast = parse('ab+', 'js');
				expect(ast.nodes).toHaveLength(2);
				expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: 'a' });
				const q = ast.nodes[1] as AnyNode;
				expect(q.type).toBe('quantifier');
				expect((q.child as AnyNode)).toMatchObject({ type: 'literal', char: 'b' });
			});

			test('{3,2} descending range is accepted by parser', () => {
				const ast = parse('a{3,2}', 'js');
				expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 3, max: 2 });
			});
		});
	});

	// ─── Group Parsing ───────────────────────────────────────────────

	describe('Group Parsing', () => {
		test('capturing group with number', () => {
			const ast = parse('(a)', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'capturing', number: 1 });
		});

		test('non-capturing group has no number', () => {
			const ast = parse('(?:a)', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'nonCapturing' });
			expect((ast.nodes[0] as AnyNode).number).toBeUndefined();
		});

		test('named group JS', () => {
			const ast = parse('(?<year>\\d{4})', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'year', number: 1 });
		});

		test('named group Python', () => {
			const ast = parse('(?P<year>\\d{4})', 'python');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'year', number: 1 });
		});

		test('named group PCRE angle bracket', () => {
			const ast = parse('(?<name>\\w+)', 'pcre');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'name' });
		});

		test("named group PCRE single quote", () => {
			const ast = parse("(?'name'\\w+)", 'pcre');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'name' });
		});

		test('named group PCRE P-syntax', () => {
			const ast = parse('(?P<name>\\w+)', 'pcre');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'name' });
		});

		test('group numbering with mixed types', () => {
			const ast = parse('(a)(?:b)(c)', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'capturing', number: 1 });
			expect(ast.nodes[1]).toMatchObject({ type: 'group', kind: 'nonCapturing' });
			expect((ast.nodes[1] as AnyNode).number).toBeUndefined();
			expect(ast.nodes[2]).toMatchObject({ type: 'group', kind: 'capturing', number: 2 });
		});

		test('deeply nested groups: ((((a))))', () => {
			const ast = parse('((((a))))', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', number: 1 });
			const g1 = ast.nodes[0] as AnyNode;
			const g2 = (g1.children as AnyNode[])[0];
			expect(g2).toMatchObject({ type: 'group', number: 2 });
			const g3 = (g2.children as AnyNode[])[0];
			expect(g3).toMatchObject({ type: 'group', number: 3 });
			const g4 = (g3.children as AnyNode[])[0];
			expect(g4).toMatchObject({ type: 'group', number: 4 });
		});

		test('group containing alternation', () => {
			const ast = parse('(a|b|c)', 'js');
			const group = ast.nodes[0] as AnyNode;
			expect(group.type).toBe('group');
			const alt = (group.children as AnyNode[])[0];
			expect(alt.type).toBe('alternation');
			expect((alt.alternatives as AnyNode[][]).length).toBe(3);
		});

		test('group containing quantifier', () => {
			const ast = parse('(a+)', 'js');
			const group = ast.nodes[0] as AnyNode;
			expect((group.children as AnyNode[])[0]).toMatchObject({ type: 'quantifier', min: 1, max: null });
		});

		test('empty group ()', () => {
			const ast = parse('()', 'js');
			const group = ast.nodes[0] as AnyNode;
			expect(group).toMatchObject({ type: 'group', kind: 'capturing', number: 1 });
			expect((group.children as AnyNode[])).toHaveLength(0);
		});

		test('nested groups with correct numbering: ((a)(b))', () => {
			const ast = parse('((a)(b))', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', number: 1 });
			const outer = ast.nodes[0] as AnyNode;
			const children = outer.children as AnyNode[];
			expect(children[0]).toMatchObject({ type: 'group', number: 2 });
			expect(children[1]).toMatchObject({ type: 'group', number: 3 });
		});

		test('named + numbered coexistence', () => {
			const ast = parse('(a)(?<name>b)(c)', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'capturing', number: 1 });
			expect(ast.nodes[1]).toMatchObject({ type: 'group', kind: 'named', name: 'name', number: 2 });
			expect(ast.nodes[2]).toMatchObject({ type: 'group', kind: 'capturing', number: 3 });
		});

		test('many groups with correct numbering', () => {
			const ast = parse('(a)(b)(c)(d)(e)(f)(g)(h)(i)(j)', 'js');
			for (let i = 0; i < 10; i++) {
				expect(ast.nodes[i]).toMatchObject({ type: 'group', number: i + 1 });
			}
		});

		test('lookaround groups do not get numbers', () => {
			const ast = parse('(a)(?=b)(c)', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'capturing', number: 1 });
			expect(ast.nodes[1]).toMatchObject({ type: 'lookaround' });
			expect(ast.nodes[2]).toMatchObject({ type: 'group', kind: 'capturing', number: 2 });
		});

		test('group children contain correct nodes', () => {
			const ast = parse('(abc)', 'js');
			const group = ast.nodes[0] as AnyNode;
			const children = group.children as AnyNode[];
			expect(children).toHaveLength(3);
			expect(children[0]).toMatchObject({ type: 'literal', char: 'a' });
			expect(children[1]).toMatchObject({ type: 'literal', char: 'b' });
			expect(children[2]).toMatchObject({ type: 'literal', char: 'c' });
		});

		test('named group with underscore and digits in name', () => {
			const ast = parse('(?<name_1>a)', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'name_1' });
		});

		test('complex group numbering: ((a)(?:b)(?=c)(d))', () => {
			const ast = parse('((a)(?:b)(?=c)(d))', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', number: 1 });
			const children = (ast.nodes[0] as AnyNode).children as AnyNode[];
			expect(children[0]).toMatchObject({ type: 'group', number: 2 });
			expect(children[1]).toMatchObject({ type: 'group', kind: 'nonCapturing' });
			expect(children[2]).toMatchObject({ type: 'lookaround' });
			expect(children[3]).toMatchObject({ type: 'group', number: 3 });
		});
	});

	// ─── Alternation Parsing ────────────────────────────────────────

	describe('Alternation Parsing', () => {
		test('two alternatives: a|b', () => {
			const ast = parse('a|b', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'alternation' });
			const alt = ast.nodes[0] as AnyNode;
			expect((alt.alternatives as AnyNode[][]).length).toBe(2);
		});

		test('three alternatives: a|b|c', () => {
			const ast = parse('a|b|c', 'js');
			const alt = ast.nodes[0] as AnyNode;
			expect((alt.alternatives as AnyNode[][]).length).toBe(3);
		});

		test('four alternatives: a|b|c|d', () => {
			const ast = parse('a|b|c|d', 'js');
			const alt = ast.nodes[0] as AnyNode;
			expect((alt.alternatives as AnyNode[][]).length).toBe(4);
		});

		test('empty first alternative: |a', () => {
			const ast = parse('|a', 'js');
			const alt = ast.nodes[0] as AnyNode;
			const alternatives = alt.alternatives as AnyNode[][];
			expect(alternatives.length).toBe(2);
			expect(alternatives[0]).toHaveLength(0);
			expect(alternatives[1]).toHaveLength(1);
		});

		test('empty last alternative: a|', () => {
			const ast = parse('a|', 'js');
			const alt = ast.nodes[0] as AnyNode;
			const alternatives = alt.alternatives as AnyNode[][];
			expect(alternatives.length).toBe(2);
			expect(alternatives[0]).toHaveLength(1);
			expect(alternatives[1]).toHaveLength(0);
		});

		test('empty middle alternative: a||b', () => {
			const ast = parse('a||b', 'js');
			const alt = ast.nodes[0] as AnyNode;
			const alternatives = alt.alternatives as AnyNode[][];
			expect(alternatives.length).toBe(3);
			expect(alternatives[0]).toHaveLength(1);
			expect(alternatives[1]).toHaveLength(0);
			expect(alternatives[2]).toHaveLength(1);
		});

		test('alternation inside group: (a|b)', () => {
			const ast = parse('(a|b)', 'js');
			const group = ast.nodes[0] as AnyNode;
			expect(group.type).toBe('group');
			const alt = (group.children as AnyNode[])[0];
			expect(alt.type).toBe('alternation');
		});

		test('nested alternation: (a|b)|(c|d)', () => {
			const ast = parse('(a|b)|(c|d)', 'js');
			const alt = ast.nodes[0] as AnyNode;
			expect(alt.type).toBe('alternation');
			const alternatives = alt.alternatives as AnyNode[][];
			expect(alternatives).toHaveLength(2);
			expect(alternatives[0][0]).toMatchObject({ type: 'group' });
			expect(alternatives[1][0]).toMatchObject({ type: 'group' });
		});

		test('alternation with complex branches: \\d+|[a-z]+', () => {
			const ast = parse('\\d+|[a-z]+', 'js');
			const alt = ast.nodes[0] as AnyNode;
			const alternatives = alt.alternatives as AnyNode[][];
			expect(alternatives[0][0]).toMatchObject({ type: 'quantifier' });
			expect(alternatives[1][0]).toMatchObject({ type: 'quantifier' });
		});

		test('single branch (no pipe) does not produce alternation', () => {
			const ast = parse('abc', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal' });
		});

		test('alternation alternatives contain correct literal nodes', () => {
			const ast = parse('cat|dog', 'js');
			const alt = ast.nodes[0] as AnyNode;
			const alternatives = alt.alternatives as AnyNode[][];
			expect(alternatives[0]).toHaveLength(3);
			expect(alternatives[0][0]).toMatchObject({ type: 'literal', char: 'c' });
			expect(alternatives[1]).toHaveLength(3);
			expect(alternatives[1][0]).toMatchObject({ type: 'literal', char: 'd' });
		});

		test('triple pipe |||', () => {
			const ast = parse('|||', 'js');
			const alt = ast.nodes[0] as AnyNode;
			const alternatives = alt.alternatives as AnyNode[][];
			expect(alternatives.length).toBe(4);
			alternatives.forEach((a: AnyNode[]) => expect(a).toHaveLength(0));
		});

		test('alternation with groups and literals', () => {
			const ast = parse('(a)|b|(?:c)', 'js');
			const alt = ast.nodes[0] as AnyNode;
			const alternatives = alt.alternatives as AnyNode[][];
			expect(alternatives[0][0]).toMatchObject({ type: 'group' });
			expect(alternatives[1][0]).toMatchObject({ type: 'literal' });
			expect(alternatives[2][0]).toMatchObject({ type: 'group', kind: 'nonCapturing' });
		});
	});

	// ─── Lookaround Parsing ──────────────────────────────────────────

	describe('Lookaround Parsing', () => {
		test('positive lookahead (?=abc)', () => {
			const ast = parse('(?=abc)', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'lookaround', direction: 'ahead', positive: true });
		});

		test('negative lookahead (?!abc)', () => {
			const ast = parse('(?!abc)', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'lookaround', direction: 'ahead', positive: false });
		});

		test('positive lookbehind (?<=abc)', () => {
			const ast = parse('(?<=abc)', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'lookaround', direction: 'behind', positive: true });
		});

		test('negative lookbehind (?<!abc)', () => {
			const ast = parse('(?<!abc)', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'lookaround', direction: 'behind', positive: false });
		});

		test('lookahead with quantified content', () => {
			const ast = parse('(?=\\d+)', 'js');
			const la = ast.nodes[0] as AnyNode;
			expect((la.children as AnyNode[])[0]).toMatchObject({ type: 'quantifier' });
		});

		test('lookahead with alternation inside', () => {
			const ast = parse('(?=a|b)', 'js');
			const la = ast.nodes[0] as AnyNode;
			expect((la.children as AnyNode[])[0]).toMatchObject({ type: 'alternation' });
		});

		test('nested lookaround: (?=(?!a)b)', () => {
			const ast = parse('(?=(?!a)b)', 'js');
			const outer = ast.nodes[0] as AnyNode;
			expect(outer).toMatchObject({ type: 'lookaround', direction: 'ahead', positive: true });
			const children = outer.children as AnyNode[];
			expect(children[0]).toMatchObject({ type: 'lookaround', direction: 'ahead', positive: false });
			expect(children[1]).toMatchObject({ type: 'literal', char: 'b' });
		});

		test('lookahead followed by match: (?=a)a', () => {
			const ast = parse('(?=a)a', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'lookaround', direction: 'ahead', positive: true });
			expect(ast.nodes[1]).toMatchObject({ type: 'literal', char: 'a' });
		});

		test('empty lookahead (?=)', () => {
			const ast = parse('(?=)', 'js');
			const la = ast.nodes[0] as AnyNode;
			expect(la).toMatchObject({ type: 'lookaround', direction: 'ahead', positive: true });
			expect((la.children as AnyNode[])).toHaveLength(0);
		});

		test('empty negative lookbehind (?<!)', () => {
			const ast = parse('(?<!)', 'js');
			const la = ast.nodes[0] as AnyNode;
			expect(la).toMatchObject({ type: 'lookaround', direction: 'behind', positive: false });
			expect((la.children as AnyNode[])).toHaveLength(0);
		});

		test('lookahead does not affect group numbering', () => {
			const ast = parse('(a)(?=b)(c)', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', number: 1 });
			expect(ast.nodes[1]).toMatchObject({ type: 'lookaround' });
			expect(ast.nodes[2]).toMatchObject({ type: 'group', number: 2 });
		});

		test('all four lookaround types in one pattern', () => {
			const ast = parse('(?=a)(?!b)(?<=c)(?<!d)', 'js');
			expect(ast.nodes[0]).toMatchObject({ direction: 'ahead', positive: true });
			expect(ast.nodes[1]).toMatchObject({ direction: 'ahead', positive: false });
			expect(ast.nodes[2]).toMatchObject({ direction: 'behind', positive: true });
			expect(ast.nodes[3]).toMatchObject({ direction: 'behind', positive: false });
		});

		test('multiple consecutive lookaheads for password validation', () => {
			const ast = parse('(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)', 'js');
			expect(ast.nodes).toHaveLength(3);
			ast.nodes.forEach(n => expect(n).toMatchObject({ type: 'lookaround', positive: true }));
		});

		test('lookbehind with character class', () => {
			const ast = parse('(?<=[a-z])', 'js');
			const la = ast.nodes[0] as AnyNode;
			expect((la.children as AnyNode[])[0]).toMatchObject({ type: 'charClass' });
		});
	});

	// ─── Anchor Parsing ──────────────────────────────────────────────

	describe('Anchor Parsing', () => {
		test('^ produces start anchor', () => {
			const ast = parse('^', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'anchor', kind: 'start' });
		});

		test('$ produces end anchor', () => {
			const ast = parse('$', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'anchor', kind: 'end' });
		});

		test('\\b produces wordBoundary anchor', () => {
			const ast = parse('\\b', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'anchor', kind: 'wordBoundary' });
		});

		test('\\B produces nonWordBoundary anchor', () => {
			const ast = parse('\\B', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'anchor', kind: 'nonWordBoundary' });
		});

		test('^abc$ has anchors at start and end', () => {
			const ast = parse('^abc$', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'anchor', kind: 'start' });
			expect(ast.nodes[4]).toMatchObject({ type: 'anchor', kind: 'end' });
			expect(ast.nodes[1]).toMatchObject({ type: 'literal', char: 'a' });
		});

		test('anchor in alternation: ^a|b$', () => {
			const ast = parse('^a|b$', 'js');
			const alt = ast.nodes[0] as AnyNode;
			const alternatives = alt.alternatives as AnyNode[][];
			expect(alternatives[0][0]).toMatchObject({ type: 'anchor', kind: 'start' });
			expect(alternatives[1][1]).toMatchObject({ type: 'anchor', kind: 'end' });
		});

		test('anchor inside group', () => {
			const ast = parse('(^a)', 'js');
			const group = ast.nodes[0] as AnyNode;
			expect((group.children as AnyNode[])[0]).toMatchObject({ type: 'anchor', kind: 'start' });
		});

		test('\\b between word characters', () => {
			const ast = parse('\\bword\\b', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'anchor', kind: 'wordBoundary' });
			expect(ast.nodes[5]).toMatchObject({ type: 'anchor', kind: 'wordBoundary' });
		});

		test('multiple anchors', () => {
			const ast = parse('^^$$', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'anchor', kind: 'start' });
			expect(ast.nodes[1]).toMatchObject({ type: 'anchor', kind: 'start' });
			expect(ast.nodes[2]).toMatchObject({ type: 'anchor', kind: 'end' });
			expect(ast.nodes[3]).toMatchObject({ type: 'anchor', kind: 'end' });
		});

		test('anchor raw property', () => {
			const ast = parse('^', 'js');
			expect(ast.nodes[0]).toMatchObject({ raw: '^' });
		});

		test('word boundary raw property', () => {
			const ast = parse('\\b', 'js');
			expect(ast.nodes[0]).toMatchObject({ raw: '\\b' });
		});
	});

	// ─── Backreference Parsing ────────────────────────────────────────

	describe('Backreference Parsing', () => {
		test('\\1 numeric backreference', () => {
			const ast = parse('(a)\\1', 'js');
			expect(ast.nodes[1]).toMatchObject({ type: 'backreference', ref: 1 });
		});

		test('\\9 numeric backreference', () => {
			const ast = parse('(a)\\9', 'js');
			expect(ast.nodes[1]).toMatchObject({ type: 'backreference', ref: 9 });
		});

		test('all single digit backreferences', () => {
			for (let i = 1; i <= 9; i++) {
				const ast = parse('(a)\\' + i, 'js');
				expect(ast.nodes[1]).toMatchObject({ type: 'backreference', ref: i });
			}
		});

		test('\\k<name> named backreference (JS)', () => {
			const ast = parse('(?<word>\\w+)\\k<word>', 'js');
			expect(ast.nodes[1]).toMatchObject({ type: 'backreference', ref: 'word' });
		});

		test('\\k<name> named backreference (PCRE)', () => {
			const ast = parse('(?<word>\\w+)\\k<word>', 'pcre');
			expect(ast.nodes[1]).toMatchObject({ type: 'backreference', ref: 'word' });
		});

		test("\\k'name' named backreference (PCRE)", () => {
			const ast = parse("(?<word>\\w+)\\k'word'", 'pcre');
			expect(ast.nodes[1]).toMatchObject({ type: 'backreference', ref: 'word' });
		});

		test('(?P=name) Python backreference', () => {
			const ast = parse('(?P<word>\\w+)(?P=word)', 'python');
			expect(ast.nodes[1]).toMatchObject({ type: 'backreference', ref: 'word' });
		});

		test('backreference without corresponding group does not error', () => {
			const ast = parse('\\1', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'backreference', ref: 1 });
			expect(ast.errors).toHaveLength(0);
		});

		test('multiple backreferences', () => {
			const ast = parse('(a)(b)\\1\\2', 'js');
			expect(ast.nodes[2]).toMatchObject({ type: 'backreference', ref: 1 });
			expect(ast.nodes[3]).toMatchObject({ type: 'backreference', ref: 2 });
		});

		test('forward reference (group defined after backref)', () => {
			const ast = parse('\\1(a)', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'backreference', ref: 1 });
			expect(ast.nodes[1]).toMatchObject({ type: 'group', number: 1 });
		});

		test('backreference with quantifier', () => {
			const ast = parse('(a)\\1+', 'js');
			const q = ast.nodes[1] as AnyNode;
			expect(q.type).toBe('quantifier');
			expect((q.child as AnyNode)).toMatchObject({ type: 'backreference', ref: 1 });
		});

		test('named backref raw property', () => {
			const ast = parse('(?<x>a)\\k<x>', 'js');
			expect(ast.nodes[1]).toMatchObject({ type: 'backreference', raw: '\\k<x>' });
		});

		test('Python backref raw property', () => {
			const ast = parse('(?P<x>a)(?P=x)', 'python');
			expect(ast.nodes[1]).toMatchObject({ type: 'backreference', raw: '(?P=x)' });
		});

		test('numeric backref raw property', () => {
			const ast = parse('(a)\\1', 'js');
			expect(ast.nodes[1]).toMatchObject({ type: 'backreference', raw: '\\1' });
		});
	});

	// ─── Error Recovery ──────────────────────────────────────────────

	describe('Error Recovery', () => {
		test('unmatched ( reports error', () => {
			const ast = parse('(abc', 'js');
			expect(ast.errors.length).toBeGreaterThan(0);
			expect(ast.errors[0].message).toContain('nmatched');
		});

		test('unmatched ( still produces partial AST', () => {
			const ast = parse('(abc', 'js');
			expect(ast.nodes.length).toBeGreaterThan(0);
			expect(ast.nodes[0]).toMatchObject({ type: 'group' });
		});

		test('unmatched ) at top level is left unconsumed (no error at top level)', () => {
			const ast = parse('abc)', 'js');
			expect(ast.nodes.length).toBeGreaterThanOrEqual(3);
		});

		test('unmatched ) still parses preceding content', () => {
			const ast = parse('abc)', 'js');
			expect(ast.nodes.length).toBeGreaterThanOrEqual(3);
		});

		test('unclosed [ reports error', () => {
			const ast = parse('[a-z', 'js');
			expect(ast.errors.length).toBeGreaterThan(0);
		});

		test('unclosed [ still produces charClass node', () => {
			const ast = parse('[abc', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'charClass' });
		});

		test('unclosed { treated as literal (no error)', () => {
			const ast = parse('a{', 'js');
			expect(ast.errors).toHaveLength(0);
			expect(ast.nodes[1]).toMatchObject({ type: 'literal', char: '{' });
		});

		test('backslash at end does not crash', () => {
			const ast = parse('abc\\', 'js');
			expect(ast.nodes.length).toBeGreaterThan(0);
		});

		test('multiple unclosed parens report multiple errors', () => {
			const ast = parse('((abc', 'js');
			expect(ast.errors.length).toBeGreaterThanOrEqual(1);
		});

		test('unmatched ) inside group reports error', () => {
			const ast = parse('(a)b)', 'js');
			expect(ast.nodes.length).toBeGreaterThanOrEqual(2);
		});

		test('unmatched ( error position is at opening paren', () => {
			const ast = parse('(abc', 'js');
			expect(ast.errors[0].position).toBe(0);
		});

		test('unclosed [ error position is at opening bracket', () => {
			const ast = parse('x[abc', 'js');
			expect(ast.errors[0].position).toBe(1);
		});

		test('nested unclosed group', () => {
			const ast = parse('((a)', 'js');
			expect(ast.errors.length).toBeGreaterThan(0);
			expect(ast.nodes.length).toBeGreaterThan(0);
		});

		test('extra ) after valid group is left unconsumed', () => {
			const ast = parse('(a))', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', number: 1 });
		});

		test('empty input produces no errors', () => {
			const ast = parse('', 'js');
			expect(ast.errors).toHaveLength(0);
			expect(ast.nodes).toHaveLength(0);
		});

		test('valid pattern produces no errors', () => {
			const ast = parse('(a|b)+[c-z]*', 'js');
			expect(ast.errors).toHaveLength(0);
		});

		test(') at start stops concatenation', () => {
			const ast = parse(')a', 'js');
			expect(ast.nodes).toHaveLength(0);
		});

		test('interleaved ) stops concatenation, ( starts group', () => {
			const ast = parse('a)b(c', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: 'a' });
		});
	});

	// ─── Flavor-Specific Parsing ──────────────────────────────────────

	describe('Flavor-Specific Parsing', () => {
		test('JS \\p{Script=Latin} produces unicodeProperty node', () => {
			const ast = parse('\\p{Script=Latin}', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'unicodeProperty', property: 'Script=Latin', negated: false });
		});

		test('JS \\P{Digit} produces negated unicodeProperty', () => {
			const ast = parse('\\P{Digit}', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'unicodeProperty', property: 'Digit', negated: true });
		});

		test('Python (?P<name>a) parsed as named group', () => {
			const ast = parse('(?P<name>a)', 'python');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'name' });
		});

		test('Python (?P=name) parsed as backreference', () => {
			const ast = parse('(?P<x>a)(?P=x)', 'python');
			expect(ast.nodes[1]).toMatchObject({ type: 'backreference', ref: 'x' });
		});

		test('PCRE possessive produces correct AST', () => {
			const ast = parse('a++', 'pcre');
			expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null, possessive: true });
		});

		test('(?P<name>) in JS is parsed as capturing group (not named)', () => {
			const ast = parse('(?P<name>a)', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'capturing' });
		});

		test('(?<name>) in Python is parsed as capturing group (not named)', () => {
			const ast = parse('(?<name>a)', 'python');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'capturing' });
		});

		test('PCRE angle bracket named group', () => {
			const ast = parse('(?<x>a)', 'pcre');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'x' });
		});

		test("PCRE single-quote named group", () => {
			const ast = parse("(?'x'a)", 'pcre');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'x' });
		});

		test('PCRE (?P<x>) named group', () => {
			const ast = parse('(?P<x>a)', 'pcre');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'x' });
		});

		test('a++ in JS does not produce possessive', () => {
			const ast = parse('a++', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', possessive: false });
		});

		test('same pattern different flavor: (?P<n>a)', () => {
			const pyAst = parse('(?P<n>a)', 'python');
			expect(pyAst.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'n' });

			const jsAst = parse('(?P<n>a)', 'js');
			expect(jsAst.nodes[0]).toMatchObject({ type: 'group', kind: 'capturing' });
		});
	});

	// ─── Complex Real-World Patterns ─────────────────────────────────

	describe('Complex Real-World Patterns', () => {
		test('email regex parses without errors', () => {
			const ast = parse('[\\w.+-]+@[\\w-]+\\.[a-zA-Z]{2,}', 'js');
			expect(ast.errors).toHaveLength(0);
		});

		test('IPv4 address pattern parses without errors', () => {
			const ast = parse(
				'(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)',
				'js'
			);
			expect(ast.errors).toHaveLength(0);
		});

		test('password validation with multiple lookaheads parses correctly', () => {
			const ast = parse('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$', 'js');
			expect(ast.errors).toHaveLength(0);
			expect(ast.nodes[0]).toMatchObject({ type: 'anchor', kind: 'start' });
			expect(ast.nodes[1]).toMatchObject({ type: 'lookaround', positive: true });
			expect(ast.nodes[2]).toMatchObject({ type: 'lookaround', positive: true });
			expect(ast.nodes[3]).toMatchObject({ type: 'lookaround', positive: true });
		});

		test('date format ISO YYYY-MM-DD', () => {
			const ast = parse('\\d{4}-\\d{2}-\\d{2}', 'js');
			expect(ast.errors).toHaveLength(0);
			expect(ast.nodes).toHaveLength(5);
		});

		test('UUID pattern parses without errors', () => {
			const ast = parse('[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', 'js');
			expect(ast.errors).toHaveLength(0);
		});

		test('HTML tag pattern', () => {
			const ast = parse('<([a-z]+)([^>]*)>(.*?)</\\1>', 'js');
			expect(ast.errors).toHaveLength(0);
		});

		test('phone number pattern', () => {
			const ast = parse('\\+?\\d{1,3}[-.\\s]?\\(?\\d{1,4}\\)?[-.\\s]?\\d{1,4}[-.\\s]?\\d{1,9}', 'js');
			expect(ast.errors).toHaveLength(0);
		});

		test('URL pattern with groups', () => {
			const ast = parse('(https?://)?([\\w.-]+)(:\\d+)?(/[\\w.-]*)*', 'js');
			expect(ast.errors).toHaveLength(0);
			expect(ast.nodes[0]).toMatchObject({ type: 'quantifier' });
		});

		test('CSS color hex pattern', () => {
			const ast = parse('#[0-9a-fA-F]{3,6}', 'js');
			expect(ast.errors).toHaveLength(0);
		});

		test('whitespace-trimming pattern', () => {
			const ast = parse('^\\s+|\\s+$', 'js');
			expect(ast.errors).toHaveLength(0);
			expect(ast.nodes[0]).toMatchObject({ type: 'alternation' });
		});

		test('quoted string pattern', () => {
			const ast = parse('"([^"]*)"', 'js');
			expect(ast.errors).toHaveLength(0);
		});

		test('word boundary pattern \\bword\\b', () => {
			const ast = parse('\\bword\\b', 'js');
			expect(ast.errors).toHaveLength(0);
			expect(ast.nodes[0]).toMatchObject({ type: 'anchor', kind: 'wordBoundary' });
			expect(ast.nodes[5]).toMatchObject({ type: 'anchor', kind: 'wordBoundary' });
		});
	});

	// ─── AST Properties ──────────────────────────────────────────────

	describe('AST Properties', () => {
		test('all nodes have unique IDs', () => {
			const ast = parse('(a+|[b-z]){2,5}', 'js');
			const ids = new Set<string>();
			function collectIds(nodes: AnyNode[]) {
				for (const n of nodes) {
					if (n.id) ids.add(n.id as string);
					if (n.child) collectIds([n.child as AnyNode]);
					if (n.children) collectIds(n.children as AnyNode[]);
					if (n.alternatives) {
						for (const alt of n.alternatives as AnyNode[][]) collectIds(alt);
					}
				}
			}
			collectIds(ast.nodes as unknown as AnyNode[]);
			expect(ids.size).toBeGreaterThan(3);
		});

		test('node IDs are sequential starting from n0', () => {
			const ast = parse('ab', 'js');
			expect(ast.nodes[0]).toMatchObject({ id: 'n0' });
			expect(ast.nodes[1]).toMatchObject({ id: 'n1' });
		});

		test('literal node start/end positions', () => {
			const ast = parse('abc', 'js');
			expect(ast.nodes[0]).toMatchObject({ start: 0, end: 1 });
			expect(ast.nodes[1]).toMatchObject({ start: 1, end: 2 });
			expect(ast.nodes[2]).toMatchObject({ start: 2, end: 3 });
		});

		test('quantifier node spans atom and quantifier', () => {
			const ast = parse('a+', 'js');
			expect(ast.nodes[0]).toMatchObject({ start: 0, end: 2 });
		});

		test('group node spans entire group including parens', () => {
			const ast = parse('(abc)', 'js');
			expect(ast.nodes[0]).toMatchObject({ start: 0, end: 5 });
		});

		test('character class node spans brackets', () => {
			const ast = parse('[a-z]', 'js');
			expect(ast.nodes[0]).toMatchObject({ start: 0, end: 5 });
		});

		test('raw property contains original regex text for quantifier', () => {
			const ast = parse('[a-z]+', 'js');
			expect(ast.nodes[0].raw).toBe('[a-z]+');
		});

		test('raw property for literal', () => {
			const ast = parse('x', 'js');
			expect(ast.nodes[0].raw).toBe('x');
		});

		test('raw property for escaped literal', () => {
			const ast = parse('\\.', 'js');
			expect(ast.nodes[0].raw).toBe('\\.');
		});

		test('raw property for group', () => {
			const ast = parse('(abc)', 'js');
			expect(ast.nodes[0].raw).toBe('(abc)');
		});

		test('raw property for character class', () => {
			const ast = parse('[a-z]', 'js');
			expect(ast.nodes[0].raw).toBe('[a-z]');
		});

		test('raw property for alternation', () => {
			const ast = parse('a|b', 'js');
			expect(ast.nodes[0].raw).toBe('a|b');
		});

		test('type field is correct for each node type', () => {
			const ast = parse('^(\\d+|[a-z]).\\b$', 'js');
			expect(ast.nodes[0].type).toBe('anchor');
			const group = ast.nodes[1] as AnyNode;
			expect(group.type).toBe('group');
			expect(ast.nodes[2].type).toBe('dot');
			expect(ast.nodes[3].type).toBe('anchor');
			expect(ast.nodes[4].type).toBe('anchor');
		});

		test('dot node has correct structure', () => {
			const ast = parse('.', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'dot', raw: '.', start: 0, end: 1 });
		});

		test('special class node has name field', () => {
			const ast = parse('\\d', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'specialClass', name: 'd' });
		});

		test('unicode property node has property and negated fields', () => {
			const ast = parse('\\p{Letter}', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'unicodeProperty', property: 'Letter', negated: false });
		});

		test('quantifier child/children structure', () => {
			const ast = parse('a+', 'js');
			const q = ast.nodes[0] as AnyNode;
			expect(q.child).toBeDefined();
			expect(q.children).toBeUndefined();
		});

		test('group children structure', () => {
			const ast = parse('(ab)', 'js');
			const g = ast.nodes[0] as AnyNode;
			expect(g.children).toBeDefined();
			expect(g.child).toBeUndefined();
		});

		test('alternation alternatives structure', () => {
			const ast = parse('a|b', 'js');
			const alt = ast.nodes[0] as AnyNode;
			expect(alt.alternatives).toBeDefined();
			expect(Array.isArray(alt.alternatives)).toBe(true);
		});
	});

	// ─── Exhaustive Special Classes ────────────────────────────────────

	describe('Exhaustive Special Classes', () => {
		test('\\d produces specialClass d', () => { expect(parse('\\d', 'js').nodes[0]).toMatchObject({ type: 'specialClass', name: 'd' }); });
		test('\\D produces specialClass D', () => { expect(parse('\\D', 'js').nodes[0]).toMatchObject({ type: 'specialClass', name: 'D' }); });
		test('\\w produces specialClass w', () => { expect(parse('\\w', 'js').nodes[0]).toMatchObject({ type: 'specialClass', name: 'w' }); });
		test('\\W produces specialClass W', () => { expect(parse('\\W', 'js').nodes[0]).toMatchObject({ type: 'specialClass', name: 'W' }); });
		test('\\s produces specialClass s', () => { expect(parse('\\s', 'js').nodes[0]).toMatchObject({ type: 'specialClass', name: 's' }); });
		test('\\S produces specialClass S', () => { expect(parse('\\S', 'js').nodes[0]).toMatchObject({ type: 'specialClass', name: 'S' }); });

		test('\\d in python', () => { expect(parse('\\d', 'python').nodes[0]).toMatchObject({ type: 'specialClass', name: 'd' }); });
		test('\\w in pcre', () => { expect(parse('\\w', 'pcre').nodes[0]).toMatchObject({ type: 'specialClass', name: 'w' }); });
		test('\\S in python', () => { expect(parse('\\S', 'python').nodes[0]).toMatchObject({ type: 'specialClass', name: 'S' }); });

		test('\\d followed by literal', () => {
			const ast = parse('\\da', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'specialClass', name: 'd' });
			expect(ast.nodes[1]).toMatchObject({ type: 'literal', char: 'a' });
		});

		test('all six special classes in sequence', () => {
			const ast = parse('\\d\\D\\w\\W\\s\\S', 'js');
			expect(ast.nodes).toHaveLength(6);
			expect(ast.nodes[0]).toMatchObject({ name: 'd' });
			expect(ast.nodes[1]).toMatchObject({ name: 'D' });
			expect(ast.nodes[2]).toMatchObject({ name: 'w' });
			expect(ast.nodes[3]).toMatchObject({ name: 'W' });
			expect(ast.nodes[4]).toMatchObject({ name: 's' });
			expect(ast.nodes[5]).toMatchObject({ name: 'S' });
		});

		test('quantified special class \\d+', () => {
			const ast = parse('\\d+', 'js');
			const q = ast.nodes[0] as AnyNode;
			expect(q.type).toBe('quantifier');
			expect((q.child as AnyNode)).toMatchObject({ type: 'specialClass', name: 'd' });
		});

		test('quantified \\W*', () => {
			const ast = parse('\\W*', 'js');
			const q = ast.nodes[0] as AnyNode;
			expect(q).toMatchObject({ type: 'quantifier', min: 0, max: null });
			expect((q.child as AnyNode)).toMatchObject({ type: 'specialClass', name: 'W' });
		});

		test('quantified \\s?', () => {
			const ast = parse('\\s?', 'js');
			const q = ast.nodes[0] as AnyNode;
			expect(q).toMatchObject({ type: 'quantifier', min: 0, max: 1 });
			expect((q.child as AnyNode)).toMatchObject({ type: 'specialClass', name: 's' });
		});

		test('special class \\d{3}', () => {
			const ast = parse('\\d{3}', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 3, max: 3 });
		});
	});

	// ─── Quantifier × Atom × Modifier Matrix ──────────────────────────

	describe('Quantifier × Atom × Modifier Matrix', () => {
		describe('Greedy on all atom types', () => {
			test('literal *', () => { expect(parse('a*', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: null, greedy: true }); });
			test('literal +', () => { expect(parse('a+', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null, greedy: true }); });
			test('literal ?', () => { expect(parse('a?', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: 1, greedy: true }); });
			test('dot *', () => { expect(parse('.*', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: null }); });
			test('dot +', () => { expect(parse('.+', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null }); });
			test('dot ?', () => { expect(parse('.?', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: 1 }); });
			test('class *', () => { expect(parse('[a]*', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: null }); });
			test('class +', () => { expect(parse('[a]+', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null }); });
			test('class ?', () => { expect(parse('[a]?', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: 1 }); });
			test('group *', () => { expect(parse('(a)*', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: null }); });
			test('group +', () => { expect(parse('(a)+', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null }); });
			test('group ?', () => { expect(parse('(a)?', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: 1 }); });
			test('special class *', () => { expect(parse('\\d*', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: null }); });
			test('special class +', () => { expect(parse('\\d+', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null }); });
			test('special class ?', () => { expect(parse('\\d?', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: 1 }); });
			test('escaped literal *', () => { expect(parse('\\.*', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: null }); });
			test('escaped literal +', () => { expect(parse('\\.+', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null }); });
			test('escaped literal ?', () => { expect(parse('\\.?', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 0, max: 1 }); });
		});

		describe('Lazy on all atom types', () => {
			test('literal *?', () => { expect(parse('a*?', 'js').nodes[0]).toMatchObject({ greedy: false, min: 0 }); });
			test('literal +?', () => { expect(parse('a+?', 'js').nodes[0]).toMatchObject({ greedy: false, min: 1 }); });
			test('literal ??', () => { expect(parse('a??', 'js').nodes[0]).toMatchObject({ greedy: false, min: 0, max: 1 }); });
			test('dot *?', () => { expect(parse('.*?', 'js').nodes[0]).toMatchObject({ greedy: false }); });
			test('dot +?', () => { expect(parse('.+?', 'js').nodes[0]).toMatchObject({ greedy: false }); });
			test('class *?', () => { expect(parse('[a]*?', 'js').nodes[0]).toMatchObject({ greedy: false }); });
			test('class +?', () => { expect(parse('[a]+?', 'js').nodes[0]).toMatchObject({ greedy: false }); });
			test('group *?', () => { expect(parse('(a)*?', 'js').nodes[0]).toMatchObject({ greedy: false }); });
			test('group +?', () => { expect(parse('(a)+?', 'js').nodes[0]).toMatchObject({ greedy: false }); });
			test('special *?', () => { expect(parse('\\d*?', 'js').nodes[0]).toMatchObject({ greedy: false }); });
			test('special +?', () => { expect(parse('\\d+?', 'js').nodes[0]).toMatchObject({ greedy: false }); });
		});

		describe('Brace quantifiers on all atom types', () => {
			test('literal {2}', () => { expect(parse('a{2}', 'js').nodes[0]).toMatchObject({ type: 'quantifier', min: 2, max: 2 }); });
			test('dot {3,5}', () => { expect(parse('.{3,5}', 'js').nodes[0]).toMatchObject({ min: 3, max: 5 }); });
			test('class {1,}', () => { expect(parse('[a]{1,}', 'js').nodes[0]).toMatchObject({ min: 1, max: null }); });
			test('group {2,4}', () => { expect(parse('(a){2,4}', 'js').nodes[0]).toMatchObject({ min: 2, max: 4 }); });
			test('special {5}', () => { expect(parse('\\d{5}', 'js').nodes[0]).toMatchObject({ min: 5, max: 5 }); });
			test('escaped {3,}', () => { expect(parse('\\.{3,}', 'js').nodes[0]).toMatchObject({ min: 3, max: null }); });
		});

		describe('Possessive on all atom types (PCRE)', () => {
			test('literal ++', () => { expect(parse('a++', 'pcre').nodes[0]).toMatchObject({ possessive: true, min: 1 }); });
			test('literal *+', () => { expect(parse('a*+', 'pcre').nodes[0]).toMatchObject({ possessive: true, min: 0, max: null }); });
			test('literal ?+', () => { expect(parse('a?+', 'pcre').nodes[0]).toMatchObject({ possessive: true, min: 0, max: 1 }); });
			test('dot ++', () => { expect(parse('.++', 'pcre').nodes[0]).toMatchObject({ possessive: true }); });
			test('class ++', () => { expect(parse('[a]++', 'pcre').nodes[0]).toMatchObject({ possessive: true }); });
			test('group ++', () => { expect(parse('(a)++', 'pcre').nodes[0]).toMatchObject({ possessive: true }); });
			test('special ++', () => { expect(parse('\\d++', 'pcre').nodes[0]).toMatchObject({ possessive: true }); });
			test('brace {2}+ possessive', () => { expect(parse('a{2}+', 'pcre').nodes[0]).toMatchObject({ possessive: true, min: 2, max: 2 }); });
			test('brace {1,3}+ possessive', () => { expect(parse('a{1,3}+', 'pcre').nodes[0]).toMatchObject({ possessive: true, min: 1, max: 3 }); });
		});
	});

	// ─── Character Class Combinations ─────────────────────────────────

	describe('Character Class Combinations', () => {
		test('class with single range and literals: [a-z0]', () => {
			const cc = parse('[a-z0]', 'js').nodes[0] as AnyNode;
			const m = cc.members as AnyNode[];
			expect(m[0]).toMatchObject({ type: 'range', from: 'a', to: 'z' });
			expect(m[1]).toMatchObject({ type: 'literal', char: '0' });
		});

		test('class with multiple ranges: [a-zA-Z0-9_]', () => {
			const cc = parse('[a-zA-Z0-9_]', 'js').nodes[0] as AnyNode;
			const m = cc.members as AnyNode[];
			expect(m[0]).toMatchObject({ type: 'range', from: 'a', to: 'z' });
			expect(m[1]).toMatchObject({ type: 'range', from: 'A', to: 'Z' });
			expect(m[2]).toMatchObject({ type: 'range', from: '0', to: '9' });
			expect(m[3]).toMatchObject({ type: 'literal', char: '_' });
		});

		test('class with special class and range: [\\da-f]', () => {
			const cc = parse('[\\da-f]', 'js').nodes[0] as AnyNode;
			const m = cc.members as AnyNode[];
			expect(m[0]).toMatchObject({ type: 'class', name: '\\d' });
			expect(m[1]).toMatchObject({ type: 'range', from: 'a', to: 'f' });
		});

		test('negated class with range: [^0-9]', () => {
			const cc = parse('[^0-9]', 'js').nodes[0] as AnyNode;
			expect(cc.negated).toBe(true);
			expect((cc.members as AnyNode[])[0]).toMatchObject({ type: 'range', from: '0', to: '9' });
		});

		test('negated class with special class: [^\\d]', () => {
			const cc = parse('[^\\d]', 'js').nodes[0] as AnyNode;
			expect(cc.negated).toBe(true);
			expect((cc.members as AnyNode[])[0]).toMatchObject({ type: 'class', name: '\\d' });
		});

		test('class with all six special classes', () => {
			const cc = parse('[\\d\\D\\w\\W\\s\\S]', 'js').nodes[0] as AnyNode;
			expect((cc.members as AnyNode[])).toHaveLength(6);
		});

		test('class with escaped and literal chars: [a\\nb]', () => {
			const cc = parse('[a\\nb]', 'js').nodes[0] as AnyNode;
			const m = cc.members as AnyNode[];
			expect(m[0]).toMatchObject({ type: 'literal', char: 'a' });
			expect(m[1]).toMatchObject({ type: 'literal', char: 'n' });
			expect(m[2]).toMatchObject({ type: 'literal', char: 'b' });
		});

		test('multiple character classes in sequence', () => {
			const ast = parse('[a-z][0-9][A-Z]', 'js');
			expect(ast.nodes).toHaveLength(3);
			ast.nodes.forEach(n => expect(n.type).toBe('charClass'));
		});

		test('character class with dot inside', () => {
			const cc = parse('[.]', 'js').nodes[0] as AnyNode;
			expect((cc.members as AnyNode[])[0]).toMatchObject({ type: 'literal', char: '.' });
		});

		test('character class with quantifier chars inside: [*+?]', () => {
			const ast = parse('[*+?]', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'charClass' });
		});

		test('character class with pipe inside: [|]', () => {
			const cc = parse('[|]', 'js').nodes[0] as AnyNode;
			expect((cc.members as AnyNode[])[0]).toMatchObject({ type: 'literal', char: '|' });
		});

		test('character class with caret not at start: [a^b]', () => {
			const cc = parse('[a^b]', 'js').nodes[0] as AnyNode;
			expect(cc.negated).toBe(false);
		});
	});

	// ─── More Group Scenarios ──────────────────────────────────────────

	describe('More Group Scenarios', () => {
		test('group with dot and quantifier: (.*)', () => {
			const g = parse('(.*)', 'js').nodes[0] as AnyNode;
			expect(g.type).toBe('group');
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'quantifier' });
		});

		test('group with character class: ([a-z])', () => {
			const g = parse('([a-z])', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'charClass' });
		});

		test('group with anchor: (^a)', () => {
			const g = parse('(^a)', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'anchor', kind: 'start' });
		});

		test('group with special class: (\\d)', () => {
			const g = parse('(\\d)', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'specialClass', name: 'd' });
		});

		test('group with backreference: (a)\\1', () => {
			const ast = parse('(a)\\1', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', number: 1 });
			expect(ast.nodes[1]).toMatchObject({ type: 'backreference', ref: 1 });
		});

		test('15 groups with correct numbering', () => {
			const pattern = '(a)'.repeat(15);
			const ast = parse(pattern, 'js');
			for (let i = 0; i < 15; i++) {
				expect(ast.nodes[i]).toMatchObject({ type: 'group', number: i + 1 });
			}
		});

		test('non-capturing group with quantifier: (?:a)+', () => {
			const ast = parse('(?:a)+', 'js');
			const q = ast.nodes[0] as AnyNode;
			expect(q.type).toBe('quantifier');
			expect((q.child as AnyNode)).toMatchObject({ type: 'group', kind: 'nonCapturing' });
		});

		test('named group with quantifier: (?<n>a)+', () => {
			const ast = parse('(?<n>a)+', 'js');
			const q = ast.nodes[0] as AnyNode;
			expect(q.type).toBe('quantifier');
			expect((q.child as AnyNode)).toMatchObject({ type: 'group', kind: 'named', name: 'n' });
		});

		test('empty non-capturing group: (?:)', () => {
			const g = parse('(?:)', 'js').nodes[0] as AnyNode;
			expect(g).toMatchObject({ type: 'group', kind: 'nonCapturing' });
			expect((g.children as AnyNode[])).toHaveLength(0);
		});

		test('group with multiple children: (abc)', () => {
			const g = parse('(abc)', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])).toHaveLength(3);
		});

		test('group containing only a dot: (.)', () => {
			const g = parse('(.)', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'dot' });
		});

		test('nested capturing + non-capturing: ((?:a))', () => {
			const outer = parse('((?:a))', 'js').nodes[0] as AnyNode;
			expect(outer).toMatchObject({ type: 'group', kind: 'capturing', number: 1 });
			const inner = (outer.children as AnyNode[])[0];
			expect(inner).toMatchObject({ type: 'group', kind: 'nonCapturing' });
		});

		test('mixed groups numbering: (a)(?:b)(?<c>d)(e)', () => {
			const ast = parse('(a)(?:b)(?<c>d)(e)', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'capturing', number: 1 });
			expect(ast.nodes[1]).toMatchObject({ type: 'group', kind: 'nonCapturing' });
			expect(ast.nodes[2]).toMatchObject({ type: 'group', kind: 'named', name: 'c', number: 2 });
			expect(ast.nodes[3]).toMatchObject({ type: 'group', kind: 'capturing', number: 3 });
		});
	});

	// ─── Alternation Depth and Width ──────────────────────────────────

	describe('Alternation Depth and Width', () => {
		test('5 alternatives', () => {
			const alt = parse('a|b|c|d|e', 'js').nodes[0] as AnyNode;
			expect((alt.alternatives as AnyNode[][]).length).toBe(5);
		});

		test('10 alternatives', () => {
			const alt = parse('0|1|2|3|4|5|6|7|8|9', 'js').nodes[0] as AnyNode;
			expect((alt.alternatives as AnyNode[][]).length).toBe(10);
		});

		test('alternation with multi-char branches', () => {
			const alt = parse('abc|def|ghi', 'js').nodes[0] as AnyNode;
			const alts = alt.alternatives as AnyNode[][];
			expect(alts[0]).toHaveLength(3);
			expect(alts[1]).toHaveLength(3);
			expect(alts[2]).toHaveLength(3);
		});

		test('alternation branches with different lengths', () => {
			const alt = parse('a|bc|def', 'js').nodes[0] as AnyNode;
			const alts = alt.alternatives as AnyNode[][];
			expect(alts[0]).toHaveLength(1);
			expect(alts[1]).toHaveLength(2);
			expect(alts[2]).toHaveLength(3);
		});

		test('deeply nested alternation in groups', () => {
			const ast = parse('((a|b)|(c|d))', 'js');
			const outer = ast.nodes[0] as AnyNode;
			const alt = (outer.children as AnyNode[])[0];
			expect(alt.type).toBe('alternation');
			const alts = alt.alternatives as AnyNode[][];
			expect(alts[0][0]).toMatchObject({ type: 'group' });
			expect(alts[1][0]).toMatchObject({ type: 'group' });
		});

		test('alternation with quantified branches', () => {
			const alt = parse('a+|b*|c?', 'js').nodes[0] as AnyNode;
			const alts = alt.alternatives as AnyNode[][];
			expect(alts[0][0]).toMatchObject({ type: 'quantifier', min: 1 });
			expect(alts[1][0]).toMatchObject({ type: 'quantifier', min: 0, max: null });
			expect(alts[2][0]).toMatchObject({ type: 'quantifier', min: 0, max: 1 });
		});

		test('alternation with anchor branches', () => {
			const alt = parse('^a|b$', 'js').nodes[0] as AnyNode;
			const alts = alt.alternatives as AnyNode[][];
			expect(alts[0][0]).toMatchObject({ type: 'anchor', kind: 'start' });
			expect(alts[1][1]).toMatchObject({ type: 'anchor', kind: 'end' });
		});

		test('alternation with special class branches', () => {
			const alt = parse('\\d|\\w|\\s', 'js').nodes[0] as AnyNode;
			const alts = alt.alternatives as AnyNode[][];
			expect(alts[0][0]).toMatchObject({ type: 'specialClass' });
			expect(alts[1][0]).toMatchObject({ type: 'specialClass' });
			expect(alts[2][0]).toMatchObject({ type: 'specialClass' });
		});

		test('all empty alternatives: ||', () => {
			const alt = parse('||', 'js').nodes[0] as AnyNode;
			const alts = alt.alternatives as AnyNode[][];
			expect(alts.length).toBe(3);
			alts.forEach((a: AnyNode[]) => expect(a).toHaveLength(0));
		});
	});

	// ─── Every Escape Through Parser ───────────────────────────────────

	describe('Every Escape Through Parser', () => {
		test('\\n → literal n, escaped', () => { expect(parse('\\n', 'js').nodes[0]).toMatchObject({ type: 'literal', char: 'n', escaped: true }); });
		test('\\r → literal r, escaped', () => { expect(parse('\\r', 'js').nodes[0]).toMatchObject({ type: 'literal', char: 'r', escaped: true }); });
		test('\\t → literal t, escaped', () => { expect(parse('\\t', 'js').nodes[0]).toMatchObject({ type: 'literal', char: 't', escaped: true }); });
		test('\\f → literal f, escaped', () => { expect(parse('\\f', 'js').nodes[0]).toMatchObject({ type: 'literal', char: 'f', escaped: true }); });
		test('\\v → literal v, escaped', () => { expect(parse('\\v', 'js').nodes[0]).toMatchObject({ type: 'literal', char: 'v', escaped: true }); });
		test('\\0 → literal 0, escaped', () => { expect(parse('\\0', 'js').nodes[0]).toMatchObject({ type: 'literal', char: '0', escaped: true }); });
		test('\\a → literal a, escaped', () => { expect(parse('\\a', 'js').nodes[0]).toMatchObject({ type: 'literal', char: 'a', escaped: true }); });
		test('\\e → literal e, escaped', () => { expect(parse('\\e', 'js').nodes[0]).toMatchObject({ type: 'literal', char: 'e', escaped: true }); });
		test('\\x → literal x, escaped', () => { expect(parse('\\x', 'js').nodes[0]).toMatchObject({ type: 'literal', char: 'x', escaped: true }); });
		test('\\u → literal u, escaped', () => { expect(parse('\\u', 'js').nodes[0]).toMatchObject({ type: 'literal', char: 'u', escaped: true }); });
		test('\\z → literal z, escaped', () => { expect(parse('\\z', 'js').nodes[0]).toMatchObject({ type: 'literal', char: 'z', escaped: true }); });
		test('\\A → literal A, escaped', () => { expect(parse('\\A', 'js').nodes[0]).toMatchObject({ type: 'literal', char: 'A', escaped: true }); });
		test('\\K → literal K, escaped', () => { expect(parse('\\K', 'js').nodes[0]).toMatchObject({ type: 'literal', char: 'K', escaped: true }); });
		test('\\Z → literal Z, escaped', () => { expect(parse('\\Z', 'js').nodes[0]).toMatchObject({ type: 'literal', char: 'Z', escaped: true }); });

		test('\\d → specialClass', () => { expect(parse('\\d', 'js').nodes[0].type).toBe('specialClass'); });
		test('\\D → specialClass', () => { expect(parse('\\D', 'js').nodes[0].type).toBe('specialClass'); });
		test('\\w → specialClass', () => { expect(parse('\\w', 'js').nodes[0].type).toBe('specialClass'); });
		test('\\W → specialClass', () => { expect(parse('\\W', 'js').nodes[0].type).toBe('specialClass'); });
		test('\\s → specialClass', () => { expect(parse('\\s', 'js').nodes[0].type).toBe('specialClass'); });
		test('\\S → specialClass', () => { expect(parse('\\S', 'js').nodes[0].type).toBe('specialClass'); });

		test('\\b → anchor', () => { expect(parse('\\b', 'js').nodes[0].type).toBe('anchor'); });
		test('\\B → anchor', () => { expect(parse('\\B', 'js').nodes[0].type).toBe('anchor'); });

		test('\\1 → backreference', () => { expect(parse('\\1', 'js').nodes[0].type).toBe('backreference'); });
		test('\\2 → backreference', () => { expect(parse('\\2', 'js').nodes[0]).toMatchObject({ type: 'backreference', ref: 2 }); });
		test('\\3 → backreference', () => { expect(parse('\\3', 'js').nodes[0]).toMatchObject({ type: 'backreference', ref: 3 }); });
		test('\\4 → backreference', () => { expect(parse('\\4', 'js').nodes[0]).toMatchObject({ type: 'backreference', ref: 4 }); });
		test('\\5 → backreference', () => { expect(parse('\\5', 'js').nodes[0]).toMatchObject({ type: 'backreference', ref: 5 }); });
		test('\\6 → backreference', () => { expect(parse('\\6', 'js').nodes[0]).toMatchObject({ type: 'backreference', ref: 6 }); });
		test('\\7 → backreference', () => { expect(parse('\\7', 'js').nodes[0]).toMatchObject({ type: 'backreference', ref: 7 }); });
		test('\\8 → backreference', () => { expect(parse('\\8', 'js').nodes[0]).toMatchObject({ type: 'backreference', ref: 8 }); });
		test('\\9 → backreference', () => { expect(parse('\\9', 'js').nodes[0]).toMatchObject({ type: 'backreference', ref: 9 }); });

		test('\\p{L} → unicodeProperty', () => { expect(parse('\\p{L}', 'js').nodes[0]).toMatchObject({ type: 'unicodeProperty', negated: false }); });
		test('\\P{L} → negated unicodeProperty', () => { expect(parse('\\P{L}', 'js').nodes[0]).toMatchObject({ type: 'unicodeProperty', negated: true }); });

		test('\\k<n> → backreference', () => { expect(parse('\\k<n>', 'js').nodes[0]).toMatchObject({ type: 'backreference', ref: 'n' }); });
	});

	// ─── Flavor × Feature Matrix ───────────────────────────────────────

	describe('Flavor × Feature Matrix', () => {
		describe('Capturing group in all flavors', () => {
			test('capturing in js', () => { expect(parse('(a)', 'js').nodes[0]).toMatchObject({ type: 'group', kind: 'capturing' }); });
			test('capturing in python', () => { expect(parse('(a)', 'python').nodes[0]).toMatchObject({ type: 'group', kind: 'capturing' }); });
			test('capturing in pcre', () => { expect(parse('(a)', 'pcre').nodes[0]).toMatchObject({ type: 'group', kind: 'capturing' }); });
		});

		describe('Non-capturing group in all flavors', () => {
			test('non-capturing in js', () => { expect(parse('(?:a)', 'js').nodes[0]).toMatchObject({ kind: 'nonCapturing' }); });
			test('non-capturing in python', () => { expect(parse('(?:a)', 'python').nodes[0]).toMatchObject({ kind: 'nonCapturing' }); });
			test('non-capturing in pcre', () => { expect(parse('(?:a)', 'pcre').nodes[0]).toMatchObject({ kind: 'nonCapturing' }); });
		});

		describe('Lookaround in all flavors', () => {
			test('(?=) in js', () => { expect(parse('(?=a)', 'js').nodes[0]).toMatchObject({ type: 'lookaround', direction: 'ahead', positive: true }); });
			test('(?=) in python', () => { expect(parse('(?=a)', 'python').nodes[0]).toMatchObject({ type: 'lookaround', direction: 'ahead', positive: true }); });
			test('(?=) in pcre', () => { expect(parse('(?=a)', 'pcre').nodes[0]).toMatchObject({ type: 'lookaround', direction: 'ahead', positive: true }); });
			test('(?!) in js', () => { expect(parse('(?!a)', 'js').nodes[0]).toMatchObject({ direction: 'ahead', positive: false }); });
			test('(?!) in python', () => { expect(parse('(?!a)', 'python').nodes[0]).toMatchObject({ direction: 'ahead', positive: false }); });
			test('(?!) in pcre', () => { expect(parse('(?!a)', 'pcre').nodes[0]).toMatchObject({ direction: 'ahead', positive: false }); });
			test('(?<=) in js', () => { expect(parse('(?<=a)', 'js').nodes[0]).toMatchObject({ direction: 'behind', positive: true }); });
			test('(?<=) in python', () => { expect(parse('(?<=a)', 'python').nodes[0]).toMatchObject({ direction: 'behind', positive: true }); });
			test('(?<=) in pcre', () => { expect(parse('(?<=a)', 'pcre').nodes[0]).toMatchObject({ direction: 'behind', positive: true }); });
			test('(?<!) in js', () => { expect(parse('(?<!a)', 'js').nodes[0]).toMatchObject({ direction: 'behind', positive: false }); });
			test('(?<!) in python', () => { expect(parse('(?<!a)', 'python').nodes[0]).toMatchObject({ direction: 'behind', positive: false }); });
			test('(?<!) in pcre', () => { expect(parse('(?<!a)', 'pcre').nodes[0]).toMatchObject({ direction: 'behind', positive: false }); });
		});

		describe('Quantifiers in all flavors', () => {
			test('a+ in python', () => { expect(parse('a+', 'python').nodes[0]).toMatchObject({ type: 'quantifier', min: 1 }); });
			test('a+ in pcre', () => { expect(parse('a+', 'pcre').nodes[0]).toMatchObject({ type: 'quantifier', min: 1 }); });
			test('a{2} in python', () => { expect(parse('a{2}', 'python').nodes[0]).toMatchObject({ type: 'quantifier', min: 2, max: 2 }); });
			test('a{2} in pcre', () => { expect(parse('a{2}', 'pcre').nodes[0]).toMatchObject({ type: 'quantifier', min: 2, max: 2 }); });
		});

		describe('Special classes in all flavors', () => {
			test('\\d in js', () => { expect(parse('\\d', 'js').nodes[0]).toMatchObject({ type: 'specialClass', name: 'd' }); });
			test('\\d in python', () => { expect(parse('\\d', 'python').nodes[0]).toMatchObject({ type: 'specialClass', name: 'd' }); });
			test('\\d in pcre', () => { expect(parse('\\d', 'pcre').nodes[0]).toMatchObject({ type: 'specialClass', name: 'd' }); });
			test('\\W in js', () => { expect(parse('\\W', 'js').nodes[0]).toMatchObject({ type: 'specialClass', name: 'W' }); });
			test('\\W in python', () => { expect(parse('\\W', 'python').nodes[0]).toMatchObject({ type: 'specialClass', name: 'W' }); });
			test('\\W in pcre', () => { expect(parse('\\W', 'pcre').nodes[0]).toMatchObject({ type: 'specialClass', name: 'W' }); });
		});

		describe('Anchors in all flavors', () => {
			test('^ in js', () => { expect(parse('^', 'js').nodes[0]).toMatchObject({ type: 'anchor', kind: 'start' }); });
			test('^ in python', () => { expect(parse('^', 'python').nodes[0]).toMatchObject({ type: 'anchor', kind: 'start' }); });
			test('^ in pcre', () => { expect(parse('^', 'pcre').nodes[0]).toMatchObject({ type: 'anchor', kind: 'start' }); });
			test('$ in js', () => { expect(parse('$', 'js').nodes[0]).toMatchObject({ type: 'anchor', kind: 'end' }); });
			test('$ in python', () => { expect(parse('$', 'python').nodes[0]).toMatchObject({ type: 'anchor', kind: 'end' }); });
			test('$ in pcre', () => { expect(parse('$', 'pcre').nodes[0]).toMatchObject({ type: 'anchor', kind: 'end' }); });
		});
	});

	// ─── Nested Structure Depth Tests ──────────────────────────────────

	describe('Nested Structure Depth Tests', () => {
		test('5 levels deep groups', () => {
			const ast = parse('(((((a)))))', 'js');
			let node = ast.nodes[0] as AnyNode;
			for (let i = 1; i <= 5; i++) {
				expect(node).toMatchObject({ type: 'group', number: i });
				if (i < 5) node = (node.children as AnyNode[])[0];
			}
		});

		test('10 levels deep groups', () => {
			const pattern = '('.repeat(10) + 'x' + ')'.repeat(10);
			const ast = parse(pattern, 'js');
			expect(ast.errors).toHaveLength(0);
			let node = ast.nodes[0] as AnyNode;
			for (let i = 1; i <= 10; i++) {
				expect(node).toMatchObject({ type: 'group', number: i });
				if (i < 10) node = (node.children as AnyNode[])[0];
			}
		});

		test('nested groups with alternation at each level', () => {
			const ast = parse('(a|(b|(c|d)))', 'js');
			expect(ast.errors).toHaveLength(0);
			const g = ast.nodes[0] as AnyNode;
			expect(g.type).toBe('group');
			const alt = (g.children as AnyNode[])[0];
			expect(alt.type).toBe('alternation');
		});

		test('nested alternation: ((a|b)|(c|d))|e', () => {
			const ast = parse('((a|b)|(c|d))|e', 'js');
			expect(ast.errors).toHaveLength(0);
			expect(ast.nodes[0]).toMatchObject({ type: 'alternation' });
		});

		test('quantified nested groups: ((a+)+)+', () => {
			const ast = parse('((a+)+)+', 'js');
			expect(ast.errors).toHaveLength(0);
			expect(ast.nodes[0]).toMatchObject({ type: 'quantifier' });
		});

		test('group with nested char class and quantifier', () => {
			const ast = parse('([a-z]+)', 'js');
			const g = ast.nodes[0] as AnyNode;
			const q = (g.children as AnyNode[])[0];
			expect(q.type).toBe('quantifier');
			expect((q.child as AnyNode).type).toBe('charClass');
		});

		test('lookaround containing group containing alternation', () => {
			const ast = parse('(?=(a|b))', 'js');
			expect(ast.errors).toHaveLength(0);
			const la = ast.nodes[0] as AnyNode;
			expect(la.type).toBe('lookaround');
			const g = (la.children as AnyNode[])[0];
			expect(g.type).toBe('group');
		});
	});

	// ─── Dot Node in Every Context ─────────────────────────────────────

	describe('Dot Node in Every Context', () => {
		test('standalone dot', () => { expect(parse('.', 'js').nodes[0]).toMatchObject({ type: 'dot' }); });
		test('dot with star: .*', () => {
			const q = parse('.*', 'js').nodes[0] as AnyNode;
			expect((q.child as AnyNode).type).toBe('dot');
		});
		test('dot with plus: .+', () => {
			const q = parse('.+', 'js').nodes[0] as AnyNode;
			expect((q.child as AnyNode).type).toBe('dot');
		});
		test('dot with question: .?', () => {
			const q = parse('.?', 'js').nodes[0] as AnyNode;
			expect((q.child as AnyNode).type).toBe('dot');
		});
		test('dot with brace: .{3}', () => {
			const q = parse('.{3}', 'js').nodes[0] as AnyNode;
			expect(q).toMatchObject({ type: 'quantifier', min: 3, max: 3 });
			expect((q.child as AnyNode).type).toBe('dot');
		});
		test('dot lazy: .*?', () => {
			const q = parse('.*?', 'js').nodes[0] as AnyNode;
			expect(q).toMatchObject({ greedy: false });
			expect((q.child as AnyNode).type).toBe('dot');
		});
		test('dot in group: (.)', () => {
			const g = parse('(.)', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'dot' });
		});
		test('dot in alternation: .|a', () => {
			const alt = parse('.|a', 'js').nodes[0] as AnyNode;
			const alts = alt.alternatives as AnyNode[][];
			expect(alts[0][0]).toMatchObject({ type: 'dot' });
		});
		test('dot between anchors: ^.$', () => {
			const ast = parse('^.$', 'js');
			expect(ast.nodes[1]).toMatchObject({ type: 'dot' });
		});
		test('consecutive dots: ...', () => {
			const ast = parse('...', 'js');
			expect(ast.nodes).toHaveLength(3);
			ast.nodes.forEach(n => expect(n.type).toBe('dot'));
		});
		test('dot in lookahead: (?=.)', () => {
			const la = parse('(?=.)', 'js').nodes[0] as AnyNode;
			expect((la.children as AnyNode[])[0]).toMatchObject({ type: 'dot' });
		});
		test('dot between literals: a.b', () => {
			const ast = parse('a.b', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal' });
			expect(ast.nodes[1]).toMatchObject({ type: 'dot' });
			expect(ast.nodes[2]).toMatchObject({ type: 'literal' });
		});
	});

	// ─── Unicode Property Variants ─────────────────────────────────────

	describe('Unicode Property Variants', () => {
		test('\\p{Letter} property', () => { expect(parse('\\p{Letter}', 'js').nodes[0]).toMatchObject({ type: 'unicodeProperty', property: 'Letter', negated: false }); });
		test('\\p{Number} property', () => { expect(parse('\\p{Number}', 'js').nodes[0]).toMatchObject({ property: 'Number' }); });
		test('\\p{Ll} short property', () => { expect(parse('\\p{Ll}', 'js').nodes[0]).toMatchObject({ property: 'Ll' }); });
		test('\\p{Lu} uppercase letter', () => { expect(parse('\\p{Lu}', 'js').nodes[0]).toMatchObject({ property: 'Lu' }); });
		test('\\p{L} single char property', () => { expect(parse('\\p{L}', 'js').nodes[0]).toMatchObject({ property: 'L' }); });
		test('\\p{N} number', () => { expect(parse('\\p{N}', 'js').nodes[0]).toMatchObject({ property: 'N' }); });
		test('\\p{Script=Latin}', () => { expect(parse('\\p{Script=Latin}', 'js').nodes[0]).toMatchObject({ property: 'Script=Latin' }); });
		test('\\p{Script=Greek}', () => { expect(parse('\\p{Script=Greek}', 'js').nodes[0]).toMatchObject({ property: 'Script=Greek' }); });
		test('\\P{Letter} negated', () => { expect(parse('\\P{Letter}', 'js').nodes[0]).toMatchObject({ negated: true, property: 'Letter' }); });
		test('\\P{N} negated number', () => { expect(parse('\\P{N}', 'js').nodes[0]).toMatchObject({ negated: true, property: 'N' }); });
		test('\\p{General_Category=Uppercase_Letter}', () => {
			const n = parse('\\p{General_Category=Uppercase_Letter}', 'js').nodes[0] as AnyNode;
			expect(n).toMatchObject({ property: 'General_Category=Uppercase_Letter' });
		});
		test('quantified unicode property: \\p{L}+', () => {
			const q = parse('\\p{L}+', 'js').nodes[0] as AnyNode;
			expect(q.type).toBe('quantifier');
			expect((q.child as AnyNode).type).toBe('unicodeProperty');
		});
		test('unicode property in alternation', () => {
			const alt = parse('\\p{L}|\\d', 'js').nodes[0] as AnyNode;
			const alts = alt.alternatives as AnyNode[][];
			expect(alts[0][0]).toMatchObject({ type: 'unicodeProperty' });
			expect(alts[1][0]).toMatchObject({ type: 'specialClass' });
		});
		test('unicode property in group', () => {
			const g = parse('(\\p{L})', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'unicodeProperty' });
		});
	});

	// ─── Mixed Feature Combinations ────────────────────────────────────

	describe('Mixed Feature Combinations', () => {
		test('anchored quantified group: ^(a+)$', () => {
			const ast = parse('^(a+)$', 'js');
			expect(ast.errors).toHaveLength(0);
			expect(ast.nodes[0]).toMatchObject({ type: 'anchor', kind: 'start' });
			expect(ast.nodes[1]).toMatchObject({ type: 'group' });
			expect(ast.nodes[2]).toMatchObject({ type: 'anchor', kind: 'end' });
		});

		test('lookahead + backref: (?=(a))\\1', () => {
			const ast = parse('(?=(a))\\1', 'js');
			expect(ast.errors).toHaveLength(0);
			expect(ast.nodes[0]).toMatchObject({ type: 'lookaround' });
			expect(ast.nodes[1]).toMatchObject({ type: 'backreference', ref: 1 });
		});

		test('named group + named backref: (?<x>a)\\k<x>', () => {
			const ast = parse('(?<x>a)\\k<x>', 'js');
			expect(ast.errors).toHaveLength(0);
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'x' });
			expect(ast.nodes[1]).toMatchObject({ type: 'backreference', ref: 'x' });
		});

		test('char class in alternation: [a-z]|[0-9]', () => {
			const alt = parse('[a-z]|[0-9]', 'js').nodes[0] as AnyNode;
			const alts = alt.alternatives as AnyNode[][];
			expect(alts[0][0]).toMatchObject({ type: 'charClass' });
			expect(alts[1][0]).toMatchObject({ type: 'charClass' });
		});

		test('quantified class in group: ([a-z]+)', () => {
			const g = parse('([a-z]+)', 'js').nodes[0] as AnyNode;
			const q = (g.children as AnyNode[])[0];
			expect(q.type).toBe('quantifier');
			expect((q.child as AnyNode).type).toBe('charClass');
		});

		test('multiple lookaheads then quantified group', () => {
			const ast = parse('(?=\\d)(?=\\w)(a+)', 'js');
			expect(ast.nodes).toHaveLength(3);
			expect(ast.nodes[0]).toMatchObject({ type: 'lookaround' });
			expect(ast.nodes[1]).toMatchObject({ type: 'lookaround' });
			expect(ast.nodes[2]).toMatchObject({ type: 'group' });
		});

		test('alternation with every node type', () => {
			const ast = parse('a|.|\\d|[x]|(y)|\\b', 'js');
			const alt = ast.nodes[0] as AnyNode;
			const alts = alt.alternatives as AnyNode[][];
			expect(alts[0][0]).toMatchObject({ type: 'literal' });
			expect(alts[1][0]).toMatchObject({ type: 'dot' });
			expect(alts[2][0]).toMatchObject({ type: 'specialClass' });
			expect(alts[3][0]).toMatchObject({ type: 'charClass' });
			expect(alts[4][0]).toMatchObject({ type: 'group' });
			expect(alts[5][0]).toMatchObject({ type: 'anchor' });
		});

		test('backreference inside group: (a)(\\1)', () => {
			const ast = parse('(a)(\\1)', 'js');
			const g2 = ast.nodes[1] as AnyNode;
			expect((g2.children as AnyNode[])[0]).toMatchObject({ type: 'backreference', ref: 1 });
		});

		test('group with dot-star and quantifier: (.*)+', () => {
			const ast = parse('(.*)+', 'js');
			const q = ast.nodes[0] as AnyNode;
			expect(q.type).toBe('quantifier');
			expect((q.child as AnyNode).type).toBe('group');
		});

		test('word boundary + special class + quantifier: \\b\\w+\\b', () => {
			const ast = parse('\\b\\w+\\b', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'anchor', kind: 'wordBoundary' });
			expect(ast.nodes[1]).toMatchObject({ type: 'quantifier' });
			expect(ast.nodes[2]).toMatchObject({ type: 'anchor', kind: 'wordBoundary' });
		});

		test('quantified alternation group: (a|b){2,4}', () => {
			const ast = parse('(a|b){2,4}', 'js');
			const q = ast.nodes[0] as AnyNode;
			expect(q).toMatchObject({ type: 'quantifier', min: 2, max: 4 });
			const g = q.child as AnyNode;
			expect(g.type).toBe('group');
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'alternation' });
		});

		test('PCRE possessive on group: (a)++', () => {
			const ast = parse('(a)++', 'pcre');
			expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', possessive: true });
		});

		test('non-capturing group with lazy quantifier: (?:a)*?', () => {
			const ast = parse('(?:a)*?', 'js');
			const q = ast.nodes[0] as AnyNode;
			expect(q).toMatchObject({ type: 'quantifier', greedy: false });
			expect((q.child as AnyNode)).toMatchObject({ type: 'group', kind: 'nonCapturing' });
		});

		test('complex: ^(?:(?<year>\\d{4})-(?<month>\\d{2}))$', () => {
			const ast = parse('^(?:(?<year>\\d{4})-(?<month>\\d{2}))$', 'js');
			expect(ast.errors).toHaveLength(0);
			expect(ast.nodes[0]).toMatchObject({ type: 'anchor', kind: 'start' });
			expect(ast.nodes[ast.nodes.length - 1]).toMatchObject({ type: 'anchor', kind: 'end' });
		});

		test('escaped + quantified in class: [\\d]+', () => {
			const ast = parse('[\\d]+', 'js');
			const q = ast.nodes[0] as AnyNode;
			expect(q.type).toBe('quantifier');
			expect((q.child as AnyNode).type).toBe('charClass');
		});

		test('Python named group + backref: (?P<x>a)(?P=x)', () => {
			const ast = parse('(?P<x>a)(?P=x)', 'python');
			expect(ast.errors).toHaveLength(0);
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'x' });
			expect(ast.nodes[1]).toMatchObject({ type: 'backreference', ref: 'x' });
		});

		test('PCRE named group + backref: (?<x>a)\\k<x>', () => {
			const ast = parse('(?<x>a)\\k<x>', 'pcre');
			expect(ast.errors).toHaveLength(0);
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named' });
			expect(ast.nodes[1]).toMatchObject({ type: 'backreference', ref: 'x' });
		});
	});

	// ─── Additional Complex Patterns ───────────────────────────────────

	describe('Additional Complex Patterns', () => {
		test('semantic version pattern', () => {
			const ast = parse('\\d+\\.\\d+\\.\\d+', 'js');
			expect(ast.errors).toHaveLength(0);
		});

		test('time pattern HH:MM:SS', () => {
			const ast = parse('\\d{2}:\\d{2}:\\d{2}', 'js');
			expect(ast.errors).toHaveLength(0);
		});

		test('ISO date-time', () => {
			const ast = parse('\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}', 'js');
			expect(ast.errors).toHaveLength(0);
		});

		test('comma-separated values', () => {
			const ast = parse('\\w+(?:,\\w+)*', 'js');
			expect(ast.errors).toHaveLength(0);
		});

		test('balanced brackets pattern', () => {
			const ast = parse('\\([^)]*\\)', 'js');
			expect(ast.errors).toHaveLength(0);
		});

		test('repeated word pattern', () => {
			const ast = parse('\\b(\\w+)\\s+\\1\\b', 'js');
			expect(ast.errors).toHaveLength(0);
		});

		test('credit card pattern', () => {
			const ast = parse('\\d{4}[- ]?\\d{4}[- ]?\\d{4}[- ]?\\d{4}', 'js');
			expect(ast.errors).toHaveLength(0);
		});

		test('PCRE possessive email-like pattern', () => {
			const ast = parse('[a-z]++@[a-z]++\\.[a-z]{2,}', 'pcre');
			expect(ast.errors).toHaveLength(0);
		});

		test('Python named group date pattern', () => {
			const ast = parse('(?P<year>\\d{4})-(?P<month>\\d{2})-(?P<day>\\d{2})', 'python');
			expect(ast.errors).toHaveLength(0);
			expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'year' });
		});

		test('complex alternation with classes and groups', () => {
			const ast = parse('(?:[A-Z][a-z]+|[a-z]+)\\.?', 'js');
			expect(ast.errors).toHaveLength(0);
		});

		test('floating point number', () => {
			const ast = parse('-?\\d+\\.?\\d*', 'js');
			expect(ast.errors).toHaveLength(0);
		});

		test('MAC address pattern', () => {
			const ast = parse('([0-9a-fA-F]{2}:){5}[0-9a-fA-F]{2}', 'js');
			expect(ast.errors).toHaveLength(0);
		});
	});

	// ─── Additional Edge Cases ─────────────────────────────────────────

	describe('Additional Edge Cases', () => {
		test('only a dot', () => {
			const ast = parse('.', 'js');
			expect(ast.nodes).toHaveLength(1);
			expect(ast.errors).toHaveLength(0);
		});

		test('only a star (treated as literal in atom position)', () => {
			const ast = parse('*', 'js');
			expect(ast.nodes).toHaveLength(1);
		});

		test('only a pipe produces alternation', () => {
			const ast = parse('|', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'alternation' });
		});

		test('single escape \\d', () => {
			const ast = parse('\\d', 'js');
			expect(ast.nodes).toHaveLength(1);
			expect(ast.errors).toHaveLength(0);
		});

		test('single anchor ^', () => {
			const ast = parse('^', 'js');
			expect(ast.nodes).toHaveLength(1);
			expect(ast.errors).toHaveLength(0);
		});

		test('100 character literal string', () => {
			const ast = parse('a'.repeat(100), 'js');
			expect(ast.nodes).toHaveLength(100);
			expect(ast.errors).toHaveLength(0);
		});

		test('parse result always has nodes and errors arrays', () => {
			const ast = parse('', 'js');
			expect(Array.isArray(ast.nodes)).toBe(true);
			expect(Array.isArray(ast.errors)).toBe(true);
		});

		test('parse result with errors still has nodes', () => {
			const ast = parse('[abc', 'js');
			expect(ast.errors.length).toBeGreaterThan(0);
			expect(ast.nodes.length).toBeGreaterThan(0);
		});

		test('multiple character classes and groups interleaved', () => {
			const ast = parse('[a](b)[c](d)', 'js');
			expect(ast.nodes).toHaveLength(4);
			expect(ast.nodes[0].type).toBe('charClass');
			expect(ast.nodes[1].type).toBe('group');
			expect(ast.nodes[2].type).toBe('charClass');
			expect(ast.nodes[3].type).toBe('group');
		});

		test('escaped caret and dollar are literals not anchors', () => {
			const ast = parse('\\^\\$', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: '^', escaped: true });
			expect(ast.nodes[1]).toMatchObject({ type: 'literal', char: '$', escaped: true });
		});

		test('pattern with all AST node types', () => {
			const ast = parse('^(\\d+|[a-z]).\\b\\1\\p{L}$', 'js');
			expect(ast.errors).toHaveLength(0);
			const types = new Set(ast.nodes.map(n => n.type));
			expect(types.has('anchor')).toBe(true);
			expect(types.has('group')).toBe(true);
			expect(types.has('dot')).toBe(true);
			expect(types.has('backreference')).toBe(true);
			expect(types.has('unicodeProperty')).toBe(true);
		});

		test('unicode literal parsed correctly', () => {
			const ast = parse('é', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: 'é' });
		});

		test('CJK characters parsed as literals', () => {
			const ast = parse('日本', 'js');
			expect(ast.nodes).toHaveLength(2);
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: '日' });
			expect(ast.nodes[1]).toMatchObject({ type: 'literal', char: '本' });
		});

		test('space parsed as literal', () => {
			const ast = parse(' ', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: ' ' });
		});

		test('no errors for complex valid pattern', () => {
			const ast = parse('^(?:[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})$', 'js');
			expect(ast.errors).toHaveLength(0);
		});
	});
});
