import type { ASTNode } from '../parser/ast';

export interface LayoutNode {
	astNodeId: string;
	x: number;
	y: number;
	width: number;
	height: number;
	type: 'box' | 'branch' | 'loop' | 'container' | 'diamond' | 'connector';
	label?: string;
	children?: LayoutNode[];
	style?: Record<string, string>;
	groupNumber?: number;
	groupName?: string;
	containerLabel?: string;
	loopInfo?: { min: number; max: number | null; greedy: boolean };
}

const H_PAD = 12;
const V_PAD = 8;
const GAP = 16;
const BRANCH_GAP = 12;
const CONTAINER_PAD = 20;

function measureText(text: string): number {
	return Math.max(text.length * 8 + H_PAD * 2, 30);
}

export function computeLayout(nodes: ASTNode[]): LayoutNode {
	const root = layoutSequence(nodes, 0, 0);
	return root;
}

function layoutSequence(nodes: ASTNode[], x: number, y: number): LayoutNode {
	if (nodes.length === 0) {
		return {
			astNodeId: '',
			x,
			y,
			width: GAP,
			height: 30,
			type: 'connector'
		};
	}

	const children: LayoutNode[] = [];
	let currentX = x;
	let maxHeight = 0;

	for (const node of nodes) {
		const child = layoutNode(node, currentX, y);
		children.push(child);
		currentX += child.width + GAP;
		maxHeight = Math.max(maxHeight, child.height);
	}

	const totalWidth = currentX - x - GAP;

	// Center children vertically
	for (const child of children) {
		child.y = y + (maxHeight - child.height) / 2;
	}

	return {
		astNodeId: '',
		x,
		y,
		width: totalWidth,
		height: maxHeight,
		type: 'connector',
		children
	};
}

function layoutNode(node: ASTNode, x: number, y: number): LayoutNode {
	switch (node.type) {
		case 'literal':
			return layoutBox(node, x, y, node.escaped ? node.raw : node.char);
		case 'dot':
			return layoutBox(node, x, y, 'any char');
		case 'specialClass':
			return layoutBox(node, x, y, specialClassName(node.name));
		case 'unicodeProperty':
			return layoutBox(node, x, y, `\\p{${node.property}}`);
		case 'anchor':
			return layoutDiamond(node, x, y);
		case 'charClass':
			return layoutBox(node, x, y, charClassLabel(node));
		case 'group':
			return layoutContainer(node, x, y);
		case 'alternation':
			return layoutBranch(node, x, y);
		case 'quantifier':
			return layoutLoop(node, x, y);
		case 'lookaround':
			return layoutLookaround(node, x, y);
		case 'backreference':
			return layoutBox(node, x, y, `\\${node.ref}`);
		default: {
			const _n: never = node;
			return layoutBox(_n as ASTNode, x, y, (node as ASTNode).raw);
		}
	}
}

function layoutBox(node: ASTNode, x: number, y: number, label: string): LayoutNode {
	const width = measureText(label);
	const height = 30;
	return {
		astNodeId: node.id,
		x,
		y,
		width,
		height,
		type: 'box',
		label
	};
}

function layoutDiamond(node: ASTNode, x: number, y: number): LayoutNode {
	const labels: Record<string, string> = {
		start: '^',
		end: '$',
		wordBoundary: '\\b',
		nonWordBoundary: '\\B'
	};
	const label = labels[(node as { kind: string }).kind] || node.raw;
	return {
		astNodeId: node.id,
		x,
		y,
		width: 36,
		height: 36,
		type: 'diamond',
		label
	};
}

function layoutContainer(node: ASTNode & { type: 'group' }, x: number, y: number): LayoutNode {
	const inner = layoutSequence(node.children, x + CONTAINER_PAD, y + CONTAINER_PAD + 12);
	const containerLabel =
		node.kind === 'capturing'
			? `Group #${node.number}`
			: node.kind === 'named'
				? `Group "${node.name}"`
				: 'Non-capturing';
	return {
		astNodeId: node.id,
		x,
		y,
		width: inner.width + CONTAINER_PAD * 2,
		height: inner.height + CONTAINER_PAD * 2 + 12,
		type: 'container',
		containerLabel,
		children: [inner],
		groupNumber: node.number,
		groupName: node.name
	};
}

function layoutBranch(node: ASTNode & { type: 'alternation' }, x: number, y: number): LayoutNode {
	const branches: LayoutNode[] = [];
	let maxWidth = 0;
	let totalHeight = 0;

	for (let i = 0; i < node.alternatives.length; i++) {
		const branch = layoutSequence(node.alternatives[i], 0, 0);
		branches.push(branch);
		maxWidth = Math.max(maxWidth, branch.width);
		totalHeight += branch.height;
		if (i < node.alternatives.length - 1) totalHeight += BRANCH_GAP;
	}

	// Position branches with common entry/exit
	const margin = 20;
	let currentY = y;
	for (const branch of branches) {
		branch.x = x + margin + (maxWidth - branch.width) / 2;
		branch.y = currentY;
		currentY += branch.height + BRANCH_GAP;
	}

	return {
		astNodeId: node.id,
		x,
		y,
		width: maxWidth + margin * 2,
		height: totalHeight,
		type: 'branch',
		children: branches
	};
}

function layoutLoop(node: ASTNode & { type: 'quantifier' }, x: number, y: number): LayoutNode {
	const child = layoutNode(node.child, x + GAP, y);
	const loopHeight = 20;
	return {
		astNodeId: node.id,
		x,
		y,
		width: child.width + GAP * 2,
		height: child.height + loopHeight + V_PAD,
		type: 'loop',
		children: [child],
		loopInfo: { min: node.min, max: node.max, greedy: node.greedy },
		label: quantifierLabel(node.min, node.max, node.greedy)
	};
}

function layoutLookaround(
	node: ASTNode & { type: 'lookaround' },
	x: number,
	y: number
): LayoutNode {
	const inner = layoutSequence(node.children, x + CONTAINER_PAD, y + CONTAINER_PAD + 12);
	const dirLabel = node.direction === 'ahead' ? 'lookahead' : 'lookbehind';
	const polLabel = node.positive ? 'Positive' : 'Negative';
	return {
		astNodeId: node.id,
		x,
		y,
		width: inner.width + CONTAINER_PAD * 2,
		height: inner.height + CONTAINER_PAD * 2 + 12,
		type: 'container',
		containerLabel: `${polLabel} ${dirLabel}`,
		children: [inner],
		style: { strokeDasharray: '5,3' }
	};
}

function specialClassName(name: string): string {
	const map: Record<string, string> = {
		d: 'digit [0-9]',
		D: 'non-digit',
		w: 'word [A-Za-z0-9_]',
		W: 'non-word',
		s: 'whitespace',
		S: 'non-whitespace'
	};
	return map[name] || `\\${name}`;
}

function charClassLabel(node: {
	negated: boolean;
	members: { type: string; char?: string; from?: string; to?: string; name?: string }[];
}): string {
	const parts: string[] = [];
	for (const m of node.members) {
		if (m.type === 'literal') parts.push(m.char!);
		else if (m.type === 'range') parts.push(`${m.from}-${m.to}`);
		else if (m.type === 'class') parts.push(m.name!);
	}
	const inner = parts.join(', ');
	return node.negated ? `[^${inner}]` : `[${inner}]`;
}

function quantifierLabel(min: number, max: number | null, greedy: boolean): string {
	let base: string;
	if (min === 0 && max === null) base = '0+ times';
	else if (min === 1 && max === null) base = '1+ times';
	else if (min === 0 && max === 1) base = 'optional';
	else if (max === null) base = `${min}+ times`;
	else if (min === max) base = `exactly ${min}`;
	else base = `${min} to ${max} times`;
	return greedy ? base : `${base} (lazy)`;
}
