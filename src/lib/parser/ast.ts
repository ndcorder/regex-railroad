export interface BaseNode {
	id: string;
	type: string;
	start: number;
	end: number;
	raw: string;
}

export interface LiteralNode extends BaseNode {
	type: 'literal';
	char: string;
	escaped: boolean;
}

export interface DotNode extends BaseNode {
	type: 'dot';
}

export interface CharClassNode extends BaseNode {
	type: 'charClass';
	negated: boolean;
	members: CharClassMember[];
}

export type CharClassMember =
	| { type: 'literal'; char: string }
	| { type: 'range'; from: string; to: string }
	| { type: 'class'; name: string };

export interface AnchorNode extends BaseNode {
	type: 'anchor';
	kind: 'start' | 'end' | 'wordBoundary' | 'nonWordBoundary';
}

export interface GroupNode extends BaseNode {
	type: 'group';
	kind: 'capturing' | 'nonCapturing' | 'named';
	name?: string;
	number?: number;
	children: ASTNode[];
}

export interface AlternationNode extends BaseNode {
	type: 'alternation';
	alternatives: ASTNode[][];
}

export interface QuantifierNode extends BaseNode {
	type: 'quantifier';
	min: number;
	max: number | null;
	greedy: boolean;
	possessive: boolean;
	child: ASTNode;
}

export interface LookaroundNode extends BaseNode {
	type: 'lookaround';
	direction: 'ahead' | 'behind';
	positive: boolean;
	children: ASTNode[];
}

export interface BackreferenceNode extends BaseNode {
	type: 'backreference';
	ref: number | string;
}

export interface UnicodePropertyNode extends BaseNode {
	type: 'unicodeProperty';
	property: string;
	negated: boolean;
}

export interface SpecialClassNode extends BaseNode {
	type: 'specialClass';
	name: string; // 'd', 'D', 'w', 'W', 's', 'S'
}

export type ASTNode =
	| LiteralNode
	| DotNode
	| CharClassNode
	| AnchorNode
	| GroupNode
	| AlternationNode
	| QuantifierNode
	| LookaroundNode
	| BackreferenceNode
	| UnicodePropertyNode
	| SpecialClassNode;

export interface ParseError {
	position: number;
	message: string;
}

export interface ParseResult {
	nodes: ASTNode[];
	errors: ParseError[];
}
