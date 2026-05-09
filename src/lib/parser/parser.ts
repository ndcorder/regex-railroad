import type {
	ASTNode,
	ParseResult,
	ParseError,
	AlternationNode,
	QuantifierNode,
	GroupNode,
	CharClassNode,
	LookaroundNode,
	CharClassMember
} from './ast';
import { Lexer, type Token } from './lexer';
import type { Flavor } from './flavors';

let nodeIdCounter = 0;

function nextId(): string {
	return 'n' + nodeIdCounter++;
}

export function parse(source: string, flavor: Flavor): ParseResult {
	nodeIdCounter = 0;
	const lexer = new Lexer(source, flavor);
	const tokens = lexer.tokenize();
	const parser = new Parser(tokens, source, flavor);
	return parser.parse();
}

class Parser {
	private pos = 0;
	private tokens: Token[];
	private source: string;
	private flavor: Flavor;
	private errors: ParseError[] = [];
	private groupCount = 0;

	constructor(tokens: Token[], source: string, flavor: Flavor) {
		this.tokens = tokens;
		this.source = source;
		this.flavor = flavor;
	}

	parse(): ParseResult {
		const nodes = this.parseAlternation();
		return { nodes: nodes.length === 1 ? nodes : nodes, errors: this.errors };
	}

	private peek(): Token {
		return (
			this.tokens[this.pos] || {
				type: 'EOF',
				value: '',
				start: this.source.length,
				end: this.source.length
			}
		);
	}

	private advance(): Token {
		const token = this.peek();
		if (token.type !== 'EOF') this.pos++;
		return token;
	}

	private parseAlternation(): ASTNode[] {
		const first = this.parseConcatenation();

		if (this.peek().type !== 'PIPE') {
			return first;
		}

		const alternatives: ASTNode[][] = [first];
		const start = first.length > 0 ? first[0].start : this.peek().start;

		while (this.peek().type === 'PIPE') {
			this.advance(); // consume |
			alternatives.push(this.parseConcatenation());
		}

		const lastAlt = alternatives[alternatives.length - 1];
		const end = lastAlt.length > 0 ? lastAlt[lastAlt.length - 1].end : this.peek().start;

		const node: AlternationNode = {
			id: nextId(),
			type: 'alternation',
			start,
			end,
			raw: this.source.slice(start, end),
			alternatives
		};

		return [node];
	}

	private parseConcatenation(): ASTNode[] {
		const nodes: ASTNode[] = [];
		while (
			this.peek().type !== 'EOF' &&
			this.peek().type !== 'PIPE' &&
			this.peek().type !== 'RPAREN'
		) {
			const node = this.parseQuantified();
			if (node) nodes.push(node);
		}
		return nodes;
	}

	private parseQuantified(): ASTNode | null {
		const atom = this.parseAtom();
		if (!atom) return null;

		if (this.peek().type === 'QUANTIFIER') {
			const qToken = this.advance();
			const { min, max, greedy, possessive } = this.parseQuantifierValue(qToken.value);

			const node: QuantifierNode = {
				id: nextId(),
				type: 'quantifier',
				start: atom.start,
				end: qToken.end,
				raw: this.source.slice(atom.start, qToken.end),
				min,
				max,
				greedy,
				possessive,
				child: atom
			};
			return node;
		}

		return atom;
	}

	private parseQuantifierValue(value: string): {
		min: number;
		max: number | null;
		greedy: boolean;
		possessive: boolean;
	} {
		let greedy = true;
		let possessive = false;
		let base = value;

		// Only strip trailing ? for laziness if the base quantifier is more than just '?'
		if (base.length > 1 && base.endsWith('?')) {
			greedy = false;
			base = base.slice(0, -1);
		} else if (base.endsWith('+') && base.length > 1 && base[0] !== '{') {
			possessive = true;
			base = base.slice(0, -1);
		} else if (base.endsWith('+') && base.endsWith('}+')) {
			possessive = true;
			base = base.slice(0, -1);
		}

		switch (base) {
			case '*':
				return { min: 0, max: null, greedy, possessive };
			case '+':
				return { min: 1, max: null, greedy, possessive };
			case '?':
				return { min: 0, max: 1, greedy, possessive };
			default: {
				// {n}, {n,}, {n,m}
				const match = base.match(/^\{(\d+)(?:,(\d*))?\}$/);
				if (match) {
					const min = parseInt(match[1], 10);
					if (match[2] === undefined && !base.includes(',')) {
						return { min, max: min, greedy, possessive };
					}
					const max = match[2] === '' ? null : parseInt(match[2], 10);
					return { min, max, greedy, possessive };
				}
				return { min: 0, max: null, greedy, possessive };
			}
		}
	}

	private parseAtom(): ASTNode | null {
		const token = this.peek();

		switch (token.type) {
			case 'LITERAL':
				this.advance();
				return {
					id: nextId(),
					type: 'literal',
					start: token.start,
					end: token.end,
					raw: token.value,
					char: token.value,
					escaped: false
				};

			case 'DOT':
				this.advance();
				return {
					id: nextId(),
					type: 'dot',
					start: token.start,
					end: token.end,
					raw: '.'
				};

			case 'ANCHOR':
				this.advance();
				return {
					id: nextId(),
					type: 'anchor',
					start: token.start,
					end: token.end,
					raw: token.value,
					kind: this.anchorKind(token.value)
				};

			case 'ESCAPE_SEQUENCE':
				return this.parseEscapeSequence();

			case 'LBRACKET':
				return this.parseCharClass();

			case 'LPAREN':
				return this.parseGroup();

			case 'RPAREN':
				// Unmatched closing paren
				this.errors.push({ position: token.start, message: 'Unmatched closing parenthesis' });
				this.advance();
				return null;

			case 'EOF':
				return null;

			default:
				this.advance();
				return {
					id: nextId(),
					type: 'literal',
					start: token.start,
					end: token.end,
					raw: token.value,
					char: token.value,
					escaped: false
				};
		}
	}

	private anchorKind(value: string): 'start' | 'end' | 'wordBoundary' | 'nonWordBoundary' {
		switch (value) {
			case '^':
				return 'start';
			case '$':
				return 'end';
			case '\\b':
				return 'wordBoundary';
			case '\\B':
				return 'nonWordBoundary';
			default:
				return 'start';
		}
	}

	private parseEscapeSequence(): ASTNode {
		const token = this.advance();
		const value = token.value;

		// Special classes: \d, \D, \w, \W, \s, \S
		if (value.length === 2 && 'dDwWsS'.includes(value[1])) {
			return {
				id: nextId(),
				type: 'specialClass',
				start: token.start,
				end: token.end,
				raw: value,
				name: value[1]
			};
		}

		// Unicode property: \p{...} or \P{...}
		if (value.startsWith('\\p{') || value.startsWith('\\P{')) {
			return {
				id: nextId(),
				type: 'unicodeProperty',
				start: token.start,
				end: token.end,
				raw: value,
				property: value.slice(3, -1),
				negated: value[1] === 'P'
			};
		}

		// Backreference: \1-\9
		if (value.length === 2 && value[1] >= '1' && value[1] <= '9') {
			return {
				id: nextId(),
				type: 'backreference',
				start: token.start,
				end: token.end,
				raw: value,
				ref: parseInt(value[1], 10)
			};
		}

		// Named backreference: \k<name> or \k'name'
		if (value.startsWith('\\k<') || value.startsWith("\\k'")) {
			const name = value.slice(3, -1);
			return {
				id: nextId(),
				type: 'backreference',
				start: token.start,
				end: token.end,
				raw: value,
				ref: name
			};
		}

		// Python backreference: (?P=name)
		if (value.startsWith('(?P=')) {
			const name = value.slice(4, -1);
			return {
				id: nextId(),
				type: 'backreference',
				start: token.start,
				end: token.end,
				raw: value,
				ref: name
			};
		}

		// Regular escaped character
		return {
			id: nextId(),
			type: 'literal',
			start: token.start,
			end: token.end,
			raw: value,
			char: value.length === 2 ? value[1] : value,
			escaped: true
		};
	}

	private parseCharClass(): ASTNode {
		const startToken = this.advance(); // consume [
		const start = startToken.start;
		let negated = false;

		// Check for negation
		if (this.peek().type === 'ANCHOR' && this.peek().value === '^') {
			negated = true;
			this.advance();
		}

		const members: CharClassMember[] = [];

		while (this.peek().type !== 'RBRACKET' && this.peek().type !== 'EOF') {
			const member = this.parseCharClassMember();
			if (member) members.push(member);
		}

		let end: number;
		if (this.peek().type === 'RBRACKET') {
			end = this.advance().end;
		} else {
			this.errors.push({ position: start, message: 'Unclosed character class' });
			end = this.peek().start;
		}

		const node: CharClassNode = {
			id: nextId(),
			type: 'charClass',
			start,
			end,
			raw: this.source.slice(start, end),
			negated,
			members
		};
		return node;
	}

	private parseCharClassMember(): CharClassMember | null {
		const token = this.peek();

		if (
			token.type === 'ESCAPE_SEQUENCE' &&
			token.value.length === 2 &&
			'dDwWsS'.includes(token.value[1])
		) {
			this.advance();
			return { type: 'class', name: token.value };
		}

		// Get the character
		const ch = this.getCharClassChar();
		if (ch === null) return null;

		// Check for range: a-z
		if (this.peek().type !== 'RBRACKET' && this.peek().type !== 'EOF') {
			const next = this.peek();
			if (
				(next.type === 'LITERAL' && next.value === '-') ||
				(next.type === 'ESCAPE_SEQUENCE' && next.value === '\\-')
			) {
				// Could be a range
				const savedPos = this.pos;
				this.advance(); // consume -
				const endCh = this.getCharClassChar();
				if (endCh !== null) {
					return { type: 'range', from: ch, to: endCh };
				}
				// Not a valid range, backtrack
				this.pos = savedPos;
			}
		}

		return { type: 'literal', char: ch };
	}

	private getCharClassChar(): string | null {
		const token = this.peek();
		if (token.type === 'EOF' || token.type === 'RBRACKET') return null;

		this.advance();

		if (token.type === 'ESCAPE_SEQUENCE' && token.value.length === 2) {
			return token.value[1];
		}

		return token.value;
	}

	private parseGroup(): ASTNode {
		const token = this.advance(); // consume ( with modifier
		const start = token.start;
		const value = token.value;

		// Determine group type
		let kind: 'capturing' | 'nonCapturing' | 'named' = 'capturing';
		let name: string | undefined;
		let groupNumber: number | undefined;
		let isLookaround = false;
		let direction: 'ahead' | 'behind' = 'ahead';
		let positive = true;

		if (value.startsWith('(?:')) {
			kind = 'nonCapturing';
		} else if (value.startsWith('(?=')) {
			isLookaround = true;
			direction = 'ahead';
			positive = true;
		} else if (value.startsWith('(?!')) {
			isLookaround = true;
			direction = 'ahead';
			positive = false;
		} else if (value.startsWith('(?<=')) {
			isLookaround = true;
			direction = 'behind';
			positive = true;
		} else if (value.startsWith('(?<!')) {
			isLookaround = true;
			direction = 'behind';
			positive = false;
		} else if (value.startsWith('(?<') || value.startsWith("(?'") || value.startsWith('(?P<')) {
			kind = 'named';
			// Extract name
			if (value.startsWith('(?P<')) {
				name = value.slice(4, -1);
			} else if (value.startsWith('(?<')) {
				name = value.slice(3, -1);
			} else {
				name = value.slice(3, -1);
			}
			this.groupCount++;
			groupNumber = this.groupCount;
		} else if (value === '(') {
			kind = 'capturing';
			this.groupCount++;
			groupNumber = this.groupCount;
		}

		const children = this.parseAlternation();

		let end: number;
		if (this.peek().type === 'RPAREN') {
			end = this.advance().end;
		} else {
			this.errors.push({ position: start, message: 'Unmatched opening parenthesis (unmatched)' });
			end = this.peek().start;
		}

		if (isLookaround) {
			const node: LookaroundNode = {
				id: nextId(),
				type: 'lookaround',
				start,
				end,
				raw: this.source.slice(start, end),
				direction,
				positive,
				children
			};
			return node;
		}

		const node: GroupNode = {
			id: nextId(),
			type: 'group',
			start,
			end,
			raw: this.source.slice(start, end),
			kind,
			name,
			number: groupNumber,
			children
		};
		return node;
	}
}
