import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { patterns } from '../../src/lib/library/patterns';
import type { Flavor } from '../../src/lib/parser/flavors';

type AnyNode = Record<string, unknown>;

describe('Parser - Adversarial', () => {
	// ─── Error Recovery Scenarios ─────────────────────────────────────

	describe('Error Recovery - Unmatched Parens', () => {
		test('single unmatched ( at depth 0', () => {
			const ast = parse('(abc', 'js');
			expect(ast.errors.length).toBeGreaterThan(0);
			expect(ast.nodes[0]).toMatchObject({ type: 'group' });
		});

		test('unmatched ( at depth 1', () => {
			const ast = parse('((abc)', 'js');
			expect(ast.errors.length).toBeGreaterThan(0);
		});

		test('unmatched ( at depth 2', () => {
			const ast = parse('(((abc))', 'js');
			expect(ast.errors.length).toBeGreaterThan(0);
		});

		test('unmatched ( at depth 5', () => {
			const ast = parse('(' .repeat(6) + 'a' + ')'.repeat(5), 'js');
			expect(ast.errors.length).toBeGreaterThan(0);
		});

		test('multiple unmatched ( at same depth', () => {
			const ast = parse('(a(b', 'js');
			expect(ast.errors.length).toBeGreaterThanOrEqual(1);
		});

		test('unmatched ( after valid content', () => {
			const ast = parse('abc(def', 'js');
			expect(ast.errors.length).toBeGreaterThan(0);
			expect(ast.nodes.length).toBeGreaterThanOrEqual(3);
		});

		test('unmatched ( with quantifier', () => {
			const ast = parse('(a+', 'js');
			expect(ast.errors.length).toBeGreaterThan(0);
		});

		test('unmatched ( in alternation', () => {
			const ast = parse('a|(b', 'js');
			expect(ast.errors.length).toBeGreaterThan(0);
		});
	});

	describe('Error Recovery - Unclosed Brackets', () => {
		test('unclosed [ at start', () => {
			const ast = parse('[abc', 'js');
			expect(ast.errors.length).toBeGreaterThan(0);
			expect(ast.nodes[0]).toMatchObject({ type: 'charClass' });
		});

		test('unclosed [ after literal', () => {
			const ast = parse('x[abc', 'js');
			expect(ast.errors.length).toBeGreaterThan(0);
		});

		test('unclosed [ with range', () => {
			const ast = parse('[a-z', 'js');
			expect(ast.errors.length).toBeGreaterThan(0);
		});

		test('unclosed [ with negation', () => {
			const ast = parse('[^abc', 'js');
			expect(ast.errors.length).toBeGreaterThan(0);
			const cc = ast.nodes[0] as AnyNode;
			expect(cc.negated).toBe(true);
		});

		test('unclosed [ with escape inside', () => {
			const ast = parse('[\\d', 'js');
			expect(ast.errors.length).toBeGreaterThan(0);
		});

		test('unclosed [ inside group', () => {
			const ast = parse('([abc', 'js');
			expect(ast.errors.length).toBeGreaterThanOrEqual(1);
		});
	});

	describe('Error Recovery - Empty Alternation Branches', () => {
		test('||| produces 4 empty alternatives', () => {
			const ast = parse('|||', 'js');
			const alt = ast.nodes[0] as AnyNode;
			expect((alt.alternatives as AnyNode[][]).length).toBe(4);
		});

		test('|||| produces 5 empty alternatives', () => {
			const ast = parse('||||', 'js');
			const alt = ast.nodes[0] as AnyNode;
			expect((alt.alternatives as AnyNode[][]).length).toBe(5);
		});

		test('a||| produces 4 alternatives, first non-empty', () => {
			const ast = parse('a|||', 'js');
			const alt = ast.nodes[0] as AnyNode;
			const alts = alt.alternatives as AnyNode[][];
			expect(alts.length).toBe(4);
			expect(alts[0]).toHaveLength(1);
			expect(alts[1]).toHaveLength(0);
		});

		test('|||a produces 4 alternatives, last non-empty', () => {
			const ast = parse('|||a', 'js');
			const alt = ast.nodes[0] as AnyNode;
			const alts = alt.alternatives as AnyNode[][];
			expect(alts[3]).toHaveLength(1);
		});

		test('empty alternation in group: (|)', () => {
			const ast = parse('(|)', 'js');
			const g = ast.nodes[0] as AnyNode;
			const alt = (g.children as AnyNode[])[0];
			expect(alt.type).toBe('alternation');
			expect((alt.alternatives as AnyNode[][]).length).toBe(2);
		});

		test('(||) has 3 empty alternatives', () => {
			const ast = parse('(||)', 'js');
			const g = ast.nodes[0] as AnyNode;
			const alt = (g.children as AnyNode[])[0];
			expect((alt.alternatives as AnyNode[][]).length).toBe(3);
		});
	});

	describe('Error Recovery - Mixed Errors', () => {
		test('unclosed group + unclosed bracket: ([', () => {
			const ast = parse('([', 'js');
			expect(ast.errors.length).toBeGreaterThanOrEqual(1);
		});

		test('valid + invalid: (a)[b', () => {
			const ast = parse('(a)[b', 'js');
			expect(ast.errors.length).toBeGreaterThan(0);
			expect(ast.nodes[0]).toMatchObject({ type: 'group' });
		});

		test('empty input with each flavor', () => {
			for (const flavor of ['js', 'python', 'pcre'] as Flavor[]) {
				const ast = parse('', flavor);
				expect(ast.nodes).toHaveLength(0);
				expect(ast.errors).toHaveLength(0);
			}
		});
	});

	// ─── Library Patterns × All Flavors ───────────────────────────────

	describe('Library patterns × all flavors (no crashes)', () => {
		const flavors: Flavor[] = ['js', 'python', 'pcre'];

		for (const p of patterns) {
			for (const flavor of flavors) {
				test(`${p.id} in ${flavor} does not crash`, () => {
					const ast = parse(p.pattern, flavor);
					expect(ast).toBeDefined();
					expect(Array.isArray(ast.nodes)).toBe(true);
					expect(Array.isArray(ast.errors)).toBe(true);
				});
			}
		}

		for (const p of patterns) {
			test(`${p.id} in native flavor (${p.flavor}) produces no errors`, () => {
				const ast = parse(p.pattern, p.flavor);
				expect(ast.errors).toHaveLength(0);
			});
		}
	});

	// ─── Deeply Nested Structures ─────────────────────────────────────

	describe('Deeply Nested Structures', () => {
		test('10 levels of groups', () => {
			const ast = parse('('.repeat(10) + 'x' + ')'.repeat(10), 'js');
			expect(ast.errors).toHaveLength(0);
			let node = ast.nodes[0] as AnyNode;
			for (let i = 0; i < 10; i++) {
				expect(node.type).toBe('group');
				expect(node.number).toBe(i + 1);
				if (i < 9) node = (node.children as AnyNode[])[0];
			}
		});

		test('20 levels of groups', () => {
			const ast = parse('('.repeat(20) + 'x' + ')'.repeat(20), 'js');
			expect(ast.errors).toHaveLength(0);
			let node = ast.nodes[0] as AnyNode;
			for (let i = 0; i < 20; i++) {
				expect(node.type).toBe('group');
				if (i < 19) node = (node.children as AnyNode[])[0];
			}
		});

		test('alternation inside group inside quantifier inside group', () => {
			const ast = parse('((a|b)+)', 'js');
			expect(ast.errors).toHaveLength(0);
			const outer = ast.nodes[0] as AnyNode;
			expect(outer.type).toBe('group');
			const q = (outer.children as AnyNode[])[0];
			expect(q.type).toBe('quantifier');
			const inner = q.child as AnyNode;
			expect(inner.type).toBe('group');
			const alt = (inner.children as AnyNode[])[0];
			expect(alt.type).toBe('alternation');
		});

		test('quantifier on group on char class on quantifier', () => {
			const ast = parse('([a-z]+)+', 'js');
			expect(ast.errors).toHaveLength(0);
			const outerQ = ast.nodes[0] as AnyNode;
			expect(outerQ.type).toBe('quantifier');
			const g = outerQ.child as AnyNode;
			expect(g.type).toBe('group');
			const innerQ = (g.children as AnyNode[])[0];
			expect(innerQ.type).toBe('quantifier');
			expect((innerQ.child as AnyNode).type).toBe('charClass');
		});

		test('lookaround containing nested groups', () => {
			const ast = parse('(?=((a)))', 'js');
			expect(ast.errors).toHaveLength(0);
			const la = ast.nodes[0] as AnyNode;
			expect(la.type).toBe('lookaround');
		});

		test('deeply nested alternation: (a|(b|(c|(d|e))))', () => {
			const ast = parse('(a|(b|(c|(d|e))))', 'js');
			expect(ast.errors).toHaveLength(0);
		});
	});

	// ─── Maximum Group Numbering ─────────────────────────────────────

	describe('Maximum Group Numbering', () => {
		test('20 capture groups have correct numbers', () => {
			const pattern = '(a)'.repeat(20);
			const ast = parse(pattern, 'js');
			expect(ast.errors).toHaveLength(0);
			for (let i = 0; i < 20; i++) {
				expect(ast.nodes[i]).toMatchObject({ type: 'group', kind: 'capturing', number: i + 1 });
			}
		});

		test('30 capture groups have correct numbers', () => {
			const pattern = '(a)'.repeat(30);
			const ast = parse(pattern, 'js');
			for (let i = 0; i < 30; i++) {
				expect((ast.nodes[i] as AnyNode).number).toBe(i + 1);
			}
		});

		test('mixed capturing, non-capturing, named: correct numbering', () => {
			const ast = parse('(a)(?:b)(c)(?<d>e)(f)(?:g)(h)', 'js');
			expect(ast.nodes[0]).toMatchObject({ number: 1 });
			expect((ast.nodes[1] as AnyNode).number).toBeUndefined();
			expect(ast.nodes[2]).toMatchObject({ number: 2 });
			expect(ast.nodes[3]).toMatchObject({ number: 3, name: 'd' });
			expect(ast.nodes[4]).toMatchObject({ number: 4 });
			expect((ast.nodes[5] as AnyNode).number).toBeUndefined();
			expect(ast.nodes[6]).toMatchObject({ number: 5 });
		});

		test('nested groups: outer gets lower number', () => {
			const ast = parse('((a)(b)(c))', 'js');
			expect(ast.nodes[0]).toMatchObject({ number: 1 });
			const children = (ast.nodes[0] as AnyNode).children as AnyNode[];
			expect(children[0]).toMatchObject({ number: 2 });
			expect(children[1]).toMatchObject({ number: 3 });
			expect(children[2]).toMatchObject({ number: 4 });
		});

		test('lookarounds do not consume group numbers', () => {
			const ast = parse('(a)(?=b)(?!c)(?<=d)(?<!e)(f)', 'js');
			expect(ast.nodes[0]).toMatchObject({ number: 1 });
			expect(ast.nodes[5]).toMatchObject({ number: 2 });
		});
	});

	// ─── Group Kind × Quantifier × Content Combinations ───────────────

	describe('Group kind × quantifier × content combinations', () => {
		const groupPrefixes = [
			{ pre: '(', suf: ')', kind: 'capturing' },
			{ pre: '(?:', suf: ')', kind: 'nonCapturing' }
		];
		const contents = ['a', '\\d', '[x]', '.', 'a|b'];
		const quantifiers = ['', '*', '+', '?', '{2}', '{1,3}'];

		for (const g of groupPrefixes) {
			for (const c of contents) {
				for (const q of quantifiers) {
					test(`${g.pre}${c}${g.suf}${q}`, () => {
						const ast = parse(`${g.pre}${c}${g.suf}${q}`, 'js');
						expect(ast.errors).toHaveLength(0);
						const node = ast.nodes[0] as AnyNode;
						if (q) {
							expect(node.type).toBe('quantifier');
							expect((node.child as AnyNode).type).toBe('group');
						} else {
							expect(node.type).toBe('group');
						}
					});
				}
			}
		}
	});

	// ─── Flavor-Invalid Patterns ──────────────────────────────────────

	describe('Patterns valid in one flavor but different in another', () => {
		test('(?<n>a) is named group in JS but capturing in Python', () => {
			const js = parse('(?<n>a)', 'js');
			expect(js.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'n' });

			const py = parse('(?<n>a)', 'python');
			expect(py.nodes[0]).toMatchObject({ type: 'group', kind: 'capturing' });
		});

		test('(?P<n>a) is named group in Python but capturing in JS', () => {
			const py = parse('(?P<n>a)', 'python');
			expect(py.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'n' });

			const js = parse('(?P<n>a)', 'js');
			expect(js.nodes[0]).toMatchObject({ type: 'group', kind: 'capturing' });
		});

		test('a++ is possessive in PCRE but quantifier+literal in JS', () => {
			const pcre = parse('a++', 'pcre');
			expect(pcre.nodes[0]).toMatchObject({ type: 'quantifier', possessive: true });

			const js = parse('a++', 'js');
			expect(js.nodes[0]).toMatchObject({ type: 'quantifier', possessive: false });
		});

		test('(?P=x) is backreference in Python but group content in JS', () => {
			const py = parse('(?P<x>a)(?P=x)', 'python');
			expect(py.nodes[1]).toMatchObject({ type: 'backreference', ref: 'x' });

			const js = parse('(?P<x>a)(?P=x)', 'js');
			expect(js.nodes[1]).toMatchObject({ type: 'group', kind: 'capturing' });
		});

		test("(?'n'a) is named group in PCRE but capturing in JS", () => {
			const pcre = parse("(?'n'a)", 'pcre');
			expect(pcre.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'n' });

			const js = parse("(?'n'a)", 'js');
			expect(js.nodes[0]).toMatchObject({ type: 'group', kind: 'capturing' });
		});
	});

	// ─── Unicode Property Parsing ─────────────────────────────────────

	describe('Unicode Property Parsing', () => {
		test('\\p{Letter}', () => {
			const n = parse('\\p{Letter}', 'js').nodes[0];
			expect(n).toMatchObject({ type: 'unicodeProperty', property: 'Letter', negated: false });
		});

		test('\\p{Script=Latin}', () => {
			const n = parse('\\p{Script=Latin}', 'js').nodes[0];
			expect(n).toMatchObject({ type: 'unicodeProperty', property: 'Script=Latin' });
		});

		test('\\p{Emoji}', () => {
			const n = parse('\\p{Emoji}', 'js').nodes[0];
			expect(n).toMatchObject({ type: 'unicodeProperty', property: 'Emoji' });
		});

		test('\\P{Number}', () => {
			const n = parse('\\P{Number}', 'js').nodes[0];
			expect(n).toMatchObject({ type: 'unicodeProperty', property: 'Number', negated: true });
		});

		test('\\p{L}', () => {
			expect(parse('\\p{L}', 'js').nodes[0]).toMatchObject({ property: 'L' });
		});

		test('\\p{Lu}', () => {
			expect(parse('\\p{Lu}', 'js').nodes[0]).toMatchObject({ property: 'Lu' });
		});

		test('\\p{Nd}', () => {
			expect(parse('\\p{Nd}', 'js').nodes[0]).toMatchObject({ property: 'Nd' });
		});

		test('\\p{Script=Greek}', () => {
			expect(parse('\\p{Script=Greek}', 'js').nodes[0]).toMatchObject({ property: 'Script=Greek' });
		});

		test('\\P{Ll} negated lowercase', () => {
			expect(parse('\\P{Ll}', 'js').nodes[0]).toMatchObject({ negated: true, property: 'Ll' });
		});

		test('unicode property with quantifier', () => {
			const ast = parse('\\p{L}+', 'js');
			expect(ast.nodes[0]).toMatchObject({ type: 'quantifier' });
			expect(((ast.nodes[0] as AnyNode).child as AnyNode).type).toBe('unicodeProperty');
		});
	});

	// ─── Every AST Node Type as Sole Group Content ───────────────────

	describe('Every AST node type as sole group content', () => {
		test('literal in group: (a)', () => {
			const g = parse('(a)', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'literal' });
		});

		test('dot in group: (.)', () => {
			const g = parse('(.)', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'dot' });
		});

		test('special class in group: (\\d)', () => {
			const g = parse('(\\d)', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'specialClass' });
		});

		test('char class in group: ([a-z])', () => {
			const g = parse('([a-z])', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'charClass' });
		});

		test('anchor in group: (^)', () => {
			const g = parse('(^)', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'anchor' });
		});

		test('backreference in group: (\\1)', () => {
			const g = parse('(\\1)', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'backreference' });
		});

		test('unicode property in group: (\\p{L})', () => {
			const g = parse('(\\p{L})', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'unicodeProperty' });
		});

		test('escaped literal in group: (\\.)', () => {
			const g = parse('(\\.)', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'literal', escaped: true });
		});

		test('nested group: ((a))', () => {
			const g = parse('((a))', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'group' });
		});

		test('alternation in group: (a|b)', () => {
			const g = parse('(a|b)', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'alternation' });
		});

		test('quantifier in group: (a+)', () => {
			const g = parse('(a+)', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'quantifier' });
		});

		test('lookaround in group: ((?=a))', () => {
			const g = parse('((?=a))', 'js').nodes[0] as AnyNode;
			expect((g.children as AnyNode[])[0]).toMatchObject({ type: 'lookaround' });
		});
	});
});
