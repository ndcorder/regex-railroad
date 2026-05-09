import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { computeLayout, type LayoutNode } from '../../src/lib/diagram/layout';
import { renderToSVG } from '../../src/lib/diagram/render';
import { lightTheme } from '../../src/lib/diagram/themes';
import { explain } from '../../src/lib/explain/explainer';
import { analyzeBacktracking } from '../../src/lib/engine/backtrack-detect';
import { patterns } from '../../src/lib/library/patterns';

function collectAstIds(node: LayoutNode): string[] {
	const ids: string[] = [];
	if (node.astNodeId) ids.push(node.astNodeId);
	if (node.children) {
		for (const child of node.children) {
			ids.push(...collectAstIds(child));
		}
	}
	return ids;
}

function collectAstIdsFromAst(nodes: import('../../src/lib/parser/ast').ASTNode[]): string[] {
	const ids: string[] = [];
	for (const node of nodes) {
		ids.push(node.id);
		if ('children' in node && Array.isArray((node as any).children)) {
			ids.push(...collectAstIdsFromAst((node as any).children));
		}
		if ('child' in node && (node as any).child) {
			ids.push(...collectAstIdsFromAst([(node as any).child]));
		}
		if ('alternatives' in node && Array.isArray((node as any).alternatives)) {
			for (const alt of (node as any).alternatives) {
				ids.push(...collectAstIdsFromAst(alt));
			}
		}
	}
	return ids;
}

function pipeline(pattern: string) {
	const ast = parse(pattern, 'js');
	const layout = computeLayout(ast.nodes);
	const svg = renderToSVG(layout, lightTheme);
	const entries = explain(ast.nodes);
	const analysis = analyzeBacktracking(ast.nodes);
	return { ast, layout, svg, entries, analysis };
}

describe('Pipeline Integration', () => {
	// ══════════════════════════════════════════════
	// Pipeline Consistency (40 diverse patterns)
	// ══════════════════════════════════════════════

	const diversePatterns = [
		{ name: 'empty', pattern: '' },
		{ name: 'single literal', pattern: 'a' },
		{ name: 'multiple literals', pattern: 'abcdef' },
		{ name: 'dot', pattern: '.' },
		{ name: 'anchor ^', pattern: '^' },
		{ name: 'anchor $', pattern: '$' },
		{ name: 'anchored literal', pattern: '^abc$' },
		{ name: 'word boundary', pattern: '\\bword\\b' },
		{ name: 'special class \\d', pattern: '\\d' },
		{ name: 'special class \\w', pattern: '\\w+' },
		{ name: 'special class \\s', pattern: '\\s*' },
		{ name: 'char class [a-z]', pattern: '[a-z]' },
		{ name: 'negated class [^abc]', pattern: '[^abc]' },
		{ name: 'multi-range class', pattern: '[a-zA-Z0-9]' },
		{ name: 'star quantifier', pattern: 'a*' },
		{ name: 'plus quantifier', pattern: 'a+' },
		{ name: 'optional quantifier', pattern: 'a?' },
		{ name: 'bounded {3}', pattern: 'a{3}' },
		{ name: 'bounded {2,5}', pattern: 'a{2,5}' },
		{ name: 'unbounded {3,}', pattern: 'a{3,}' },
		{ name: 'lazy +?', pattern: 'a+?' },
		{ name: 'capturing group', pattern: '(abc)' },
		{ name: 'non-capturing group', pattern: '(?:abc)' },
		{ name: 'named group', pattern: '(?<name>abc)' },
		{ name: 'alternation', pattern: 'a|b' },
		{ name: '3-way alternation', pattern: 'a|b|c' },
		{ name: 'positive lookahead', pattern: '(?=a)' },
		{ name: 'negative lookahead', pattern: '(?!a)' },
		{ name: 'positive lookbehind', pattern: '(?<=a)' },
		{ name: 'negative lookbehind', pattern: '(?<!a)' },
		{ name: 'backreference', pattern: '(a)\\1' },
		{ name: 'named backref', pattern: '(?<x>a)\\k<x>' },
		{ name: 'unicode property', pattern: '\\p{Letter}' },
		{ name: 'negated unicode', pattern: '\\P{Number}' },
		{ name: 'group in loop', pattern: '(a)+' },
		{ name: 'branch in group', pattern: '(a|b)' },
		{ name: 'complex combo', pattern: '^(a|b)+\\d{2,4}$' },
		{ name: 'nested groups', pattern: '((a)(b))' },
		{ name: 'lookahead combo', pattern: '(?=.*[A-Z])(?=.*\\d).{8,}' },
		{ name: 'email-like', pattern: '[a-z]+@[a-z]+\\.[a-z]+' },
	];

	describe('Pipeline Consistency', () => {
		for (const { name, pattern } of diversePatterns) {
			test(`"${name}" — parse produces no errors`, () => {
				const { ast } = pipeline(pattern);
				expect(ast.errors).toHaveLength(0);
			});
		}

		for (const { name, pattern } of diversePatterns) {
			test(`"${name}" — full pipeline runs without error`, () => {
				expect(() => pipeline(pattern)).not.toThrow();
			});
		}

		for (const { name, pattern } of diversePatterns) {
			test(`"${name}" — SVG is valid and analysis level is valid`, () => {
				const { svg, analysis } = pipeline(pattern);
				expect(svg).toMatch(/^<svg/);
				expect(svg).toMatch(/<\/svg>$/);
				expect(['safe', 'info', 'warning', 'danger']).toContain(analysis.level);
			});
		}
	});

	// ══════════════════════════════════════════════
	// Cross-Module ID Linking
	// ══════════════════════════════════════════════

	describe('Cross-Module ID Linking', () => {
		const idPatterns = [
			'a',
			'a+',
			'(a)',
			'(a|b)',
			'^a$',
			'[a-z]+',
			'\\d{3}',
			'(?=a)',
			'(a)\\1',
			'(?<name>x)',
			'^(a|b)+\\d$',
			'((a)(b))',
			'(?:a|b)+',
			'(?=.*\\d).{8,}',
			'a+b*c?',
			'[a-z]+@[a-z]+',
			'(a+|b)+',
			'(?<=x)y',
			'\\w+\\.\\w+',
			'\\p{Letter}+',
		];

		for (const pattern of idPatterns) {
			test(`"${pattern}" — AST node IDs appear in layout`, () => {
				const ast = parse(pattern, 'js');
				const layout = computeLayout(ast.nodes);
				const astIds = new Set(collectAstIdsFromAst(ast.nodes));
				const layoutIds = new Set(collectAstIds(layout).filter(id => id !== ''));
				for (const id of layoutIds) {
					expect(astIds.has(id)).toBe(true);
				}
			});
		}

		for (const pattern of idPatterns) {
			test(`"${pattern}" — AST node IDs appear in SVG data-ast-id`, () => {
				const ast = parse(pattern, 'js');
				const layout = computeLayout(ast.nodes);
				const svg = renderToSVG(layout, lightTheme);
				const astIds = new Set(collectAstIdsFromAst(ast.nodes));
				const svgIdMatches = svg.match(/data-ast-id="([^"]+)"/g) || [];
				const svgIds = svgIdMatches.map(m => m.match(/"([^"]+)"/)![1]).filter(id => id !== '');
				for (const id of svgIds) {
					expect(astIds.has(id)).toBe(true);
				}
			});
		}

		for (const pattern of idPatterns) {
			test(`"${pattern}" — explainer IDs are from AST`, () => {
				const ast = parse(pattern, 'js');
				const entries = explain(ast.nodes);
				const astIds = new Set(collectAstIdsFromAst(ast.nodes));
				for (const entry of entries) {
					// alternation alt entries have synthetic IDs like n0_alt0
					const baseId = entry.astNodeId.replace(/_alt\d+$/, '');
					expect(astIds.has(baseId)).toBe(true);
				}
			});
		}
	});

	// ══════════════════════════════════════════════
	// Every Library Pattern Through the Pipeline
	// ══════════════════════════════════════════════

	describe('Library Patterns Through Pipeline', () => {
		for (const pat of patterns) {
			test(`"${pat.name}" — no parse errors`, () => {
				const ast = parse(pat.pattern, pat.flavor);
				expect(ast.errors).toHaveLength(0);
			});

			test(`"${pat.name}" — layout doesn't throw`, () => {
				const ast = parse(pat.pattern, pat.flavor);
				expect(() => computeLayout(ast.nodes)).not.toThrow();
			});

			test(`"${pat.name}" — renders valid SVG`, () => {
				const ast = parse(pat.pattern, pat.flavor);
				const layout = computeLayout(ast.nodes);
				const svg = renderToSVG(layout, lightTheme);
				expect(svg).toMatch(/^<svg/);
				expect(svg).toMatch(/<\/svg>$/);
			});

			test(`"${pat.name}" — explain produces entries`, () => {
				const ast = parse(pat.pattern, pat.flavor);
				const entries = explain(ast.nodes);
				expect(entries.length).toBeGreaterThan(0);
			});

			test(`"${pat.name}" — backtracking analysis valid`, () => {
				const ast = parse(pat.pattern, pat.flavor);
				const analysis = analyzeBacktracking(ast.nodes);
				expect(['safe', 'info', 'warning', 'danger']).toContain(analysis.level);
				expect(Array.isArray(analysis.issues)).toBe(true);
			});
		}
	});

	// ══════════════════════════════════════════════
	// Error Pattern Pipeline
	// ══════════════════════════════════════════════

	describe('Error Pattern Pipeline', () => {
		const errorPatterns = [
			{ name: 'unclosed group', pattern: '(abc' },
			{ name: 'extra close paren', pattern: 'abc)' },
			{ name: 'unclosed char class', pattern: '[abc' },
			{ name: 'lone backslash', pattern: 'a\\' },
			{ name: 'nested unclosed', pattern: '((a)' },
			{ name: 'empty group', pattern: '()' },
			{ name: 'empty alternation', pattern: '|' },
			{ name: 'quantifier on nothing at start', pattern: '+abc' },
			{ name: 'double quantifier', pattern: 'a++' },
			{ name: 'unclosed lookahead', pattern: '(?=abc' },
			{ name: 'empty char class', pattern: '[]' },
			{ name: 'just a pipe', pattern: 'a||b' },
			{ name: 'unclosed named group', pattern: '(?<name' },
			{ name: 'multiple unclosed', pattern: '(((a' },
			{ name: 'stray backslash mid-pattern', pattern: 'a\\bc' },
		];

		for (const { name, pattern } of errorPatterns) {
			test(`"${name}" — parse does not throw`, () => {
				expect(() => parse(pattern, 'js')).not.toThrow();
			});
		}

		for (const { name, pattern } of errorPatterns) {
			test(`"${name}" — layout does not throw on partial AST`, () => {
				const ast = parse(pattern, 'js');
				expect(() => computeLayout(ast.nodes)).not.toThrow();
			});
		}

		for (const { name, pattern } of errorPatterns) {
			test(`"${name}" — render does not throw on partial AST`, () => {
				const ast = parse(pattern, 'js');
				const layout = computeLayout(ast.nodes);
				expect(() => renderToSVG(layout, lightTheme)).not.toThrow();
			});
		}

		for (const { name, pattern } of errorPatterns) {
			test(`"${name}" — explain does not throw on partial AST`, () => {
				const ast = parse(pattern, 'js');
				expect(() => explain(ast.nodes)).not.toThrow();
			});
		}

		for (const { name, pattern } of errorPatterns) {
			test(`"${name}" — analyze does not throw on partial AST`, () => {
				const ast = parse(pattern, 'js');
				expect(() => analyzeBacktracking(ast.nodes)).not.toThrow();
			});
		}
	});
});
