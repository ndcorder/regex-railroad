import type { ASTNode } from '../parser/ast';

export interface ExplanationEntry {
	astNodeId: string;
	fragment: string;
	description: string;
	groupInfo?: { number: number; name?: string };
	depth: number;
}

export function explain(nodes: ASTNode[]): ExplanationEntry[] {
	const entries: ExplanationEntry[] = [];
	explainNodes(nodes, entries, 0);
	return entries;
}

function explainNodes(nodes: ASTNode[], entries: ExplanationEntry[], depth: number) {
	for (const node of nodes) {
		explainNode(node, entries, depth);
	}
}

function explainNode(node: ASTNode, entries: ExplanationEntry[], depth: number) {
	switch (node.type) {
		case 'literal':
			entries.push({
				astNodeId: node.id,
				fragment: node.raw,
				description: node.escaped
					? `Match the character '${node.char}' (escaped)`
					: `Match '${node.char}'`,
				depth
			});
			break;

		case 'dot':
			entries.push({
				astNodeId: node.id,
				fragment: '.',
				description: 'Match any character (except newline)',
				depth
			});
			break;

		case 'specialClass':
			entries.push({
				astNodeId: node.id,
				fragment: node.raw,
				description: specialClassDescription(node.name),
				depth
			});
			break;

		case 'charClass': {
			const membersDesc = node.members
				.map((m) => {
					if (m.type === 'literal') return `'${m.char}'`;
					if (m.type === 'range') return `'${m.from}' to '${m.to}'`;
					if (m.type === 'class') return specialClassDescription(m.name.replace('\\', ''));
					return '';
				})
				.join(', ');
			entries.push({
				astNodeId: node.id,
				fragment: node.raw,
				description: node.negated
					? `Match any character NOT in: ${membersDesc}`
					: `Match any character in: ${membersDesc}`,
				depth
			});
			break;
		}

		case 'anchor':
			entries.push({
				astNodeId: node.id,
				fragment: node.raw,
				description: anchorDescription(node.kind),
				depth
			});
			break;

		case 'group': {
			let desc: string;
			let groupInfo: ExplanationEntry['groupInfo'];
			if (node.kind === 'capturing') {
				desc = `Capturing group #${node.number}:`;
				groupInfo = { number: node.number! };
			} else if (node.kind === 'named') {
				desc = `Named capturing group "${node.name}" (#${node.number}):`;
				groupInfo = { number: node.number!, name: node.name };
			} else {
				desc = 'Non-capturing group:';
			}
			entries.push({
				astNodeId: node.id,
				fragment: node.raw,
				description: desc,
				groupInfo,
				depth
			});
			explainNodes(node.children, entries, depth + 1);
			break;
		}

		case 'alternation':
			entries.push({
				astNodeId: node.id,
				fragment: node.raw,
				description: 'Match one of the following alternatives:',
				depth
			});
			for (let i = 0; i < node.alternatives.length; i++) {
				entries.push({
					astNodeId: node.id + '_alt' + i,
					fragment: '',
					description: `Alternative ${i + 1}:`,
					depth: depth + 1
				});
				explainNodes(node.alternatives[i], entries, depth + 2);
			}
			break;

		case 'quantifier': {
			const qDesc = quantifierDescription(node.min, node.max, node.greedy);
			entries.push({
				astNodeId: node.id,
				fragment: node.raw,
				description: qDesc,
				depth
			});
			explainNode(node.child, entries, depth + 1);
			break;
		}

		case 'lookaround': {
			const dir = node.direction === 'ahead' ? 'lookahead' : 'lookbehind';
			const pol = node.positive ? 'Positive' : 'Negative';
			entries.push({
				astNodeId: node.id,
				fragment: node.raw,
				description: `${pol} ${dir}: assert that what ${node.direction === 'ahead' ? 'follows' : 'precedes'} ${node.positive ? 'matches' : 'does not match'}:`,
				depth
			});
			explainNodes(node.children, entries, depth + 1);
			break;
		}

		case 'backreference':
			entries.push({
				astNodeId: node.id,
				fragment: node.raw,
				description: `Match the same text as captured by ${typeof node.ref === 'number' ? `group #${node.ref}` : `group "${node.ref}"`}`,
				depth
			});
			break;

		case 'unicodeProperty':
			entries.push({
				astNodeId: node.id,
				fragment: node.raw,
				description: `Match a character ${node.negated ? 'NOT ' : ''}with Unicode property "${node.property}"`,
				depth
			});
			break;
	}
}

function specialClassDescription(name: string): string {
	switch (name) {
		case 'd':
			return 'Match a digit (0-9)';
		case 'D':
			return 'Match a non-digit character';
		case 'w':
			return 'Match a word character (a-z, A-Z, 0-9, _)';
		case 'W':
			return 'Match a non-word character';
		case 's':
			return 'Match a whitespace character';
		case 'S':
			return 'Match a non-whitespace character';
		default:
			return `Match \\${name}`;
	}
}

function anchorDescription(kind: string): string {
	switch (kind) {
		case 'start':
			return 'Assert position at the start of the string';
		case 'end':
			return 'Assert position at the end of the string';
		case 'wordBoundary':
			return 'Assert position at a word boundary';
		case 'nonWordBoundary':
			return 'Assert position NOT at a word boundary';
		default:
			return `Anchor: ${kind}`;
	}
}

function quantifierDescription(min: number, max: number | null, greedy: boolean): string {
	let range: string;
	if (min === 0 && max === null) range = 'zero or more times';
	else if (min === 1 && max === null) range = 'one or more times';
	else if (min === 0 && max === 1) range = 'optionally (zero or one time)';
	else if (max === null) range = `${min} or more times`;
	else if (min === max) range = `exactly ${min} time${min === 1 ? '' : 's'}`;
	else range = `between ${min} and ${max} times`;

	return `Repeat ${range} (${greedy ? 'greedy' : 'lazy'})`;
}
