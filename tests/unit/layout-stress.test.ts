import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { computeLayout, type LayoutNode } from '../../src/lib/diagram/layout';

function layout(pattern: string): LayoutNode {
	return computeLayout(parse(pattern, 'js').nodes);
}

function collectNodes(node: LayoutNode): LayoutNode[] {
	const result: LayoutNode[] = [node];
	if (node.children) {
		for (const child of node.children) {
			result.push(...collectNodes(child));
		}
	}
	return result;
}

function findByType(root: LayoutNode, type: string): LayoutNode[] {
	return collectNodes(root).filter(n => n.type === type);
}

function deepGroup(n: number): string {
	return '('.repeat(n) + 'a' + ')'.repeat(n);
}

function manyAlts(n: number): string {
	return Array.from({ length: n }, (_, i) => String.fromCharCode(97 + (i % 26))).join('|');
}

describe('Layout Engine - Stress Tests', () => {
	describe('Very Wide Patterns (20+ Nodes)', () => {
		test('20 literals produces 20 children', () => {
			expect(layout('abcdefghijklmnopqrst').children).toHaveLength(20);
		});

		test('20 nodes left-to-right', () => {
			const ch = layout('abcdefghijklmnopqrst').children!;
			for (let i = 1; i < ch.length; i++) {
				expect(ch[i].x).toBeGreaterThan(ch[i - 1].x);
			}
		});

		test('20 nodes no x overlap', () => {
			const ch = layout('abcdefghijklmnopqrst').children!;
			for (let i = 1; i < ch.length; i++) {
				expect(ch[i].x).toBeGreaterThanOrEqual(ch[i - 1].x + ch[i - 1].width);
			}
		});

		test('25 nodes layout ok', () => {
			expect(() => layout('abcdefghijklmnopqrstuvwxy')).not.toThrow();
		});

		test('30 nodes layout ok', () => {
			expect(() => layout('abcdefghijklmnopqrstuvwxyz1234')).not.toThrow();
		});

		test('width scales with node count', () => {
			const w10 = layout('abcdefghij').width;
			const w20 = layout('abcdefghijklmnopqrst').width;
			expect(w20).toBeGreaterThan(w10 * 1.5);
		});

		test('all 20 nodes have positive width', () => {
			for (const c of layout('abcdefghijklmnopqrst').children!) {
				expect(c.width).toBeGreaterThan(0);
			}
		});

		test('all 20 nodes have positive height', () => {
			for (const c of layout('abcdefghijklmnopqrst').children!) {
				expect(c.height).toBeGreaterThan(0);
			}
		});
	});

	describe('Deep Nesting (5-10 Levels)', () => {
		test('5 levels no error', () => {
			expect(() => layout(deepGroup(5))).not.toThrow();
		});

		test('7 levels no error', () => {
			expect(() => layout(deepGroup(7))).not.toThrow();
		});

		test('10 levels no error', () => {
			expect(() => layout(deepGroup(10))).not.toThrow();
		});

		test('10 levels valid dimensions', () => {
			const l = layout(deepGroup(10));
			expect(l.width).toBeGreaterThan(0);
			expect(l.height).toBeGreaterThan(0);
		});

		test('deeper = wider (more padding)', () => {
			expect(layout(deepGroup(8)).width).toBeGreaterThan(layout(deepGroup(3)).width);
		});

		test('deeper = taller', () => {
			expect(layout(deepGroup(8)).height).toBeGreaterThan(layout(deepGroup(3)).height);
		});

		test('all nodes in 10-deep have positive dims', () => {
			for (const n of collectNodes(layout(deepGroup(10)))) {
				expect(n.width).toBeGreaterThan(0);
				expect(n.height).toBeGreaterThan(0);
			}
		});

		test('15 levels doesnt crash', () => {
			expect(() => layout(deepGroup(15))).not.toThrow();
		});

		test('each nesting level adds a container', () => {
			const c5 = findByType(layout(deepGroup(5)), 'container').length;
			const c10 = findByType(layout(deepGroup(10)), 'container').length;
			expect(c10).toBeGreaterThan(c5);
		});
	});

	describe('Many-Branch Alternations', () => {
		test('5 alts has 5 branch children', () => {
			const b = findByType(layout(manyAlts(5)), 'branch')[0];
			expect(b.children).toHaveLength(5);
		});

		test('10 alts has 10 branch children', () => {
			const b = findByType(layout(manyAlts(10)), 'branch')[0];
			expect(b.children).toHaveLength(10);
		});

		test('10 alts taller than 5 alts', () => {
			const h5 = findByType(layout(manyAlts(5)), 'branch')[0].height;
			const h10 = findByType(layout(manyAlts(10)), 'branch')[0].height;
			expect(h10).toBeGreaterThan(h5);
		});

		test('15 alts no crash', () => {
			expect(() => layout(manyAlts(15))).not.toThrow();
		});

		test('20 alts produces valid layout', () => {
			const b = findByType(layout(manyAlts(20)), 'branch')[0];
			expect(b.children).toHaveLength(20);
			expect(b.height).toBeGreaterThan(0);
		});

		test('branch children ascending y order', () => {
			const ys = findByType(layout(manyAlts(10)), 'branch')[0].children!.map(c => c.y);
			for (let i = 1; i < ys.length; i++) {
				expect(ys[i]).toBeGreaterThan(ys[i - 1]);
			}
		});

		test('branch children no y overlap', () => {
			const ch = findByType(layout(manyAlts(8)), 'branch')[0].children!;
			for (let i = 1; i < ch.length; i++) {
				expect(ch[i].y).toBeGreaterThanOrEqual(ch[i - 1].y + ch[i - 1].height);
			}
		});
	});

	describe('Combined Layout Types', () => {
		test('all 6 types in ^(a|b)+c$', () => {
			const types = new Set(collectNodes(layout('^(a|b)+c$')).map(n => n.type));
			expect(types.has('connector')).toBe(true);
			expect(types.has('diamond')).toBe(true);
			expect(types.has('box')).toBe(true);
			expect(types.has('container')).toBe(true);
			expect(types.has('branch')).toBe(true);
			expect(types.has('loop')).toBe(true);
		});

		test('loop inside branch inside container', () => {
			const types = new Set(collectNodes(layout('(a+|b*)')).map(n => n.type));
			expect(types.has('container')).toBe(true);
			expect(types.has('branch')).toBe(true);
			expect(types.has('loop')).toBe(true);
		});

		test('container inside loop', () => {
			const loop = findByType(layout('(abc)+'), 'loop')[0];
			expect(findByType(loop, 'container').length).toBeGreaterThan(0);
		});

		test('multiple container types together', () => {
			const containers = findByType(layout('(a)(?:b)(?=c)'), 'container');
			expect(containers.length).toBe(3);
			const labels = containers.map(c => c.containerLabel);
			expect(labels).toContain('Group #1');
			expect(labels).toContain('Non-capturing');
			expect(labels).toContain('Positive lookahead');
		});

		test('deeply nested combo: ((a+|b){2,5})', () => {
			const l = layout('((a+|b){2,5})');
			expect(findByType(l, 'container').length).toBeGreaterThanOrEqual(2);
			expect(findByType(l, 'loop').length).toBeGreaterThanOrEqual(1);
			expect(findByType(l, 'branch').length).toBeGreaterThanOrEqual(1);
		});
	});

	describe('No Overlapping Sibling X-Ranges', () => {
		test('sequence abcdef', () => {
			const ch = layout('abcdef').children!;
			for (let i = 1; i < ch.length; i++) {
				expect(ch[i].x).toBeGreaterThanOrEqual(ch[i - 1].x + ch[i - 1].width);
			}
		});

		test('mixed types ^a+b$', () => {
			const ch = layout('^a+b$').children!;
			for (let i = 1; i < ch.length; i++) {
				expect(ch[i].x).toBeGreaterThanOrEqual(ch[i - 1].x + ch[i - 1].width);
			}
		});

		test('groups and literals (a)b(c)d', () => {
			const ch = layout('(a)b(c)d').children!;
			for (let i = 1; i < ch.length; i++) {
				expect(ch[i].x).toBeGreaterThanOrEqual(ch[i - 1].x + ch[i - 1].width);
			}
		});
	});

	describe('Children Fit Within Parent', () => {
		test('container width >= inner width', () => {
			const c = findByType(layout('(abcde)'), 'container')[0];
			expect(c.width).toBeGreaterThanOrEqual(c.children![0].width);
		});

		test('container height >= inner height', () => {
			const c = findByType(layout('(abcde)'), 'container')[0];
			expect(c.height).toBeGreaterThanOrEqual(c.children![0].height);
		});

		test('loop width >= child width', () => {
			const loop = findByType(layout('a+'), 'loop')[0];
			expect(loop.width).toBeGreaterThanOrEqual(loop.children![0].width);
		});

		test('loop height >= child height', () => {
			const loop = findByType(layout('a+'), 'loop')[0];
			expect(loop.height).toBeGreaterThanOrEqual(loop.children![0].height);
		});

		test('root width >= sum of child widths', () => {
			const l = layout('abc');
			const childSum = l.children!.reduce((s, c) => s + c.width, 0);
			expect(l.width).toBeGreaterThanOrEqual(childSum);
		});

		test('branch width >= max child width', () => {
			const b = findByType(layout('abc|de|f'), 'branch')[0];
			const maxW = Math.max(...b.children!.map(c => c.width));
			expect(b.width).toBeGreaterThanOrEqual(maxW);
		});
	});

	describe('Performance-Style Complex Patterns', () => {
		test('email pattern', () => {
			expect(() => layout('^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$')).not.toThrow();
		});

		test('password validation', () => {
			expect(() => layout('^(?=.*[A-Z])(?=.*\\d)[a-zA-Z\\d]{8,}$')).not.toThrow();
		});

		test('IP address', () => {
			expect(() => layout('\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}')).not.toThrow();
		});

		test('complex nested: ((a+|b*){2,5}[c-f])+', () => {
			expect(() => layout('((a+|b*){2,5}[c-f])+')).not.toThrow();
		});

		test('complex combo produces all valid nodes', () => {
			for (const n of collectNodes(layout('((a+|b*){2,5}[c-f])+'))) {
				expect(n.width).toBeGreaterThan(0);
				expect(n.height).toBeGreaterThan(0);
			}
		});
	});
});
