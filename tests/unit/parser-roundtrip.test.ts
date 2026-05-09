import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import type { Flavor } from '../../src/lib/parser/flavors';

type AnyNode = Record<string, unknown>;

function collectAllNodes(nodes: AnyNode[]): AnyNode[] {
	const result: AnyNode[] = [];
	for (const n of nodes) {
		result.push(n);
		if (n.child) result.push(...collectAllNodes([n.child as AnyNode]));
		if (n.children) result.push(...collectAllNodes(n.children as AnyNode[]));
		if (n.alternatives) {
			for (const alt of n.alternatives as AnyNode[][]) {
				result.push(...collectAllNodes(alt));
			}
		}
	}
	return result;
}

describe('Parser - Roundtrip Properties', () => {
	// ─── Raw Reconstruction ───────────────────────────────────────────

	describe('Raw property reconstruction', () => {
		const patterns = [
			'a', 'abc', 'a+', 'a*', 'a?', 'a{3}', 'a{3,5}', 'a{3,}',
			'.', '.*', '.+', '.?',
			'^', '$', '^abc$', '^a+$',
			'\\d', '\\w', '\\s', '\\D', '\\W', '\\S',
			'\\d+', '\\w{3}',
			'\\b', '\\B',
			'(a)', '(?:a)', '(abc)',
			'(a)+', '(?:a)*',
			'[a]', '[a-z]', '[^a-z]', '[a-zA-Z0-9]',
			'[a-z]+', '[^\\d]*',
			'\\.', '\\*', '\\(', '\\)',
			'\\p{Letter}', '\\P{Number}',
			'a|b', 'cat|dog', 'a|b|c',
			'(a|b)', '(?:a|b)+',
			'(?=a)', '(?!a)', '(?<=a)', '(?<!a)',
			'(a)\\1',
			'\\bword\\b',
			'^\\d{3}-\\d{4}$',
			'(?<name>\\w+)',
		];

		for (const pattern of patterns) {
			test(`raw reconstruction: ${pattern.length > 30 ? pattern.slice(0, 30) + '...' : pattern}`, () => {
				const ast = parse(pattern, 'js');
				expect(ast.errors).toHaveLength(0);

				if (ast.nodes.length === 1) {
					expect(ast.nodes[0].raw).toBe(pattern);
				} else {
					const reconstructed = ast.nodes.map(n => n.raw).join('');
					expect(reconstructed).toBe(pattern);
				}
			});
		}
	});

	// ─── Position Span Coverage ────────────────────────────────────────

	describe('Position spans are non-overlapping and cover the pattern', () => {
		const spanPatterns = [
			'abc', 'a+b*c?', '^abc$',
			'\\d\\w\\s', '\\d+',
			'(a)', '(a)(b)', '(abc)',
			'[a-z]', '[a][b]',
			'.+', '.*?',
			'a|b', 'a|b|c',
			'(?:a)', '(?=a)',
			'\\bx\\b',
			'a{3}b{2}',
			'\\p{L}x',
			'^(\\d+)$',
		];

		for (const pattern of spanPatterns) {
			test(`spans cover: ${pattern}`, () => {
				const ast = parse(pattern, 'js');
				expect(ast.errors).toHaveLength(0);

				for (let i = 0; i < ast.nodes.length; i++) {
					const node = ast.nodes[i];
					expect(node.start).toBeLessThan(node.end);
					expect(node.start).toBeGreaterThanOrEqual(0);
					expect(node.end).toBeLessThanOrEqual(pattern.length);
				}

				for (let i = 0; i < ast.nodes.length - 1; i++) {
					expect(ast.nodes[i].end).toBeLessThanOrEqual(ast.nodes[i + 1].start);
				}

				if (ast.nodes.length > 0) {
					expect(ast.nodes[0].start).toBe(0);
					expect(ast.nodes[ast.nodes.length - 1].end).toBe(pattern.length);
				}
			});
		}
	});

	// ─── Unique IDs Across Entire Tree ────────────────────────────────

	describe('Every node has a unique ID across the entire tree', () => {
		const idPatterns = [
			'a', 'abc', 'a+',
			'(a)', '(a)(b)(c)', '((a)(b))',
			'a|b', 'a|b|c',
			'[a-z]+', '[^\\d]+',
			'(?:a|b)+',
			'(?=a)b',
			'(a+|[b-z]){2,5}',
			'^(\\d{3})-(\\d{4})$',
			'(?<year>\\d{4})-(?<month>\\d{2})',
			'(a|(b|(c|d)))',
			'(?=.*[a-z])(?=.*\\d).{8,}',
			'\\b\\w+\\b',
			'(a)\\1',
			'[\\w.+-]+@[\\w-]+\\.[a-zA-Z]{2,}',
		];

		for (const pattern of idPatterns) {
			test(`unique IDs: ${pattern.length > 30 ? pattern.slice(0, 30) + '...' : pattern}`, () => {
				const ast = parse(pattern, 'js');
				const allNodes = collectAllNodes(ast.nodes as unknown as AnyNode[]);
				const ids = allNodes.map(n => n.id as string);
				const uniqueIds = new Set(ids);
				expect(uniqueIds.size).toBe(ids.length);
			});
		}
	});

	// ─── Raw + Position Consistency ─────────────────────────────────────

	describe('Raw length equals end - start for top-level nodes', () => {
		const consistencyPatterns = [
			'a', 'ab', 'abc',
			'\\d', '\\d+', '\\w{3}',
			'.', '.+', '.*?',
			'^', '$',
			'\\b',
			'(a)', '(?:a)', '(?=a)',
			'[a-z]', '[a-z]+',
			'a|b',
			'\\p{L}',
			'(a)\\1',
			'\\.',
			'(?<n>a)',
		];

		for (const pattern of consistencyPatterns) {
			test(`raw length matches span: ${pattern}`, () => {
				const ast = parse(pattern, 'js');
				for (const node of ast.nodes) {
					expect(node.raw.length).toBe(node.end - node.start);
				}
			});
		}
	});

	// ─── All Nodes Have Required Fields ───────────────────────────────

	describe('All nodes have required BaseNode fields', () => {
		const fieldPatterns = [
			'abc', '\\d+', '(a|[b-z])+', '(?=\\w).',
			'^(\\d{3})$', '\\p{L}', '\\b\\w\\b',
			'(?<n>a)\\k<n>', 'a*?',
		];

		for (const pattern of fieldPatterns) {
			test(`all nodes have id, type, start, end, raw: ${pattern}`, () => {
				const ast = parse(pattern, 'js');
				const allNodes = collectAllNodes(ast.nodes as unknown as AnyNode[]);
				for (const node of allNodes) {
					expect(node.id).toBeDefined();
					expect(typeof node.id).toBe('string');
					expect(node.type).toBeDefined();
					expect(typeof node.type).toBe('string');
					expect(typeof node.start).toBe('number');
					expect(typeof node.end).toBe('number');
					expect(typeof node.raw).toBe('string');
				}
			});
		}
	});

	// ─── Cross-Flavor Roundtrip ────────────────────────────────────────

	describe('Cross-flavor roundtrip (same pattern, all flavors)', () => {
		const crossPatterns = [
			'abc', 'a+', '(a)', '(?:a)', '[a-z]+',
			'\\d+', '^abc$', 'a|b',
			'(?=a)', '(?!a)', '(?<=a)', '(?<!a)',
			'\\bword\\b', '(a)(b)(c)',
		];
		const flavors: Flavor[] = ['js', 'python', 'pcre'];

		for (const pattern of crossPatterns) {
			for (const flavor of flavors) {
				test(`${pattern} in ${flavor}: IDs unique, raw consistent`, () => {
					const ast = parse(pattern, flavor);
					const allNodes = collectAllNodes(ast.nodes as unknown as AnyNode[]);
					const ids = allNodes.map(n => n.id as string);
					expect(new Set(ids).size).toBe(ids.length);

					for (const node of ast.nodes) {
						expect(node.raw.length).toBe(node.end - node.start);
					}
				});
			}
		}
	});
});
