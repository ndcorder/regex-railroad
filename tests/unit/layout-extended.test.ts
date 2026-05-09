import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { computeLayout, type LayoutNode } from '../../src/lib/diagram/layout';

function layout(pattern: string): LayoutNode {
	const ast = parse(pattern, 'js');
	return computeLayout(ast.nodes);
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

describe('Layout Engine - Extended', () => {
	// ══════════════════════════════════════════════
	// Layout Types per Node
	// ══════════════════════════════════════════════

	describe('Layout Types — Box Nodes', () => {
		test('literal produces box', () => {
			expect(findByType(layout('a'), 'box').length).toBeGreaterThan(0);
		});

		test('literal box label is the character', () => {
			const box = findByType(layout('a'), 'box')[0];
			expect(box.label).toBe('a');
		});

		test('dot produces box with label "any char"', () => {
			const box = findByType(layout('.'), 'box')[0];
			expect(box.label).toBe('any char');
		});

		test('\\d produces box with digit label', () => {
			const box = findByType(layout('\\d'), 'box')[0];
			expect(box.label).toContain('digit');
		});

		test('\\D produces box with non-digit label', () => {
			const box = findByType(layout('\\D'), 'box')[0];
			expect(box.label).toContain('non-digit');
		});

		test('\\w produces box with word label', () => {
			const box = findByType(layout('\\w'), 'box')[0];
			expect(box.label).toContain('word');
		});

		test('\\W produces box with non-word label', () => {
			const box = findByType(layout('\\W'), 'box')[0];
			expect(box.label).toContain('non-word');
		});

		test('\\s produces box with whitespace label', () => {
			const box = findByType(layout('\\s'), 'box')[0];
			expect(box.label).toContain('whitespace');
		});

		test('\\S produces box with non-whitespace label', () => {
			const box = findByType(layout('\\S'), 'box')[0];
			expect(box.label).toContain('non-whitespace');
		});

		test('charClass [a-z] produces box', () => {
			expect(findByType(layout('[a-z]'), 'box').length).toBeGreaterThan(0);
		});

		test('charClass box label includes range', () => {
			const box = findByType(layout('[a-z]'), 'box')[0];
			expect(box.label).toContain('a-z');
		});

		test('negated charClass label includes ^', () => {
			const box = findByType(layout('[^abc]'), 'box')[0];
			expect(box.label).toContain('^');
		});

		test('charClass with multiple members', () => {
			const box = findByType(layout('[a-zA-Z0-9]'), 'box')[0];
			expect(box.label).toContain('a-z');
			expect(box.label).toContain('A-Z');
			expect(box.label).toContain('0-9');
		});

		test('backreference produces box with backref label', () => {
			const boxes = findByType(layout('(a)\\1'), 'box');
			const br = boxes.find(b => b.label?.includes('\\1'));
			expect(br).toBeDefined();
		});

		test('unicodeProperty produces box with property name', () => {
			const box = findByType(layout('\\p{Letter}'), 'box')[0];
			expect(box.label).toContain('Letter');
		});

		test('box height is always 30', () => {
			const box = findByType(layout('a'), 'box')[0];
			expect(box.height).toBe(30);
		});

		test('box has minimum width of 30', () => {
			const box = findByType(layout('a'), 'box')[0];
			expect(box.width).toBeGreaterThanOrEqual(30);
		});

		test('box width scales with label length', () => {
			const short = findByType(layout('a'), 'box')[0];
			const long = findByType(layout('[a-zA-Z0-9]'), 'box')[0];
			expect(long.width).toBeGreaterThan(short.width);
		});

		test('escaped literal uses raw as label', () => {
			const box = findByType(layout('\\n'), 'box')[0];
			expect(box.label).toBe('\\n');
		});
	});

	describe('Layout Types — Diamond Nodes', () => {
		test('anchor ^ produces diamond', () => {
			expect(findByType(layout('^'), 'diamond').length).toBeGreaterThan(0);
		});

		test('anchor ^ label', () => {
			expect(findByType(layout('^'), 'diamond')[0].label).toBe('^');
		});

		test('anchor $ label', () => {
			expect(findByType(layout('$'), 'diamond')[0].label).toBe('$');
		});

		test('anchor \\b label', () => {
			expect(findByType(layout('\\b'), 'diamond')[0].label).toBe('\\b');
		});

		test('anchor \\B label', () => {
			expect(findByType(layout('\\B'), 'diamond')[0].label).toBe('\\B');
		});

		test('diamond has fixed 36x36 size', () => {
			const d = findByType(layout('^'), 'diamond')[0];
			expect(d.width).toBe(36);
			expect(d.height).toBe(36);
		});

		test('all anchors produce diamonds', () => {
			const l = layout('^$\\b');
			expect(findByType(l, 'diamond').length).toBe(3);
		});
	});

	// ══════════════════════════════════════════════
	// Container Properties
	// ══════════════════════════════════════════════

	describe('Container Properties', () => {
		test('capturing group label: Group #1', () => {
			const c = findByType(layout('(a)'), 'container')[0];
			expect(c.containerLabel).toBe('Group #1');
		});

		test('second group: Group #2', () => {
			const containers = findByType(layout('(a)(b)'), 'container');
			expect(containers[1].containerLabel).toBe('Group #2');
		});

		test('third group: Group #3', () => {
			const containers = findByType(layout('(a)(b)(c)'), 'container');
			expect(containers[2].containerLabel).toBe('Group #3');
		});

		test('named group label contains name', () => {
			const c = findByType(layout('(?<foo>a)'), 'container')[0];
			expect(c.containerLabel).toContain('foo');
		});

		test('non-capturing group label', () => {
			const c = findByType(layout('(?:a)'), 'container')[0];
			expect(c.containerLabel).toBe('Non-capturing');
		});

		test('positive lookahead label', () => {
			const c = findByType(layout('(?=a)'), 'container')[0];
			expect(c.containerLabel).toBe('Positive lookahead');
		});

		test('negative lookahead label', () => {
			const c = findByType(layout('(?!a)'), 'container')[0];
			expect(c.containerLabel).toBe('Negative lookahead');
		});

		test('positive lookbehind label', () => {
			const c = findByType(layout('(?<=a)'), 'container')[0];
			expect(c.containerLabel).toBe('Positive lookbehind');
		});

		test('negative lookbehind label', () => {
			const c = findByType(layout('(?<!a)'), 'container')[0];
			expect(c.containerLabel).toBe('Negative lookbehind');
		});

		test('container has children', () => {
			const c = findByType(layout('(abc)'), 'container')[0];
			expect(c.children).toBeDefined();
			expect(c.children!.length).toBeGreaterThan(0);
		});

		test('container stores groupNumber', () => {
			const c = findByType(layout('(a)'), 'container')[0];
			expect(c.groupNumber).toBe(1);
		});

		test('named group stores groupName', () => {
			const c = findByType(layout('(?<bar>x)'), 'container')[0];
			expect(c.groupName).toBe('bar');
		});

		test('lookaround container has dashed style', () => {
			const c = findByType(layout('(?=a)'), 'container')[0];
			expect(c.style?.strokeDasharray).toBeDefined();
		});

		test('group container does not have dashed style', () => {
			const c = findByType(layout('(a)'), 'container')[0];
			expect(c.style).toBeUndefined();
		});

		test('container is wider than inner content', () => {
			const c = findByType(layout('(a)'), 'container')[0];
			const inner = c.children![0];
			expect(c.width).toBeGreaterThan(inner.width);
		});

		test('container is taller than inner content', () => {
			const c = findByType(layout('(a)'), 'container')[0];
			const inner = c.children![0];
			expect(c.height).toBeGreaterThan(inner.height);
		});
	});

	// ══════════════════════════════════════════════
	// Branch Properties
	// ══════════════════════════════════════════════

	describe('Branch Properties', () => {
		test('2-way branch has 2 children', () => {
			const b = findByType(layout('a|b'), 'branch')[0];
			expect(b.children).toHaveLength(2);
		});

		test('3-way branch has 3 children', () => {
			const b = findByType(layout('a|b|c'), 'branch')[0];
			expect(b.children).toHaveLength(3);
		});

		test('4-way branch has 4 children', () => {
			const b = findByType(layout('a|b|c|d'), 'branch')[0];
			expect(b.children).toHaveLength(4);
		});

		test('5-way branch has 5 children', () => {
			const b = findByType(layout('a|b|c|d|e'), 'branch')[0];
			expect(b.children).toHaveLength(5);
		});

		test('branch width includes margins (>= max child)', () => {
			const b = findByType(layout('a|b'), 'branch')[0];
			const maxW = Math.max(...b.children!.map(c => c.width));
			expect(b.width).toBeGreaterThan(maxW);
		});

		test('branch height >= sum of child heights', () => {
			const b = findByType(layout('a|b'), 'branch')[0];
			const sumH = b.children!.reduce((s, c) => s + c.height, 0);
			expect(b.height).toBeGreaterThanOrEqual(sumH);
		});

		test('branch children have distinct y positions', () => {
			const b = findByType(layout('a|b|c'), 'branch')[0];
			const ys = b.children!.map(c => c.y);
			expect(new Set(ys).size).toBe(3);
		});

		test('branch children y positions are ascending', () => {
			const b = findByType(layout('a|b|c'), 'branch')[0];
			const ys = b.children!.map(c => c.y);
			for (let i = 1; i < ys.length; i++) {
				expect(ys[i]).toBeGreaterThan(ys[i - 1]);
			}
		});

		test('uneven branches — short and long', () => {
			const b = findByType(layout('a|bcdef'), 'branch')[0];
			expect(b.children).toHaveLength(2);
			expect(b.width).toBeGreaterThan(0);
		});
	});

	// ══════════════════════════════════════════════
	// Loop Properties
	// ══════════════════════════════════════════════

	describe('Loop Properties — Labels', () => {
		test('* label: 0+ times', () => {
			expect(findByType(layout('a*'), 'loop')[0].label).toBe('0+ times');
		});

		test('+ label: 1+ times', () => {
			expect(findByType(layout('a+'), 'loop')[0].label).toBe('1+ times');
		});

		test('? label: optional', () => {
			expect(findByType(layout('a?'), 'loop')[0].label).toBe('optional');
		});

		test('{3} label: exactly 3', () => {
			expect(findByType(layout('a{3}'), 'loop')[0].label).toBe('exactly 3');
		});

		test('{2,5} label: 2 to 5 times', () => {
			expect(findByType(layout('a{2,5}'), 'loop')[0].label).toBe('2 to 5 times');
		});

		test('{3,} label: 3+ times', () => {
			expect(findByType(layout('a{3,}'), 'loop')[0].label).toBe('3+ times');
		});

		test('lazy +? includes (lazy)', () => {
			expect(findByType(layout('a+?'), 'loop')[0].label).toContain('lazy');
		});

		test('lazy *? includes (lazy)', () => {
			expect(findByType(layout('a*?'), 'loop')[0].label).toContain('lazy');
		});

		test('greedy + does not include lazy', () => {
			expect(findByType(layout('a+'), 'loop')[0].label).not.toContain('lazy');
		});
	});

	describe('Loop Properties — Structure', () => {
		test('loop contains child layout', () => {
			const loop = findByType(layout('a+'), 'loop')[0];
			expect(loop.children).toBeDefined();
			expect(loop.children!.length).toBeGreaterThan(0);
		});

		test('loop info for *', () => {
			const loop = findByType(layout('a*'), 'loop')[0];
			expect(loop.loopInfo).toEqual({ min: 0, max: null, greedy: true });
		});

		test('loop info for +', () => {
			const loop = findByType(layout('a+'), 'loop')[0];
			expect(loop.loopInfo).toEqual({ min: 1, max: null, greedy: true });
		});

		test('loop info for ?', () => {
			const loop = findByType(layout('a?'), 'loop')[0];
			expect(loop.loopInfo).toEqual({ min: 0, max: 1, greedy: true });
		});

		test('loop info for {3}', () => {
			const loop = findByType(layout('a{3}'), 'loop')[0];
			expect(loop.loopInfo).toEqual({ min: 3, max: 3, greedy: true });
		});

		test('loop info for {2,5}', () => {
			const loop = findByType(layout('a{2,5}'), 'loop')[0];
			expect(loop.loopInfo).toEqual({ min: 2, max: 5, greedy: true });
		});

		test('loop info for lazy +?', () => {
			const loop = findByType(layout('a+?'), 'loop')[0];
			expect(loop.loopInfo!.greedy).toBe(false);
		});

		test('loop is taller than its child', () => {
			const loop = findByType(layout('a+'), 'loop')[0];
			const child = loop.children![0];
			expect(loop.height).toBeGreaterThan(child.height);
		});

		test('loop is wider than its child', () => {
			const loop = findByType(layout('a+'), 'loop')[0];
			const child = loop.children![0];
			expect(loop.width).toBeGreaterThan(child.width);
		});

		test('loop astNodeId is set', () => {
			const loop = findByType(layout('a+'), 'loop')[0];
			expect(loop.astNodeId).toBeTruthy();
		});
	});

	// ══════════════════════════════════════════════
	// Coordinate Validation
	// ══════════════════════════════════════════════

	describe('Coordinate Validation', () => {
		test('all nodes have non-negative x', () => {
			for (const n of collectNodes(layout('(a|b)+[c-f]\\d'))) {
				expect(n.x).toBeGreaterThanOrEqual(0);
			}
		});

		test('all nodes have non-negative y', () => {
			for (const n of collectNodes(layout('(a|b)+[c-f]\\d'))) {
				expect(n.y).toBeGreaterThanOrEqual(0);
			}
		});

		test('all nodes have positive width', () => {
			for (const n of collectNodes(layout('a+b*c?'))) {
				expect(n.width).toBeGreaterThan(0);
			}
		});

		test('all nodes have positive height', () => {
			for (const n of collectNodes(layout('a+b*c?'))) {
				expect(n.height).toBeGreaterThan(0);
			}
		});

		test('root connector has correct total width', () => {
			const l = layout('ab');
			expect(l.type).toBe('connector');
			expect(l.width).toBeGreaterThan(0);
		});

		test('sequence children are laid out left to right', () => {
			const children = layout('abc').children!;
			for (let i = 1; i < children.length; i++) {
				expect(children[i].x).toBeGreaterThan(children[i - 1].x);
			}
		});

		test('sequence children dont overlap in x', () => {
			const children = layout('abcd').children!;
			for (let i = 1; i < children.length; i++) {
				const prevEnd = children[i - 1].x + children[i - 1].width;
				expect(children[i].x).toBeGreaterThanOrEqual(prevEnd);
			}
		});

		test('complex pattern coordinates are all valid', () => {
			for (const n of collectNodes(layout('^(a|b)+\\d{2,4}$'))) {
				expect(n.x).toBeGreaterThanOrEqual(0);
				expect(n.y).toBeGreaterThanOrEqual(0);
				expect(n.width).toBeGreaterThan(0);
				expect(n.height).toBeGreaterThan(0);
			}
		});

		test('more children means wider layout', () => {
			const short = layout('ab');
			const long = layout('abcde');
			expect(long.width).toBeGreaterThan(short.width);
		});

		test('more branches means taller layout', () => {
			const two = findByType(layout('a|b'), 'branch')[0];
			const four = findByType(layout('a|b|c|d'), 'branch')[0];
			expect(four.height).toBeGreaterThan(two.height);
		});
	});

	// ══════════════════════════════════════════════
	// Edge Cases
	// ══════════════════════════════════════════════

	describe('Edge Cases', () => {
		test('empty pattern layout is connector', () => {
			expect(layout('').type).toBe('connector');
		});

		test('empty pattern has positive dimensions', () => {
			const l = layout('');
			expect(l.width).toBeGreaterThan(0);
			expect(l.height).toBeGreaterThan(0);
		});

		test('single node layout', () => {
			expect(findByType(layout('a'), 'box').length).toBe(1);
		});

		test('deep nesting (5 levels) does not error', () => {
			expect(() => layout('(((((a)))))')).not.toThrow();
		});

		test('deep nesting produces valid dimensions', () => {
			const l = layout('(((((a)))))');
			expect(l.width).toBeGreaterThan(0);
			expect(l.height).toBeGreaterThan(0);
		});

		test('complex real-world pattern lays out without error', () => {
			expect(() => layout('^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$')).not.toThrow();
		});

		test('real-world pattern has valid root', () => {
			const l = layout('^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$');
			expect(l.type).toBe('connector');
			expect(l.width).toBeGreaterThan(0);
		});

		test('nested loops + branches layout', () => {
			expect(() => layout('(a+|b*)+c?')).not.toThrow();
		});

		test('all layout types present in complex pattern', () => {
			const l = layout('^(a|b)+c$');
			const types = new Set(collectNodes(l).map(n => n.type));
			expect(types.has('connector')).toBe(true);
			expect(types.has('diamond')).toBe(true);
			expect(types.has('loop')).toBe(true);
			expect(types.has('branch')).toBe(true);
			expect(types.has('container')).toBe(true);
			expect(types.has('box')).toBe(true);
		});
	});
});
