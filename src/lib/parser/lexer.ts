import type { Flavor } from './flavors';
import { getFlavorConfig } from './flavors';

export type TokenType =
	| 'LITERAL'
	| 'DOT'
	| 'PIPE'
	| 'LPAREN'
	| 'RPAREN'
	| 'LBRACKET'
	| 'RBRACKET'
	| 'QUANTIFIER'
	| 'ANCHOR'
	| 'ESCAPE_SEQUENCE'
	| 'GROUP_MODIFIER'
	| 'CHAR_CLASS_CONTENT'
	| 'EOF';

export interface Token {
	type: TokenType;
	value: string;
	start: number;
	end: number;
}

export class Lexer {
	private pos = 0;
	private tokens: Token[] = [];
	private source: string;
	private flavor: Flavor;

	constructor(source: string, flavor: Flavor) {
		this.source = source;
		this.flavor = flavor;
	}

	tokenize(): Token[] {
		this.tokens = [];
		this.pos = 0;
		while (this.pos < this.source.length) {
			this.readToken();
		}
		this.tokens.push({ type: 'EOF', value: '', start: this.pos, end: this.pos });
		return this.tokens;
	}

	private readToken() {
		const ch = this.source[this.pos];
		const start = this.pos;

		switch (ch) {
			case '\\':
				this.readEscape(start);
				break;
			case '.':
				this.tokens.push({ type: 'DOT', value: '.', start, end: start + 1 });
				this.pos++;
				break;
			case '|':
				this.tokens.push({ type: 'PIPE', value: '|', start, end: start + 1 });
				this.pos++;
				break;
			case '(':
				this.readGroup(start);
				break;
			case ')':
				this.tokens.push({ type: 'RPAREN', value: ')', start, end: start + 1 });
				this.pos++;
				break;
			case '[':
				this.tokens.push({ type: 'LBRACKET', value: '[', start, end: start + 1 });
				this.pos++;
				break;
			case ']':
				this.tokens.push({ type: 'RBRACKET', value: ']', start, end: start + 1 });
				this.pos++;
				break;
			case '^':
				this.tokens.push({ type: 'ANCHOR', value: '^', start, end: start + 1 });
				this.pos++;
				break;
			case '$':
				this.tokens.push({ type: 'ANCHOR', value: '$', start, end: start + 1 });
				this.pos++;
				break;
			case '*':
			case '+':
			case '?':
				this.readQuantifier(start, ch);
				break;
			case '{':
				this.readBraceQuantifier(start);
				break;
			default:
				this.tokens.push({ type: 'LITERAL', value: ch, start, end: start + 1 });
				this.pos++;
		}
	}

	private readEscape(start: number) {
		this.pos++; // skip backslash
		if (this.pos >= this.source.length) {
			this.tokens.push({ type: 'LITERAL', value: '\\', start, end: this.pos });
			return;
		}
		const ch = this.source[this.pos];
		if ('dDwWsS'.includes(ch)) {
			this.tokens.push({
				type: 'ESCAPE_SEQUENCE',
				value: '\\' + ch,
				start,
				end: this.pos + 1
			});
			this.pos++;
		} else if (ch === 'b' || ch === 'B') {
			this.tokens.push({ type: 'ANCHOR', value: '\\' + ch, start, end: this.pos + 1 });
			this.pos++;
		} else if (ch === 'p' || ch === 'P') {
			this.readUnicodeProperty(start, ch);
		} else if (ch === 'k') {
			this.readNamedBackref(start);
		} else if (ch >= '1' && ch <= '9') {
			this.tokens.push({
				type: 'ESCAPE_SEQUENCE',
				value: '\\' + ch,
				start,
				end: this.pos + 1
			});
			this.pos++;
		} else {
			this.tokens.push({
				type: 'ESCAPE_SEQUENCE',
				value: '\\' + ch,
				start,
				end: this.pos + 1
			});
			this.pos++;
		}
	}

	private readUnicodeProperty(start: number, ch: string) {
		this.pos++; // skip p/P
		if (this.pos < this.source.length && this.source[this.pos] === '{') {
			this.pos++;
			while (this.pos < this.source.length && this.source[this.pos] !== '}') {
				this.pos++;
			}
			if (this.pos < this.source.length) {
				this.pos++; // skip }
			}
			this.tokens.push({
				type: 'ESCAPE_SEQUENCE',
				value: this.source.slice(start, this.pos),
				start,
				end: this.pos
			});
		} else {
			this.tokens.push({
				type: 'ESCAPE_SEQUENCE',
				value: '\\' + ch,
				start,
				end: this.pos
			});
		}
	}

	private readNamedBackref(start: number) {
		this.pos++; // skip k
		if (
			this.pos < this.source.length &&
			(this.source[this.pos] === '<' || this.source[this.pos] === "'")
		) {
			const closer = this.source[this.pos] === '<' ? '>' : "'";
			this.pos++;
			while (this.pos < this.source.length && this.source[this.pos] !== closer) {
				this.pos++;
			}
			if (this.pos < this.source.length) {
				this.pos++; // skip closer
			}
			this.tokens.push({
				type: 'ESCAPE_SEQUENCE',
				value: this.source.slice(start, this.pos),
				start,
				end: this.pos
			});
		} else {
			this.tokens.push({
				type: 'ESCAPE_SEQUENCE',
				value: '\\k',
				start,
				end: this.pos
			});
		}
	}

	private readGroup(start: number) {
		this.pos++; // skip (
		if (this.pos < this.source.length && this.source[this.pos] === '?') {
			const lookAhead = this.source.slice(this.pos);
			const config = getFlavorConfig(this.flavor);

			// Check for lookaround
			if (lookAhead.startsWith('?=') || lookAhead.startsWith('?!')) {
				this.tokens.push({
					type: 'LPAREN',
					value: '(' + lookAhead.slice(0, 2),
					start,
					end: start + 3
				});
				this.pos += 2;
				return;
			}
			if (lookAhead.startsWith('?<=') || lookAhead.startsWith('?<!')) {
				this.tokens.push({
					type: 'LPAREN',
					value: '(' + lookAhead.slice(0, 3),
					start,
					end: start + 4
				});
				this.pos += 3;
				return;
			}
			if (lookAhead.startsWith('?:')) {
				this.tokens.push({
					type: 'LPAREN',
					value: '(?:',
					start,
					end: start + 3
				});
				this.pos += 2;
				return;
			}

			// Named groups
			for (const syntax of config.namedGroupSyntax) {
				const syntaxWithoutParen = syntax.slice(1); // Remove leading (
				if (lookAhead.startsWith(syntaxWithoutParen)) {
					// Find the closing > or '
					const closer = syntaxWithoutParen.endsWith('<')
						? '>'
						: syntaxWithoutParen.endsWith("'")
							? "'"
							: '>';
					this.pos += syntaxWithoutParen.length;
					const nameStart = this.pos;
					while (this.pos < this.source.length && this.source[this.pos] !== closer) {
						this.pos++;
					}
					const name = this.source.slice(nameStart, this.pos);
					if (this.pos < this.source.length) {
						this.pos++; // skip closer
					}
					this.tokens.push({
						type: 'LPAREN',
						value: '(' + syntaxWithoutParen + name + closer,
						start,
						end: this.pos
					});
					return;
				}
			}

			// Python backreference (?P=name)
			if (this.flavor === 'python' && lookAhead.startsWith('?P=')) {
				this.pos += 3;
				const nameStart = this.pos;
				while (this.pos < this.source.length && this.source[this.pos] !== ')') {
					this.pos++;
				}
				const name = this.source.slice(nameStart, this.pos);
				this.tokens.push({
					type: 'ESCAPE_SEQUENCE',
					value: '(?P=' + name + ')',
					start,
					end: this.pos + 1
				});
				if (this.pos < this.source.length) this.pos++; // skip )
				return;
			}

			// Fallback: non-capturing or unknown modifier
			this.tokens.push({ type: 'LPAREN', value: '(', start, end: start + 1 });
		} else {
			this.tokens.push({ type: 'LPAREN', value: '(', start, end: start + 1 });
		}
	}

	private readQuantifier(start: number, ch: string) {
		this.pos++;
		let lazy = false;
		let possessive = false;
		if (this.pos < this.source.length && this.source[this.pos] === '?') {
			lazy = true;
			this.pos++;
		} else if (
			this.pos < this.source.length &&
			this.source[this.pos] === '+' &&
			getFlavorConfig(this.flavor).possessiveQuantifiers
		) {
			possessive = true;
			this.pos++;
		}
		let value = ch;
		if (lazy) value += '?';
		if (possessive) value += '+';
		this.tokens.push({ type: 'QUANTIFIER', value, start, end: this.pos });
	}

	private readBraceQuantifier(start: number) {
		const match = this.source.slice(this.pos).match(/^\{(\d+)(?:,(\d*))?\}/);
		if (match) {
			this.pos += match[0].length;
			let value = match[0];
			if (this.pos < this.source.length && this.source[this.pos] === '?') {
				value += '?';
				this.pos++;
			} else if (
				this.pos < this.source.length &&
				this.source[this.pos] === '+' &&
				getFlavorConfig(this.flavor).possessiveQuantifiers
			) {
				value += '+';
				this.pos++;
			}
			this.tokens.push({ type: 'QUANTIFIER', value, start, end: this.pos });
		} else {
			this.tokens.push({ type: 'LITERAL', value: '{', start, end: start + 1 });
			this.pos++;
		}
	}
}
