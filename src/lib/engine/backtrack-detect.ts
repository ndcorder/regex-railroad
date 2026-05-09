import type { ASTNode } from '../parser/ast';

export interface BacktrackIssue {
	astNodeId: string;
	description: string;
	severity: 'info' | 'warning' | 'danger';
}

export interface BacktrackAnalysis {
	level: 'safe' | 'info' | 'warning' | 'danger';
	issues: BacktrackIssue[];
}

export function analyzeBacktracking(nodes: ASTNode[]): BacktrackAnalysis {
	const issues: BacktrackIssue[] = [];
	analyzeNodes(nodes, issues, false);

	let level: 'safe' | 'info' | 'warning' | 'danger' = 'safe';
	for (const issue of issues) {
		if (issue.severity === 'danger') {
			level = 'danger';
			break;
		}
		if (issue.severity === 'warning') level = 'warning';
		else if (issue.severity === 'info' && level === 'safe') level = 'info';
	}

	return { level, issues };
}

function analyzeNodes(nodes: ASTNode[], issues: BacktrackIssue[], underQuantifier: boolean) {
	for (const node of nodes) {
		analyzeNode(node, issues, underQuantifier);
	}
}

function analyzeNode(node: ASTNode, issues: BacktrackIssue[], underQuantifier: boolean) {
	switch (node.type) {
		case 'quantifier': {
			const isUnbounded = node.max === null || node.max > 10;

			// Check for nested quantifiers (child contains a quantifier)
			if (isUnbounded && containsQuantifier(node.child)) {
				issues.push({
					astNodeId: node.id,
					description: 'Nested quantifiers can cause catastrophic backtracking',
					severity: 'danger'
				});
			}

			// Check for star-of-optional: (a?)*  or (a*)*
			if (isUnbounded && isOptionalOrStarChild(node.child)) {
				issues.push({
					astNodeId: node.id,
					description:
						'Quantifier on expression that can match empty string — possible catastrophic backtracking',
					severity: 'danger'
				});
			}

			// If already under a quantifier, nested quantifier is dangerous
			if (underQuantifier && isUnbounded) {
				issues.push({
					astNodeId: node.id,
					description: 'Nested unbounded quantifier detected',
					severity: 'danger'
				});
			}

			// Check for overlapping alternation under quantifier
			if (isUnbounded && hasOverlappingAlternation(node.child)) {
				issues.push({
					astNodeId: node.id,
					description: 'Overlapping alternatives under quantifier may cause excessive backtracking',
					severity: 'warning'
				});
			}

			analyzeNode(node.child, issues, isUnbounded);
			break;
		}
		case 'group':
			analyzeNodes(node.children, issues, underQuantifier);
			break;
		case 'alternation':
			for (const alt of node.alternatives) {
				analyzeNodes(alt, issues, underQuantifier);
			}
			break;
		case 'lookaround':
			analyzeNodes(node.children, issues, false);
			break;
	}
}

function containsQuantifier(node: ASTNode): boolean {
	if (node.type === 'quantifier') return true;
	if (node.type === 'group') return node.children.some(containsQuantifier);
	if (node.type === 'alternation')
		return node.alternatives.some((alt) => alt.some(containsQuantifier));
	return false;
}

function isOptionalOrStarChild(node: ASTNode): boolean {
	if (node.type === 'quantifier' && node.min === 0) return true;
	if (node.type === 'group') {
		// Group with all children optional
		return node.children.every((child) => {
			if (child.type === 'quantifier' && child.min === 0) return true;
			return false;
		});
	}
	if (node.type === 'alternation') {
		// If any alternative can match empty
		return node.alternatives.some(
			(alt) => alt.length === 0 || alt.every((n) => n.type === 'quantifier' && n.min === 0)
		);
	}
	return false;
}

function hasOverlappingAlternation(node: ASTNode): boolean {
	if (node.type === 'alternation') {
		// Simple check: see if any alternatives share a common first character
		const firstChars: Set<string>[] = node.alternatives.map((alt) => getFirstChars(alt));
		for (let i = 0; i < firstChars.length; i++) {
			for (let j = i + 1; j < firstChars.length; j++) {
				for (const ch of firstChars[i]) {
					if (firstChars[j].has(ch)) return true;
				}
			}
		}
	}
	if (node.type === 'group') {
		return node.children.some(hasOverlappingAlternation);
	}
	return false;
}

function getFirstChars(nodes: ASTNode[]): Set<string> {
	const chars = new Set<string>();
	if (nodes.length === 0) return chars;
	const first = nodes[0];
	if (first.type === 'literal') {
		chars.add(first.char);
	} else if (first.type === 'specialClass') {
		// \d, \w, etc. overlap with lots of chars
		chars.add('__special_' + first.name);
	} else if (first.type === 'charClass') {
		for (const m of first.members) {
			if (m.type === 'literal') chars.add(m.char);
			else if (m.type === 'range') {
				for (let c = m.from.charCodeAt(0); c <= m.to.charCodeAt(0); c++) {
					chars.add(String.fromCharCode(c));
				}
			}
		}
	} else if (first.type === 'dot') {
		chars.add('__any__');
	}
	return chars;
}
