import { describe, test, expect } from 'vitest';
import { Lexer } from '../../src/lib/parser/lexer';

function lex(pattern: string, flavor: 'js' | 'python' | 'pcre' = 'js') {
	return new Lexer(pattern, flavor).tokenize();
}

describe('Lexer - Extended', () => {
	// ─── Escape Sequences ───────────────────────────────────────────

	describe('Escape Sequences', () => {
		describe('Special class escapes', () => {
			test('\\d produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\d');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\d' });
			});

			test('\\D produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\D');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\D' });
			});

			test('\\w produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\w');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\w' });
			});

			test('\\W produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\W');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\W' });
			});

			test('\\s produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\s');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\s' });
			});

			test('\\S produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\S');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\S' });
			});

			test('all six special classes in sequence', () => {
				const tokens = lex('\\d\\D\\w\\W\\s\\S');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\d' });
				expect(tokens[1]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\D' });
				expect(tokens[2]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\w' });
				expect(tokens[3]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\W' });
				expect(tokens[4]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\s' });
				expect(tokens[5]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\S' });
			});

			test('special class escape followed by literal', () => {
				const tokens = lex('\\da');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\d' });
				expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: 'a' });
			});

			test('literal followed by special class escape', () => {
				const tokens = lex('a\\w');
				expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: 'a' });
				expect(tokens[1]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\w' });
			});

			test('special class between literals', () => {
				const tokens = lex('a\\db');
				expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: 'a' });
				expect(tokens[1]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\d' });
				expect(tokens[2]).toMatchObject({ type: 'LITERAL', value: 'b' });
			});
		});

		describe('Boundary escapes', () => {
			test('\\b produces ANCHOR', () => {
				const tokens = lex('\\b');
				expect(tokens[0]).toMatchObject({ type: 'ANCHOR', value: '\\b' });
			});

			test('\\B produces ANCHOR', () => {
				const tokens = lex('\\B');
				expect(tokens[0]).toMatchObject({ type: 'ANCHOR', value: '\\B' });
			});

			test('\\b between literals', () => {
				const tokens = lex('a\\bz');
				expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: 'a' });
				expect(tokens[1]).toMatchObject({ type: 'ANCHOR', value: '\\b' });
				expect(tokens[2]).toMatchObject({ type: 'LITERAL', value: 'z' });
			});

			test('\\b and \\B in sequence', () => {
				const tokens = lex('\\b\\B');
				expect(tokens[0]).toMatchObject({ type: 'ANCHOR', value: '\\b' });
				expect(tokens[1]).toMatchObject({ type: 'ANCHOR', value: '\\B' });
			});
		});

		describe('Escaped metacharacters', () => {
			test('escaped dot', () => {
				const tokens = lex('\\.');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\.' });
			});

			test('escaped star', () => {
				const tokens = lex('\\*');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\*' });
			});

			test('escaped plus', () => {
				const tokens = lex('\\+');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\+' });
			});

			test('escaped question mark', () => {
				const tokens = lex('\\?');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\?' });
			});

			test('escaped open paren', () => {
				const tokens = lex('\\(');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\(' });
			});

			test('escaped close paren', () => {
				const tokens = lex('\\)');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\)' });
			});

			test('escaped open brace', () => {
				const tokens = lex('\\{');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\{' });
			});

			test('escaped close brace', () => {
				const tokens = lex('\\}');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\}' });
			});

			test('escaped open bracket', () => {
				const tokens = lex('\\[');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\[' });
			});

			test('escaped close bracket', () => {
				const tokens = lex('\\]');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\]' });
			});

			test('escaped pipe', () => {
				const tokens = lex('\\|');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\|' });
			});

			test('escaped caret', () => {
				const tokens = lex('\\^');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\^' });
			});

			test('escaped dollar', () => {
				const tokens = lex('\\$');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\$' });
			});

			test('escaped backslash', () => {
				const tokens = lex('\\\\');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\\\' });
			});
		});

		describe('Special character escapes', () => {
			test('\\n produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\n');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\n' });
			});

			test('\\r produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\r');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\r' });
			});

			test('\\t produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\t');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\t' });
			});

			test('\\f produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\f');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\f' });
			});

			test('\\v produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\v');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\v' });
			});

			test('\\0 produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\0');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\0' });
			});
		});

		describe('Hex and unicode-like escapes', () => {
			test('\\x produces ESCAPE_SEQUENCE for \\x only, remaining as literals', () => {
				const tokens = lex('\\x41');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\x' });
				expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: '4' });
				expect(tokens[2]).toMatchObject({ type: 'LITERAL', value: '1' });
			});

			test('\\x alone at end produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\x');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\x' });
				expect(tokens[1]).toMatchObject({ type: 'EOF' });
			});

			test('\\u produces ESCAPE_SEQUENCE for \\u only', () => {
				const tokens = lex('\\u0041');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\u' });
				expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: '0' });
			});

			test('\\a produces ESCAPE_SEQUENCE for non-special character', () => {
				const tokens = lex('\\a');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\a' });
			});

			test('\\c produces ESCAPE_SEQUENCE for non-special character', () => {
				const tokens = lex('\\c');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\c' });
			});

			test('\\e produces ESCAPE_SEQUENCE for non-special character', () => {
				const tokens = lex('\\e');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\e' });
			});
		});

		describe('Unicode property escapes', () => {
			test('\\p{Letter} produces ESCAPE_SEQUENCE with full value', () => {
				const tokens = lex('\\p{Letter}');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\p{Letter}' });
			});

			test('\\P{Number} produces ESCAPE_SEQUENCE with full value', () => {
				const tokens = lex('\\P{Number}');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\P{Number}' });
			});

			test('\\p{Script=Latin} includes the full property string', () => {
				const tokens = lex('\\p{Script=Latin}');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\p{Script=Latin}' });
			});

			test('\\p without opening brace produces short ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\p');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\p' });
			});

			test('\\P without opening brace produces short ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\P');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\P' });
			});

			test('\\p{} with empty property produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\p{}');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\p{}' });
			});

			test('\\p{abc without closing brace still produces token', () => {
				const tokens = lex('\\p{abc');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE' });
				expect(tokens[0].value).toContain('\\p{');
			});

			test('\\p followed by non-brace character', () => {
				const tokens = lex('\\pa');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\p' });
				expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: 'a' });
			});

			test('\\p{Ll} short property name', () => {
				const tokens = lex('\\p{Ll}');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\p{Ll}' });
			});

			test('unicode property followed by literal', () => {
				const tokens = lex('\\p{L}x');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\p{L}' });
				expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: 'x' });
			});
		});

		describe('Named backreference escapes', () => {
			test('\\k<name> produces ESCAPE_SEQUENCE with full value', () => {
				const tokens = lex('\\k<name>');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\k<name>' });
			});

			test('\\k<abc_123> with underscores and digits', () => {
				const tokens = lex('\\k<abc_123>');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\k<abc_123>' });
			});

			test("\\k'name' with single-quote delimiter", () => {
				const tokens = lex("\\k'name'");
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: "\\k'name'" });
			});

			test('\\k without delimiter produces short ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\k');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\k' });
			});

			test('\\k followed by non-delimiter character', () => {
				const tokens = lex('\\ka');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\k' });
				expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: 'a' });
			});

			test('\\k< without closing > still produces token', () => {
				const tokens = lex('\\k<abc');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE' });
				expect(tokens[0].value).toContain('\\k<');
			});

			test('\\k<> empty name', () => {
				const tokens = lex('\\k<>');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\k<>' });
			});

			test('named backreference followed by literal', () => {
				const tokens = lex('\\k<x>y');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\k<x>' });
				expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: 'y' });
			});
		});

		describe('Numeric backreference escapes', () => {
			test('\\1 produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\1');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\1' });
			});

			test('\\9 produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\9');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\9' });
			});

			test('\\5 produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\5');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\5' });
			});

			test('all single-digit backreferences 1-9', () => {
				for (let i = 1; i <= 9; i++) {
					const tokens = lex('\\' + i);
					expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\' + i });
				}
			});

			test('\\0 is not treated as backreference but as escape', () => {
				const tokens = lex('\\0');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\0' });
			});

			test('\\1 followed by digits are separate tokens', () => {
				const tokens = lex('\\14');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\1' });
				expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: '4' });
			});
		});

		describe('Escape edge cases', () => {
			test('backslash at end of input produces LITERAL', () => {
				const tokens = lex('\\');
				expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: '\\' });
			});

			test('backslash at end after literal', () => {
				const tokens = lex('a\\');
				expect(tokens).toHaveLength(3);
				expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: 'a' });
				expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: '\\' });
			});

			test('backslash followed by non-special char produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\z');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\z' });
			});

			test('backslash followed by digit 0 produces ESCAPE_SEQUENCE', () => {
				const tokens = lex('\\0');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\0' });
			});

			test('escaped hyphen', () => {
				const tokens = lex('\\-');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\-' });
			});

			test('escaped forward slash', () => {
				const tokens = lex('\\/');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\/' });
			});
		});
	});

	// ─── Character Class Tokenization ────────────────────────────────

	describe('Character Class Tokenization', () => {
		test('simple [abc] tokenizes brackets and contents', () => {
			const tokens = lex('[abc]');
			expect(tokens[0]).toMatchObject({ type: 'LBRACKET' });
			expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: 'a' });
			expect(tokens[2]).toMatchObject({ type: 'LITERAL', value: 'b' });
			expect(tokens[3]).toMatchObject({ type: 'LITERAL', value: 'c' });
			expect(tokens[4]).toMatchObject({ type: 'RBRACKET' });
		});

		test('negated [^abc] has ANCHOR for caret', () => {
			const tokens = lex('[^abc]');
			expect(tokens[0]).toMatchObject({ type: 'LBRACKET' });
			expect(tokens[1]).toMatchObject({ type: 'ANCHOR', value: '^' });
			expect(tokens[2]).toMatchObject({ type: 'LITERAL', value: 'a' });
		});

		test('[a-z] has hyphen as LITERAL', () => {
			const tokens = lex('[a-z]');
			expect(tokens[0]).toMatchObject({ type: 'LBRACKET' });
			expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: 'a' });
			expect(tokens[2]).toMatchObject({ type: 'LITERAL', value: '-' });
			expect(tokens[3]).toMatchObject({ type: 'LITERAL', value: 'z' });
			expect(tokens[4]).toMatchObject({ type: 'RBRACKET' });
		});

		test('[\\d\\w] has escape sequences inside brackets', () => {
			const tokens = lex('[\\d\\w]');
			expect(tokens[0]).toMatchObject({ type: 'LBRACKET' });
			expect(tokens[1]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\d' });
			expect(tokens[2]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\w' });
			expect(tokens[3]).toMatchObject({ type: 'RBRACKET' });
		});

		test('[\\]] has escaped close bracket', () => {
			const tokens = lex('[\\]]');
			expect(tokens[0]).toMatchObject({ type: 'LBRACKET' });
			expect(tokens[1]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\]' });
			expect(tokens[2]).toMatchObject({ type: 'RBRACKET' });
		});

		test('[\\[] has escaped open bracket', () => {
			const tokens = lex('[\\[]');
			expect(tokens[0]).toMatchObject({ type: 'LBRACKET' });
			expect(tokens[1]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\[' });
			expect(tokens[2]).toMatchObject({ type: 'RBRACKET' });
		});

		test('empty [] produces LBRACKET then RBRACKET', () => {
			const tokens = lex('[]');
			expect(tokens[0]).toMatchObject({ type: 'LBRACKET' });
			expect(tokens[1]).toMatchObject({ type: 'RBRACKET' });
		});

		test('[^] produces LBRACKET ANCHOR RBRACKET', () => {
			const tokens = lex('[^]');
			expect(tokens[0]).toMatchObject({ type: 'LBRACKET' });
			expect(tokens[1]).toMatchObject({ type: 'ANCHOR', value: '^' });
			expect(tokens[2]).toMatchObject({ type: 'RBRACKET' });
		});

		test('[-a] has hyphen as literal', () => {
			const tokens = lex('[-a]');
			expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: '-' });
			expect(tokens[2]).toMatchObject({ type: 'LITERAL', value: 'a' });
		});

		test('[a-] has hyphen as literal', () => {
			const tokens = lex('[a-]');
			expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: 'a' });
			expect(tokens[2]).toMatchObject({ type: 'LITERAL', value: '-' });
		});

		test('[a-z-] has range chars and trailing hyphen', () => {
			const tokens = lex('[a-z-]');
			expect(tokens[0]).toMatchObject({ type: 'LBRACKET' });
			expect(tokens[5]).toMatchObject({ type: 'RBRACKET' });
		});

		test('[\\-] has escaped hyphen', () => {
			const tokens = lex('[\\-]');
			expect(tokens[1]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\-' });
		});

		test('[A-Z0-9] multiple ranges tokenize correctly', () => {
			const tokens = lex('[A-Z0-9]');
			expect(tokens[0]).toMatchObject({ type: 'LBRACKET' });
			expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: 'A' });
			expect(tokens[4]).toMatchObject({ type: 'LITERAL', value: '0' });
			expect(tokens[7]).toMatchObject({ type: 'RBRACKET' });
		});

		test('character class with dot inside is LITERAL not DOT', () => {
			const tokens = lex('[.]');
			expect(tokens[1]).toMatchObject({ type: 'DOT' });
		});

		test('character class with quantifier char inside', () => {
			const tokens = lex('[*+?]');
			expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '*' });
		});

		test('[\\\\] escaped backslash inside brackets', () => {
			const tokens = lex('[\\\\]');
			expect(tokens[1]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\\\' });
		});

		test('bracket followed by quantifier', () => {
			const tokens = lex('[a]+');
			expect(tokens[0]).toMatchObject({ type: 'LBRACKET' });
			expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: 'a' });
			expect(tokens[2]).toMatchObject({ type: 'RBRACKET' });
			expect(tokens[3]).toMatchObject({ type: 'QUANTIFIER', value: '+' });
		});

		test('unclosed bracket tokenizes until EOF', () => {
			const tokens = lex('[abc');
			expect(tokens[0]).toMatchObject({ type: 'LBRACKET' });
			expect(tokens[tokens.length - 1]).toMatchObject({ type: 'EOF' });
		});

		test('[!-/] special character range', () => {
			const tokens = lex('[!-/]');
			expect(tokens[0]).toMatchObject({ type: 'LBRACKET' });
			expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: '!' });
		});

		test('[a\\]b] escaped bracket then literal', () => {
			const tokens = lex('[a\\]]');
			expect(tokens[0]).toMatchObject({ type: 'LBRACKET' });
			expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: 'a' });
			expect(tokens[2]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\]' });
			expect(tokens[3]).toMatchObject({ type: 'RBRACKET' });
		});

		test('consecutive character classes', () => {
			const tokens = lex('[a][b]');
			expect(tokens[0]).toMatchObject({ type: 'LBRACKET' });
			expect(tokens[2]).toMatchObject({ type: 'RBRACKET' });
			expect(tokens[3]).toMatchObject({ type: 'LBRACKET' });
			expect(tokens[5]).toMatchObject({ type: 'RBRACKET' });
		});
	});

	// ─── Quantifier Tokenization ──────────────────────────────────────

	describe('Quantifier Tokenization', () => {
		describe('Basic quantifiers', () => {
			test('star quantifier', () => {
				const tokens = lex('a*');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '*' });
			});

			test('plus quantifier', () => {
				const tokens = lex('a+');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '+' });
			});

			test('question mark quantifier', () => {
				const tokens = lex('a?');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '?' });
			});

			test('all three basic quantifiers in sequence', () => {
				const tokens = lex('a*b+c?');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '*' });
				expect(tokens[3]).toMatchObject({ type: 'QUANTIFIER', value: '+' });
				expect(tokens[5]).toMatchObject({ type: 'QUANTIFIER', value: '?' });
			});

			test('quantifier after dot', () => {
				const tokens = lex('.*');
				expect(tokens[0]).toMatchObject({ type: 'DOT' });
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '*' });
			});

			test('quantifier after escape sequence', () => {
				const tokens = lex('\\d+');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\d' });
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '+' });
			});

			test('quantifier after close bracket', () => {
				const tokens = lex('[a]*');
				expect(tokens[2]).toMatchObject({ type: 'RBRACKET' });
				expect(tokens[3]).toMatchObject({ type: 'QUANTIFIER', value: '*' });
			});

			test('quantifier after close paren', () => {
				const tokens = lex('(a)+');
				expect(tokens[2]).toMatchObject({ type: 'RPAREN' });
				expect(tokens[3]).toMatchObject({ type: 'QUANTIFIER', value: '+' });
			});
		});

		describe('Lazy quantifiers', () => {
			test('lazy star *?', () => {
				const tokens = lex('a*?');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '*?' });
			});

			test('lazy plus +?', () => {
				const tokens = lex('a+?');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '+?' });
			});

			test('lazy question ??', () => {
				const tokens = lex('a??');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '??' });
			});

			test('all three lazy quantifiers', () => {
				const tokens = lex('a*?b+?c??');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '*?' });
				expect(tokens[3]).toMatchObject({ type: 'QUANTIFIER', value: '+?' });
				expect(tokens[5]).toMatchObject({ type: 'QUANTIFIER', value: '??' });
			});
		});

		describe('Possessive quantifiers (PCRE)', () => {
			test('possessive star *+', () => {
				const tokens = lex('a*+', 'pcre');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '*+' });
			});

			test('possessive plus ++', () => {
				const tokens = lex('a++', 'pcre');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '++' });
			});

			test('possessive question ?+', () => {
				const tokens = lex('a?+', 'pcre');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '?+' });
			});

			test('JS does not produce possessive *+', () => {
				const tokens = lex('a*+', 'js');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '*' });
				expect(tokens[2]).toMatchObject({ type: 'QUANTIFIER', value: '+' });
			});

			test('JS does not produce possessive ++', () => {
				const tokens = lex('a++', 'js');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '+' });
				expect(tokens[2]).toMatchObject({ type: 'QUANTIFIER', value: '+' });
			});

			test('Python does not produce possessive quantifiers', () => {
				const tokens = lex('a++', 'python');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '+' });
				expect(tokens[2]).toMatchObject({ type: 'QUANTIFIER', value: '+' });
			});

			test('all three possessive quantifiers in PCRE', () => {
				const tokens = lex('a*+b++c?+', 'pcre');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '*+' });
				expect(tokens[3]).toMatchObject({ type: 'QUANTIFIER', value: '++' });
				expect(tokens[5]).toMatchObject({ type: 'QUANTIFIER', value: '?+' });
			});
		});

		describe('Brace quantifiers', () => {
			test('{3} exact', () => {
				const tokens = lex('a{3}');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{3}' });
			});

			test('{3,} unbounded', () => {
				const tokens = lex('a{3,}');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{3,}' });
			});

			test('{3,5} range', () => {
				const tokens = lex('a{3,5}');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{3,5}' });
			});

			test('{0} zero exact', () => {
				const tokens = lex('a{0}');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{0}' });
			});

			test('{0,0} zero range', () => {
				const tokens = lex('a{0,0}');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{0,0}' });
			});

			test('{0,1} equivalent to ?', () => {
				const tokens = lex('a{0,1}');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{0,1}' });
			});

			test('{1,1} single', () => {
				const tokens = lex('a{1,1}');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{1,1}' });
			});

			test('{99,100} large numbers', () => {
				const tokens = lex('a{99,100}');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{99,100}' });
			});

			test('{999999} very large number', () => {
				const tokens = lex('a{999999}');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{999999}' });
			});

			test('{0,} equivalent to *', () => {
				const tokens = lex('a{0,}');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{0,}' });
			});

			test('{1,} equivalent to +', () => {
				const tokens = lex('a{1,}');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{1,}' });
			});

			test('{3,2} descending range still matches', () => {
				const tokens = lex('a{3,2}');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{3,2}' });
			});
		});

		describe('Lazy brace quantifiers', () => {
			test('{3}? lazy exact', () => {
				const tokens = lex('a{3}?');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{3}?' });
			});

			test('{3,5}? lazy range', () => {
				const tokens = lex('a{3,5}?');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{3,5}?' });
			});

			test('{1,}? lazy unbounded', () => {
				const tokens = lex('a{1,}?');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{1,}?' });
			});
		});

		describe('Possessive brace quantifiers (PCRE)', () => {
			test('{3}+ possessive exact', () => {
				const tokens = lex('a{3}+', 'pcre');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{3}+' });
			});

			test('{3,5}+ possessive range', () => {
				const tokens = lex('a{3,5}+', 'pcre');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{3,5}+' });
			});

			test('{1,}+ possessive unbounded', () => {
				const tokens = lex('a{1,}+', 'pcre');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{1,}+' });
			});

			test('JS brace followed by + produces separate tokens', () => {
				const tokens = lex('a{3}+', 'js');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{3}' });
				expect(tokens[2]).toMatchObject({ type: 'QUANTIFIER', value: '+' });
			});
		});

		describe('Invalid brace expressions', () => {
			test('{abc} treated as literal brace', () => {
				const tokens = lex('{abc}');
				expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: '{' });
			});

			test('{} treated as literal brace', () => {
				const tokens = lex('{}');
				expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: '{' });
			});

			test('{,} treated as literal brace', () => {
				const tokens = lex('{,}');
				expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: '{' });
			});

			test('{-1} treated as literal brace', () => {
				const tokens = lex('{-1}');
				expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: '{' });
			});

			test('{a} treated as literal brace', () => {
				const tokens = lex('{a}');
				expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: '{' });
			});

			test('{ at end of input treated as literal', () => {
				const tokens = lex('a{');
				expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: '{' });
			});

			test('{3 without close brace treated as literal', () => {
				const tokens = lex('a{3');
				expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: '{' });
				expect(tokens[2]).toMatchObject({ type: 'LITERAL', value: '3' });
			});

			test('{3, with space treated as literal brace', () => {
				const tokens = lex('{3, 5}');
				expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: '{' });
			});
		});
	});

	// ─── Group Modifiers ───────────────────────────────────────────────

	describe('Group Modifiers', () => {
		describe('Capturing groups', () => {
			test('simple capturing group', () => {
				const tokens = lex('(a)');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
				expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: 'a' });
				expect(tokens[2]).toMatchObject({ type: 'RPAREN' });
			});

			test('nested capturing groups', () => {
				const tokens = lex('((a))');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
				expect(tokens[1]).toMatchObject({ type: 'LPAREN', value: '(' });
			});

			test('empty capturing group', () => {
				const tokens = lex('()');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
				expect(tokens[1]).toMatchObject({ type: 'RPAREN' });
			});

			test('consecutive capturing groups', () => {
				const tokens = lex('(a)(b)');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
				expect(tokens[3]).toMatchObject({ type: 'LPAREN', value: '(' });
			});

			test('unmatched open paren tokenizes normally', () => {
				const tokens = lex('(abc');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
				expect(tokens[3]).toMatchObject({ type: 'LITERAL', value: 'c' });
			});
		});

		describe('Non-capturing groups', () => {
			test('(?:) non-capturing modifier', () => {
				const tokens = lex('(?:a)');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(?:' });
			});

			test('nested non-capturing groups', () => {
				const tokens = lex('(?:(?:a))');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(?:' });
				expect(tokens[1]).toMatchObject({ type: 'LPAREN', value: '(?:' });
			});

			test('mixed capturing and non-capturing', () => {
				const tokens = lex('(a)(?:b)(c)');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
				expect(tokens[3]).toMatchObject({ type: 'LPAREN', value: '(?:' });
				expect(tokens[6]).toMatchObject({ type: 'LPAREN', value: '(' });
			});
		});

		describe('Lookaround groups', () => {
			test('positive lookahead (?=', () => {
				const tokens = lex('(?=a)');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(?=' });
			});

			test('negative lookahead (?!', () => {
				const tokens = lex('(?!a)');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(?!' });
			});

			test('positive lookbehind (?<=', () => {
				const tokens = lex('(?<=a)');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(?<=' });
			});

			test('negative lookbehind (?<!', () => {
				const tokens = lex('(?<!a)');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(?<!' });
			});

			test('lookahead followed by match', () => {
				const tokens = lex('(?=a)a');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(?=' });
				expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: 'a' });
				expect(tokens[2]).toMatchObject({ type: 'RPAREN' });
				expect(tokens[3]).toMatchObject({ type: 'LITERAL', value: 'a' });
			});

			test('all four lookaround types in sequence', () => {
				const tokens = lex('(?=a)(?!b)(?<=c)(?<!d)');
				expect(tokens[0]).toMatchObject({ value: '(?=' });
				expect(tokens[3]).toMatchObject({ value: '(?!' });
				expect(tokens[6]).toMatchObject({ value: '(?<=' });
				expect(tokens[9]).toMatchObject({ value: '(?<!' });
			});

			test('lookbehind takes precedence over named group with < prefix', () => {
				const tokens = lex('(?<=x)');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(?<=' });
			});

			test('lookbehind negative takes precedence over named group', () => {
				const tokens = lex('(?<!x)');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(?<!' });
			});
		});

		describe('Named groups', () => {
			test('JS named group (?<name>)', () => {
				const tokens = lex('(?<name>a)', 'js');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN' });
				expect(tokens[0].value).toContain('name');
			});

			test('JS named group value format', () => {
				const tokens = lex('(?<foo>)', 'js');
				expect(tokens[0].value).toBe('(?<foo>');
			});

			test('Python named group (?P<name>)', () => {
				const tokens = lex('(?P<name>a)', 'python');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN' });
				expect(tokens[0].value).toContain('name');
			});

			test('Python named group value format', () => {
				const tokens = lex('(?P<bar>)', 'python');
				expect(tokens[0].value).toBe('(?P<bar>');
			});

			test('PCRE named group with angle brackets', () => {
				const tokens = lex('(?<name>a)', 'pcre');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN' });
				expect(tokens[0].value).toBe('(?<name>');
			});

			test("PCRE named group with single quotes (?'name')", () => {
				const tokens = lex("(?'name'a)", 'pcre');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN' });
				expect(tokens[0].value).toBe("(?'name'");
			});

			test('PCRE named group with (?P<name>)', () => {
				const tokens = lex('(?P<name>a)', 'pcre');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN' });
				expect(tokens[0].value).toBe('(?P<name>');
			});

			test('named group with underscore in name', () => {
				const tokens = lex('(?<my_name>)', 'js');
				expect(tokens[0].value).toBe('(?<my_name>');
			});

			test('named group with digits in name', () => {
				const tokens = lex('(?<name1>)', 'js');
				expect(tokens[0].value).toBe('(?<name1>');
			});

			test('named group with mixed underscores and digits', () => {
				const tokens = lex('(?<a_b_1>)', 'js');
				expect(tokens[0].value).toBe('(?<a_b_1>');
			});

			test('empty name (?<>) produces token with empty name', () => {
				const tokens = lex('(?<>)', 'js');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN' });
				expect(tokens[0].value).toBe('(?<>');
			});

			test('(?< without close does not crash', () => {
				const tokens = lex('(?<abc', 'js');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN' });
			});
		});

		describe('Python backreference (?P=name)', () => {
			test('(?P=name) produces ESCAPE_SEQUENCE in python', () => {
				const tokens = lex('(?P=foo)', 'python');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE' });
				expect(tokens[0].value).toContain('foo');
			});

			test('(?P=name) value includes parens', () => {
				const tokens = lex('(?P=bar)', 'python');
				expect(tokens[0].value).toBe('(?P=bar)');
			});

			test('(?P=name) consumes the closing paren', () => {
				const tokens = lex('(?P=x)', 'python');
				expect(tokens[1]).toMatchObject({ type: 'EOF' });
			});

			test('(?P=name) in JS is not recognized as backreference', () => {
				const tokens = lex('(?P=foo)', 'js');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
			});

			test('(?P=name) in PCRE is not recognized as backreference', () => {
				const tokens = lex('(?P=foo)', 'pcre');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
			});
		});

		describe('Group modifier edge cases', () => {
			test('unknown modifier (?z falls back to plain LPAREN', () => {
				const tokens = lex('(?z)', 'js');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
			});

			test('(? at end of input falls back to plain LPAREN', () => {
				const tokens = lex('(?');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
			});

			test('deeply nested groups tokenize correctly', () => {
				const tokens = lex('(((a)))');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
				expect(tokens[1]).toMatchObject({ type: 'LPAREN', value: '(' });
				expect(tokens[2]).toMatchObject({ type: 'LPAREN', value: '(' });
				expect(tokens[3]).toMatchObject({ type: 'LITERAL', value: 'a' });
				expect(tokens[4]).toMatchObject({ type: 'RPAREN' });
				expect(tokens[5]).toMatchObject({ type: 'RPAREN' });
				expect(tokens[6]).toMatchObject({ type: 'RPAREN' });
			});

			test('( followed by EOF', () => {
				const tokens = lex('(');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
				expect(tokens[1]).toMatchObject({ type: 'EOF' });
			});

			test('lone ) produces RPAREN', () => {
				const tokens = lex(')');
				expect(tokens[0]).toMatchObject({ type: 'RPAREN', value: ')' });
			});

			test('group with pipe inside', () => {
				const tokens = lex('(a|b)');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
				expect(tokens[2]).toMatchObject({ type: 'PIPE' });
				expect(tokens[4]).toMatchObject({ type: 'RPAREN' });
			});

			test('(?P< in JS is not recognized as named group', () => {
				const tokens = lex('(?P<name>)', 'js');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
			});
		});
	});

	// ─── Flavor-Specific Tokenization ─────────────────────────────────

	describe('Flavor-Specific Tokenization', () => {
		describe('JS flavor specifics', () => {
			test('JS supports \\k<name> backreference', () => {
				const tokens = lex('\\k<test>', 'js');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\k<test>' });
			});

			test('JS supports \\p{Letter}', () => {
				const tokens = lex('\\p{Letter}', 'js');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\p{Letter}' });
			});

			test('JS supports \\P{Number}', () => {
				const tokens = lex('\\P{Number}', 'js');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\P{Number}' });
			});

			test('JS (?<name>) uses (?< syntax', () => {
				const tokens = lex('(?<x>)', 'js');
				expect(tokens[0].value).toBe('(?<x>');
			});
		});

		describe('Python flavor specifics', () => {
			test('Python (?P<name>) named group', () => {
				const tokens = lex('(?P<x>)', 'python');
				expect(tokens[0].value).toBe('(?P<x>');
			});

			test('Python (?P=name) backreference as ESCAPE_SEQUENCE', () => {
				const tokens = lex('(?P=x)', 'python');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '(?P=x)' });
			});

			test('Python does not support (?<name>) syntax', () => {
				const tokens = lex('(?<x>)', 'python');
				expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
			});

			test('Python does not produce possessive quantifiers', () => {
				const tokens = lex('a*+', 'python');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '*' });
				expect(tokens[2]).toMatchObject({ type: 'QUANTIFIER', value: '+' });
			});
		});

		describe('PCRE flavor specifics', () => {
			test('PCRE supports all three named group syntaxes', () => {
				const t1 = lex('(?<x>)', 'pcre');
				expect(t1[0].value).toBe('(?<x>');

				const t2 = lex("(?'x')", 'pcre');
				expect(t2[0].value).toBe("(?'x'");

				const t3 = lex('(?P<x>)', 'pcre');
				expect(t3[0].value).toBe('(?P<x>');
			});

			test('PCRE possessive quantifiers are recognized', () => {
				const tokens = lex('a++b*+c?+', 'pcre');
				expect(tokens[1]).toMatchObject({ value: '++' });
				expect(tokens[3]).toMatchObject({ value: '*+' });
				expect(tokens[5]).toMatchObject({ value: '?+' });
			});

			test('PCRE brace possessive', () => {
				const tokens = lex('a{2,3}+', 'pcre');
				expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{2,3}+' });
			});

			test('PCRE \\k<name> named backreference', () => {
				const tokens = lex('\\k<name>', 'pcre');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\k<name>' });
			});

			test("PCRE \\k'name' named backreference", () => {
				const tokens = lex("\\k'name'", 'pcre');
				expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: "\\k'name'" });
			});
		});

		describe('Cross-flavor differences', () => {
			test('same pattern tokenized differently: (?<n> in JS vs Python', () => {
				const jsTokens = lex('(?<n>a)', 'js');
				expect(jsTokens[0].value).toBe('(?<n>');

				const pyTokens = lex('(?<n>a)', 'python');
				expect(pyTokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
			});

			test('(?P=x) tokenized differently across flavors', () => {
				const pyTokens = lex('(?P=x)', 'python');
				expect(pyTokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE' });

				const jsTokens = lex('(?P=x)', 'js');
				expect(jsTokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
			});

			test('a++ tokenized differently in JS vs PCRE', () => {
				const pcreTokens = lex('a++', 'pcre');
				expect(pcreTokens[1]).toMatchObject({ value: '++' });

				const jsTokens = lex('a++', 'js');
				expect(jsTokens[1]).toMatchObject({ value: '+' });
				expect(jsTokens[2]).toMatchObject({ value: '+' });
			});

			test('unicode property works in all flavors at lexer level', () => {
				const js = lex('\\p{L}', 'js');
				const py = lex('\\p{L}', 'python');
				const pcre = lex('\\p{L}', 'pcre');
				expect(js[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\p{L}' });
				expect(py[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\p{L}' });
				expect(pcre[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\p{L}' });
			});
		});
	});

	// ─── Position Tracking ────────────────────────────────────────────

	describe('Position Tracking', () => {
		test('single literal position', () => {
			const tokens = lex('a');
			expect(tokens[0]).toMatchObject({ start: 0, end: 1 });
		});

		test('three literals have sequential positions', () => {
			const tokens = lex('abc');
			expect(tokens[0]).toMatchObject({ start: 0, end: 1 });
			expect(tokens[1]).toMatchObject({ start: 1, end: 2 });
			expect(tokens[2]).toMatchObject({ start: 2, end: 3 });
		});

		test('escape sequence spans two source chars', () => {
			const tokens = lex('\\d');
			expect(tokens[0]).toMatchObject({ start: 0, end: 2 });
		});

		test('dot position', () => {
			const tokens = lex('a.b');
			expect(tokens[1]).toMatchObject({ start: 1, end: 2 });
		});

		test('quantifier position', () => {
			const tokens = lex('a*');
			expect(tokens[1]).toMatchObject({ start: 1, end: 2 });
		});

		test('lazy quantifier position spans two chars', () => {
			const tokens = lex('a*?');
			expect(tokens[1]).toMatchObject({ start: 1, end: 3 });
		});

		test('brace quantifier position', () => {
			const tokens = lex('a{3,5}');
			expect(tokens[1]).toMatchObject({ start: 1, end: 6 });
		});

		test('lazy brace quantifier position', () => {
			const tokens = lex('a{3}?');
			expect(tokens[1]).toMatchObject({ start: 1, end: 5 });
		});

		test('non-capturing group modifier position', () => {
			const tokens = lex('(?:a)');
			expect(tokens[0]).toMatchObject({ start: 0, end: 3 });
		});

		test('lookahead modifier position', () => {
			const tokens = lex('(?=a)');
			expect(tokens[0]).toMatchObject({ start: 0, end: 3 });
		});

		test('lookbehind modifier position spans 4 chars', () => {
			const tokens = lex('(?<=a)');
			expect(tokens[0]).toMatchObject({ start: 0, end: 4 });
		});

		test('named group position includes name and delimiter', () => {
			const tokens = lex('(?<foo>a)');
			expect(tokens[0]).toMatchObject({ start: 0, end: 7 });
		});

		test('unicode property position spans entire expression', () => {
			const tokens = lex('\\p{Letter}');
			expect(tokens[0]).toMatchObject({ start: 0, end: 10 });
		});

		test('named backref position spans entire expression', () => {
			const tokens = lex('\\k<name>');
			expect(tokens[0]).toMatchObject({ start: 0, end: 8 });
		});

		test('anchor positions', () => {
			const tokens = lex('^a$');
			expect(tokens[0]).toMatchObject({ start: 0, end: 1 });
			expect(tokens[2]).toMatchObject({ start: 2, end: 3 });
		});

		test('word boundary anchor position', () => {
			const tokens = lex('\\b');
			expect(tokens[0]).toMatchObject({ start: 0, end: 2 });
		});

		test('pipe position', () => {
			const tokens = lex('a|b');
			expect(tokens[1]).toMatchObject({ type: 'PIPE', start: 1, end: 2 });
		});

		test('EOF position equals source length', () => {
			const tokens = lex('abc');
			expect(tokens[3]).toMatchObject({ type: 'EOF', start: 3, end: 3 });
		});

		test('Python backref position spans entire construct', () => {
			const tokens = lex('(?P=name)', 'python');
			expect(tokens[0]).toMatchObject({ start: 0, end: 9 });
		});

		test('PCRE possessive quantifier position', () => {
			const tokens = lex('a++', 'pcre');
			expect(tokens[1]).toMatchObject({ start: 1, end: 3 });
		});
	});

	// ─── Edge Cases ───────────────────────────────────────────────────

	describe('Edge Cases', () => {
		test('empty input produces only EOF', () => {
			const tokens = lex('');
			expect(tokens).toHaveLength(1);
			expect(tokens[0]).toMatchObject({ type: 'EOF' });
		});

		test('single dot', () => {
			const tokens = lex('.');
			expect(tokens[0]).toMatchObject({ type: 'DOT' });
			expect(tokens[1]).toMatchObject({ type: 'EOF' });
		});

		test('single star at start', () => {
			const tokens = lex('*');
			expect(tokens[0]).toMatchObject({ type: 'QUANTIFIER', value: '*' });
		});

		test('single open paren', () => {
			const tokens = lex('(');
			expect(tokens[0]).toMatchObject({ type: 'LPAREN' });
		});

		test('single close paren', () => {
			const tokens = lex(')');
			expect(tokens[0]).toMatchObject({ type: 'RPAREN' });
		});

		test('single open bracket', () => {
			const tokens = lex('[');
			expect(tokens[0]).toMatchObject({ type: 'LBRACKET' });
		});

		test('single close bracket', () => {
			const tokens = lex(']');
			expect(tokens[0]).toMatchObject({ type: 'RBRACKET' });
		});

		test('single open brace treated as literal', () => {
			const tokens = lex('{');
			expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: '{' });
		});

		test('single close brace treated as literal', () => {
			const tokens = lex('}');
			expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: '}' });
		});

		test('only metacharacters ^$', () => {
			const tokens = lex('^$');
			expect(tokens[0]).toMatchObject({ type: 'ANCHOR', value: '^' });
			expect(tokens[1]).toMatchObject({ type: 'ANCHOR', value: '$' });
		});

		test('all-literal string', () => {
			const tokens = lex('hello');
			expect(tokens).toHaveLength(6); // 5 + EOF
			for (let i = 0; i < 5; i++) {
				expect(tokens[i].type).toBe('LITERAL');
			}
		});

		test('long input tokenizes completely', () => {
			const pattern = 'a'.repeat(100);
			const tokens = lex(pattern);
			expect(tokens).toHaveLength(101); // 100 + EOF
		});

		test('consecutive dots', () => {
			const tokens = lex('...');
			expect(tokens[0]).toMatchObject({ type: 'DOT' });
			expect(tokens[1]).toMatchObject({ type: 'DOT' });
			expect(tokens[2]).toMatchObject({ type: 'DOT' });
		});

		test('consecutive pipes', () => {
			const tokens = lex('||');
			expect(tokens[0]).toMatchObject({ type: 'PIPE' });
			expect(tokens[1]).toMatchObject({ type: 'PIPE' });
		});

		test('mixed metacharacters in complex pattern', () => {
			const tokens = lex('^(a|b)+$');
			expect(tokens[0]).toMatchObject({ type: 'ANCHOR', value: '^' });
			expect(tokens[1]).toMatchObject({ type: 'LPAREN' });
			expect(tokens[3]).toMatchObject({ type: 'PIPE' });
			expect(tokens[5]).toMatchObject({ type: 'RPAREN' });
			expect(tokens[6]).toMatchObject({ type: 'QUANTIFIER', value: '+' });
			expect(tokens[7]).toMatchObject({ type: 'ANCHOR', value: '$' });
		});

		test('repeated pattern aaaa', () => {
			const tokens = lex('aaaa');
			expect(tokens).toHaveLength(5);
			for (let i = 0; i < 4; i++) {
				expect(tokens[i]).toMatchObject({ type: 'LITERAL', value: 'a' });
			}
		});

		test('consecutive quantifiers a** produce separate tokens', () => {
			const tokens = lex('a**');
			expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: 'a' });
			expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '*' });
			expect(tokens[2]).toMatchObject({ type: 'QUANTIFIER', value: '*' });
		});

		test('unicode literal characters', () => {
			const tokens = lex('café');
			expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: 'c' });
			expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: 'a' });
			expect(tokens[2]).toMatchObject({ type: 'LITERAL', value: 'f' });
			expect(tokens[3]).toMatchObject({ type: 'LITERAL', value: 'é' });
		});

		test('CJK characters as literals', () => {
			const tokens = lex('日本');
			expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: '日' });
			expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: '本' });
		});

		test('space character is a literal', () => {
			const tokens = lex('a b');
			expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: 'a' });
			expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: ' ' });
			expect(tokens[2]).toMatchObject({ type: 'LITERAL', value: 'b' });
		});

		test('tab character is a literal', () => {
			const tokens = lex('a\tb');
			expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: '\t' });
		});

		test('complex real-world pattern tokenizes without error', () => {
			const tokens = lex('[\\w.+-]+@[\\w-]+\\.[a-zA-Z]{2,}');
			expect(tokens[tokens.length - 1]).toMatchObject({ type: 'EOF' });
			expect(tokens.length).toBeGreaterThan(10);
		});

		test('tokenize always ends with EOF', () => {
			expect(lex('')[0]).toMatchObject({ type: 'EOF' });
			expect(lex('a').pop()).toMatchObject({ type: 'EOF' });
			expect(lex('\\d+').pop()).toMatchObject({ type: 'EOF' });
			expect(lex('(a|b)').pop()).toMatchObject({ type: 'EOF' });
		});

		test('multiple escapes in sequence', () => {
			const tokens = lex('\\n\\t\\r');
			expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\n' });
			expect(tokens[1]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\t' });
			expect(tokens[2]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\r' });
		});

		test('pipe between groups', () => {
			const tokens = lex('(a)|(b)');
			expect(tokens[0]).toMatchObject({ type: 'LPAREN' });
			expect(tokens[2]).toMatchObject({ type: 'RPAREN' });
			expect(tokens[3]).toMatchObject({ type: 'PIPE' });
			expect(tokens[4]).toMatchObject({ type: 'LPAREN' });
		});
	});

	// ─── Exhaustive Character Classification ──────────────────────────────

	describe('Exhaustive Character Classification', () => {
		test('digit 0 is LITERAL', () => { expect(lex('0')[0]).toMatchObject({ type: 'LITERAL', value: '0' }); });
		test('digit 1 is LITERAL', () => { expect(lex('1')[0]).toMatchObject({ type: 'LITERAL', value: '1' }); });
		test('digit 2 is LITERAL', () => { expect(lex('2')[0]).toMatchObject({ type: 'LITERAL', value: '2' }); });
		test('digit 3 is LITERAL', () => { expect(lex('3')[0]).toMatchObject({ type: 'LITERAL', value: '3' }); });
		test('digit 4 is LITERAL', () => { expect(lex('4')[0]).toMatchObject({ type: 'LITERAL', value: '4' }); });
		test('digit 5 is LITERAL', () => { expect(lex('5')[0]).toMatchObject({ type: 'LITERAL', value: '5' }); });
		test('digit 6 is LITERAL', () => { expect(lex('6')[0]).toMatchObject({ type: 'LITERAL', value: '6' }); });
		test('digit 7 is LITERAL', () => { expect(lex('7')[0]).toMatchObject({ type: 'LITERAL', value: '7' }); });
		test('digit 8 is LITERAL', () => { expect(lex('8')[0]).toMatchObject({ type: 'LITERAL', value: '8' }); });
		test('digit 9 is LITERAL', () => { expect(lex('9')[0]).toMatchObject({ type: 'LITERAL', value: '9' }); });

		test('. is DOT', () => { expect(lex('.')[0]).toMatchObject({ type: 'DOT' }); });
		test('* is QUANTIFIER', () => { expect(lex('*')[0]).toMatchObject({ type: 'QUANTIFIER', value: '*' }); });
		test('+ is QUANTIFIER', () => { expect(lex('+')[0]).toMatchObject({ type: 'QUANTIFIER', value: '+' }); });
		test('? is QUANTIFIER', () => { expect(lex('?')[0]).toMatchObject({ type: 'QUANTIFIER', value: '?' }); });
		test('^ is ANCHOR', () => { expect(lex('^')[0]).toMatchObject({ type: 'ANCHOR', value: '^' }); });
		test('$ is ANCHOR', () => { expect(lex('$')[0]).toMatchObject({ type: 'ANCHOR', value: '$' }); });
		test('| is PIPE', () => { expect(lex('|')[0]).toMatchObject({ type: 'PIPE' }); });
		test('( is LPAREN', () => { expect(lex('(')[0]).toMatchObject({ type: 'LPAREN' }); });
		test(') is RPAREN', () => { expect(lex(')')[0]).toMatchObject({ type: 'RPAREN' }); });
		test('[ is LBRACKET', () => { expect(lex('[')[0]).toMatchObject({ type: 'LBRACKET' }); });
		test('] is RBRACKET', () => { expect(lex(']')[0]).toMatchObject({ type: 'RBRACKET' }); });
		test('{ is LITERAL (no quantifier match)', () => { expect(lex('{')[0]).toMatchObject({ type: 'LITERAL', value: '{' }); });
		test('} is LITERAL', () => { expect(lex('}')[0]).toMatchObject({ type: 'LITERAL', value: '}' }); });

		test('@ is LITERAL', () => { expect(lex('@')[0]).toMatchObject({ type: 'LITERAL', value: '@' }); });
		test('# is LITERAL', () => { expect(lex('#')[0]).toMatchObject({ type: 'LITERAL', value: '#' }); });
		test('% is LITERAL', () => { expect(lex('%')[0]).toMatchObject({ type: 'LITERAL', value: '%' }); });
		test('& is LITERAL', () => { expect(lex('&')[0]).toMatchObject({ type: 'LITERAL', value: '&' }); });
		test('= is LITERAL', () => { expect(lex('=')[0]).toMatchObject({ type: 'LITERAL', value: '=' }); });
		test('~ is LITERAL', () => { expect(lex('~')[0]).toMatchObject({ type: 'LITERAL', value: '~' }); });
		test('` is LITERAL', () => { expect(lex('`')[0]).toMatchObject({ type: 'LITERAL', value: '`' }); });
		test(', is LITERAL', () => { expect(lex(',')[0]).toMatchObject({ type: 'LITERAL', value: ',' }); });
		test('; is LITERAL', () => { expect(lex(';')[0]).toMatchObject({ type: 'LITERAL', value: ';' }); });
		test(': is LITERAL', () => { expect(lex(':')[0]).toMatchObject({ type: 'LITERAL', value: ':' }); });
		test('< is LITERAL', () => { expect(lex('<')[0]).toMatchObject({ type: 'LITERAL', value: '<' }); });
		test('> is LITERAL', () => { expect(lex('>')[0]).toMatchObject({ type: 'LITERAL', value: '>' }); });
		test('! is LITERAL', () => { expect(lex('!')[0]).toMatchObject({ type: 'LITERAL', value: '!' }); });
		test('" is LITERAL', () => { expect(lex('"')[0]).toMatchObject({ type: 'LITERAL', value: '"' }); });
		test("' is LITERAL", () => { expect(lex("'")[0]).toMatchObject({ type: 'LITERAL', value: "'" }); });
		test('/ is LITERAL', () => { expect(lex('/')[0]).toMatchObject({ type: 'LITERAL', value: '/' }); });
		test('- is LITERAL', () => { expect(lex('-')[0]).toMatchObject({ type: 'LITERAL', value: '-' }); });
		test('_ is LITERAL', () => { expect(lex('_')[0]).toMatchObject({ type: 'LITERAL', value: '_' }); });

		test('space is LITERAL', () => { expect(lex(' ')[0]).toMatchObject({ type: 'LITERAL', value: ' ' }); });
		test('tab is LITERAL', () => { expect(lex('\t')[0]).toMatchObject({ type: 'LITERAL', value: '\t' }); });
		test('newline is LITERAL', () => { expect(lex('\n')[0]).toMatchObject({ type: 'LITERAL', value: '\n' }); });
	});

	// ─── Exhaustive Backslash + Every Character ──────────────────────────

	describe('Exhaustive Backslash Escapes', () => {
		describe('Backslash + lowercase letters (non-special)', () => {
			test('\\a → ESCAPE_SEQUENCE', () => { expect(lex('\\a')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\a' }); });
			test('\\c → ESCAPE_SEQUENCE', () => { expect(lex('\\c')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\c' }); });
			test('\\e → ESCAPE_SEQUENCE', () => { expect(lex('\\e')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\e' }); });
			test('\\g → ESCAPE_SEQUENCE', () => { expect(lex('\\g')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\g' }); });
			test('\\h → ESCAPE_SEQUENCE', () => { expect(lex('\\h')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\h' }); });
			test('\\i → ESCAPE_SEQUENCE', () => { expect(lex('\\i')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\i' }); });
			test('\\j → ESCAPE_SEQUENCE', () => { expect(lex('\\j')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\j' }); });
			test('\\l → ESCAPE_SEQUENCE', () => { expect(lex('\\l')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\l' }); });
			test('\\m → ESCAPE_SEQUENCE', () => { expect(lex('\\m')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\m' }); });
			test('\\o → ESCAPE_SEQUENCE', () => { expect(lex('\\o')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\o' }); });
			test('\\q → ESCAPE_SEQUENCE', () => { expect(lex('\\q')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\q' }); });
			test('\\y → ESCAPE_SEQUENCE', () => { expect(lex('\\y')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\y' }); });
			test('\\z → ESCAPE_SEQUENCE', () => { expect(lex('\\z')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\z' }); });
		});

		describe('Backslash + uppercase letters (non-special)', () => {
			test('\\A → ESCAPE_SEQUENCE', () => { expect(lex('\\A')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\A' }); });
			test('\\C → ESCAPE_SEQUENCE', () => { expect(lex('\\C')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\C' }); });
			test('\\E → ESCAPE_SEQUENCE', () => { expect(lex('\\E')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\E' }); });
			test('\\F → ESCAPE_SEQUENCE', () => { expect(lex('\\F')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\F' }); });
			test('\\G → ESCAPE_SEQUENCE', () => { expect(lex('\\G')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\G' }); });
			test('\\H → ESCAPE_SEQUENCE', () => { expect(lex('\\H')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\H' }); });
			test('\\I → ESCAPE_SEQUENCE', () => { expect(lex('\\I')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\I' }); });
			test('\\J → ESCAPE_SEQUENCE', () => { expect(lex('\\J')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\J' }); });
			test('\\K → ESCAPE_SEQUENCE', () => { expect(lex('\\K')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\K' }); });
			test('\\L → ESCAPE_SEQUENCE', () => { expect(lex('\\L')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\L' }); });
			test('\\M → ESCAPE_SEQUENCE', () => { expect(lex('\\M')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\M' }); });
			test('\\N → ESCAPE_SEQUENCE', () => { expect(lex('\\N')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\N' }); });
			test('\\O → ESCAPE_SEQUENCE', () => { expect(lex('\\O')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\O' }); });
			test('\\Q → ESCAPE_SEQUENCE', () => { expect(lex('\\Q')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\Q' }); });
			test('\\R → ESCAPE_SEQUENCE', () => { expect(lex('\\R')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\R' }); });
			test('\\T → ESCAPE_SEQUENCE', () => { expect(lex('\\T')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\T' }); });
			test('\\U → ESCAPE_SEQUENCE', () => { expect(lex('\\U')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\U' }); });
			test('\\V → ESCAPE_SEQUENCE', () => { expect(lex('\\V')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\V' }); });
			test('\\X → ESCAPE_SEQUENCE', () => { expect(lex('\\X')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\X' }); });
			test('\\Y → ESCAPE_SEQUENCE', () => { expect(lex('\\Y')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\Y' }); });
			test('\\Z → ESCAPE_SEQUENCE', () => { expect(lex('\\Z')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\Z' }); });
		});

		describe('Backslash + symbols', () => {
			test('\\@ → ESCAPE_SEQUENCE', () => { expect(lex('\\@')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\@' }); });
			test('\\# → ESCAPE_SEQUENCE', () => { expect(lex('\\#')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\#' }); });
			test('\\! → ESCAPE_SEQUENCE', () => { expect(lex('\\!')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\!' }); });
			test('\\~ → ESCAPE_SEQUENCE', () => { expect(lex('\\~')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\~' }); });
			test('\\` → ESCAPE_SEQUENCE', () => { expect(lex('\\`')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\`' }); });
			test('\\% → ESCAPE_SEQUENCE', () => { expect(lex('\\%')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\%' }); });
			test('\\& → ESCAPE_SEQUENCE', () => { expect(lex('\\&')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\&' }); });
			test('\\= → ESCAPE_SEQUENCE', () => { expect(lex('\\=')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\=' }); });
			test('\\< → ESCAPE_SEQUENCE', () => { expect(lex('\\<')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\<' }); });
			test('\\> → ESCAPE_SEQUENCE', () => { expect(lex('\\>')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\>' }); });
			test('\\, → ESCAPE_SEQUENCE', () => { expect(lex('\\,')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\,' }); });
			test('\\; → ESCAPE_SEQUENCE', () => { expect(lex('\\;')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\;' }); });
			test('\\: → ESCAPE_SEQUENCE', () => { expect(lex('\\:')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\:' }); });
			test('\\\'→ ESCAPE_SEQUENCE', () => { expect(lex("\\'")[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: "\\'" }); });
			test('\\" → ESCAPE_SEQUENCE', () => { expect(lex('\\"')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\"' }); });
			test('\\_ → ESCAPE_SEQUENCE', () => { expect(lex('\\_')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\_' }); });
			test('\\  (space) → ESCAPE_SEQUENCE', () => { expect(lex('\\ ')[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\ ' }); });
		});
	});

	// ─── Quantifier × Flavor Matrix ──────────────────────────────────────

	describe('Quantifier × Flavor Matrix', () => {
		describe('Basic quantifiers in Python', () => {
			test('* in python', () => { expect(lex('a*', 'python')[1]).toMatchObject({ type: 'QUANTIFIER', value: '*' }); });
			test('+ in python', () => { expect(lex('a+', 'python')[1]).toMatchObject({ type: 'QUANTIFIER', value: '+' }); });
			test('? in python', () => { expect(lex('a?', 'python')[1]).toMatchObject({ type: 'QUANTIFIER', value: '?' }); });
		});

		describe('Lazy quantifiers in Python', () => {
			test('*? in python', () => { expect(lex('a*?', 'python')[1]).toMatchObject({ value: '*?' }); });
			test('+? in python', () => { expect(lex('a+?', 'python')[1]).toMatchObject({ value: '+?' }); });
			test('?? in python', () => { expect(lex('a??', 'python')[1]).toMatchObject({ value: '??' }); });
		});

		describe('Lazy quantifiers in PCRE', () => {
			test('*? in pcre', () => { expect(lex('a*?', 'pcre')[1]).toMatchObject({ value: '*?' }); });
			test('+? in pcre', () => { expect(lex('a+?', 'pcre')[1]).toMatchObject({ value: '+?' }); });
			test('?? in pcre', () => { expect(lex('a??', 'pcre')[1]).toMatchObject({ value: '??' }); });
		});

		describe('Brace quantifiers across flavors', () => {
			test('{2} in python', () => { expect(lex('a{2}', 'python')[1]).toMatchObject({ value: '{2}' }); });
			test('{2} in pcre', () => { expect(lex('a{2}', 'pcre')[1]).toMatchObject({ value: '{2}' }); });
			test('{2,} in python', () => { expect(lex('a{2,}', 'python')[1]).toMatchObject({ value: '{2,}' }); });
			test('{2,} in pcre', () => { expect(lex('a{2,}', 'pcre')[1]).toMatchObject({ value: '{2,}' }); });
			test('{2,5} in python', () => { expect(lex('a{2,5}', 'python')[1]).toMatchObject({ value: '{2,5}' }); });
			test('{2,5} in pcre', () => { expect(lex('a{2,5}', 'pcre')[1]).toMatchObject({ value: '{2,5}' }); });
			test('{2,5}? in python', () => { expect(lex('a{2,5}?', 'python')[1]).toMatchObject({ value: '{2,5}?' }); });
			test('{2,5}? in pcre', () => { expect(lex('a{2,5}?', 'pcre')[1]).toMatchObject({ value: '{2,5}?' }); });
		});

		describe('Brace quantifier number boundaries', () => {
			test('{10}', () => { expect(lex('a{10}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{10}' }); });
			test('{100}', () => { expect(lex('a{100}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{100}' }); });
			test('{0,999}', () => { expect(lex('a{0,999}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{0,999}' }); });
			test('{10,20}', () => { expect(lex('a{10,20}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{10,20}' }); });
			test('{255}', () => { expect(lex('a{255}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{255}' }); });
			test('{1000000}', () => { expect(lex('a{1000000}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{1000000}' }); });
		});
	});

	// ─── Group × Flavor Matrix ──────────────────────────────────────────

	describe('Group × Flavor Matrix', () => {
		describe('Lookarounds work in all flavors', () => {
			test('(?= in python', () => { expect(lex('(?=a)', 'python')[0]).toMatchObject({ value: '(?=' }); });
			test('(?! in python', () => { expect(lex('(?!a)', 'python')[0]).toMatchObject({ value: '(?!' }); });
			test('(?<= in python', () => { expect(lex('(?<=a)', 'python')[0]).toMatchObject({ value: '(?<=' }); });
			test('(?<! in python', () => { expect(lex('(?<!a)', 'python')[0]).toMatchObject({ value: '(?<!' }); });
			test('(?= in pcre', () => { expect(lex('(?=a)', 'pcre')[0]).toMatchObject({ value: '(?=' }); });
			test('(?! in pcre', () => { expect(lex('(?!a)', 'pcre')[0]).toMatchObject({ value: '(?!' }); });
			test('(?<= in pcre', () => { expect(lex('(?<=a)', 'pcre')[0]).toMatchObject({ value: '(?<=' }); });
			test('(?<! in pcre', () => { expect(lex('(?<!a)', 'pcre')[0]).toMatchObject({ value: '(?<!' }); });
		});

		describe('Non-capturing groups in all flavors', () => {
			test('(?:  in js', () => { expect(lex('(?:a)', 'js')[0]).toMatchObject({ value: '(?:' }); });
			test('(?:  in python', () => { expect(lex('(?:a)', 'python')[0]).toMatchObject({ value: '(?:' }); });
			test('(?:  in pcre', () => { expect(lex('(?:a)', 'pcre')[0]).toMatchObject({ value: '(?:' }); });
		});

		describe('Named groups availability per flavor', () => {
			test('(?<n> recognized in js', () => { expect(lex('(?<n>)', 'js')[0].value).toBe('(?<n>'); });
			test('(?<n> recognized in pcre', () => { expect(lex('(?<n>)', 'pcre')[0].value).toBe('(?<n>'); });
			test('(?<n> NOT recognized in python (plain LPAREN)', () => { expect(lex('(?<n>)', 'python')[0].value).toBe('('); });

			test('(?P<n> recognized in python', () => { expect(lex('(?P<n>)', 'python')[0].value).toBe('(?P<n>'); });
			test('(?P<n> recognized in pcre', () => { expect(lex('(?P<n>)', 'pcre')[0].value).toBe('(?P<n>'); });
			test('(?P<n> NOT recognized in js (plain LPAREN)', () => { expect(lex('(?P<n>)', 'js')[0].value).toBe('('); });

			test("(?'n' recognized in pcre", () => { expect(lex("(?'n')", 'pcre')[0].value).toBe("(?'n'"); });
			test("(?'n' NOT recognized in js", () => { expect(lex("(?'n')", 'js')[0].value).toBe('('); });
			test("(?'n' NOT recognized in python", () => { expect(lex("(?'n')", 'python')[0].value).toBe('('); });
		});

		describe('(?P=name) flavor availability', () => {
			test('(?P=n) is ESCAPE_SEQUENCE in python', () => { expect(lex('(?P=n)', 'python')[0].type).toBe('ESCAPE_SEQUENCE'); });
			test('(?P=n) is LPAREN ( in js', () => { expect(lex('(?P=n)', 'js')[0]).toMatchObject({ type: 'LPAREN', value: '(' }); });
			test('(?P=n) is LPAREN ( in pcre', () => { expect(lex('(?P=n)', 'pcre')[0]).toMatchObject({ type: 'LPAREN', value: '(' }); });
		});
	});

	// ─── Token Count Verification ───────────────────────────────────────

	describe('Token Count Verification', () => {
		test('empty → 1 (EOF)', () => { expect(lex('')).toHaveLength(1); });
		test('a → 2', () => { expect(lex('a')).toHaveLength(2); });
		test('ab → 3', () => { expect(lex('ab')).toHaveLength(3); });
		test('abc → 4', () => { expect(lex('abc')).toHaveLength(4); });
		test('\\d → 2', () => { expect(lex('\\d')).toHaveLength(2); });
		test('\\d+ → 3', () => { expect(lex('\\d+')).toHaveLength(3); });
		test('. → 2', () => { expect(lex('.')).toHaveLength(2); });
		test('.* → 3', () => { expect(lex('.*')).toHaveLength(3); });
		test('a|b → 4', () => { expect(lex('a|b')).toHaveLength(4); });
		test('(a) → 4', () => { expect(lex('(a)')).toHaveLength(4); });
		test('(?:a) → 4', () => { expect(lex('(?:a)')).toHaveLength(4); });
		test('[a] → 4', () => { expect(lex('[a]')).toHaveLength(4); });
		test('[a-z] → 6', () => { expect(lex('[a-z]')).toHaveLength(6); });
		test('^$ → 3', () => { expect(lex('^$')).toHaveLength(3); });
		test('a{3} → 3', () => { expect(lex('a{3}')).toHaveLength(3); });
		test('a{3,5} → 3', () => { expect(lex('a{3,5}')).toHaveLength(3); });
		test('\\b → 2', () => { expect(lex('\\b')).toHaveLength(2); });
		test('\\p{L} → 2', () => { expect(lex('\\p{L}')).toHaveLength(2); });
		test('\\k<n> → 2', () => { expect(lex('\\k<n>')).toHaveLength(2); });
		test('(?P=x) in python → 2', () => { expect(lex('(?P=x)', 'python')).toHaveLength(2); });
		test('(?<name>a) → 4', () => { expect(lex('(?<name>a)')).toHaveLength(4); });
		test('(a)(b)(c) → 10', () => { expect(lex('(a)(b)(c)')).toHaveLength(10); });
		test('a*?b+?c?? → 7', () => { expect(lex('a*?b+?c??')).toHaveLength(7); });
		test('10 literal chars → 11', () => { expect(lex('abcdefghij')).toHaveLength(11); });
	});

	// ─── Token Sequence Verification ────────────────────────────────────

	describe('Token Sequence Verification', () => {
		test('a+ → LITERAL QUANTIFIER EOF', () => {
			const t = lex('a+');
			expect(t.map(tk => tk.type)).toEqual(['LITERAL', 'QUANTIFIER', 'EOF']);
		});

		test('^a$ → ANCHOR LITERAL ANCHOR EOF', () => {
			const t = lex('^a$');
			expect(t.map(tk => tk.type)).toEqual(['ANCHOR', 'LITERAL', 'ANCHOR', 'EOF']);
		});

		test('a|b → LITERAL PIPE LITERAL EOF', () => {
			const t = lex('a|b');
			expect(t.map(tk => tk.type)).toEqual(['LITERAL', 'PIPE', 'LITERAL', 'EOF']);
		});

		test('(a) → LPAREN LITERAL RPAREN EOF', () => {
			const t = lex('(a)');
			expect(t.map(tk => tk.type)).toEqual(['LPAREN', 'LITERAL', 'RPAREN', 'EOF']);
		});

		test('[a] → LBRACKET LITERAL RBRACKET EOF', () => {
			const t = lex('[a]');
			expect(t.map(tk => tk.type)).toEqual(['LBRACKET', 'LITERAL', 'RBRACKET', 'EOF']);
		});

		test('\\d+ → ESCAPE_SEQUENCE QUANTIFIER EOF', () => {
			const t = lex('\\d+');
			expect(t.map(tk => tk.type)).toEqual(['ESCAPE_SEQUENCE', 'QUANTIFIER', 'EOF']);
		});

		test('.* → DOT QUANTIFIER EOF', () => {
			const t = lex('.*');
			expect(t.map(tk => tk.type)).toEqual(['DOT', 'QUANTIFIER', 'EOF']);
		});

		test('\\bx\\b → ANCHOR LITERAL ANCHOR EOF', () => {
			const t = lex('\\bx\\b');
			expect(t.map(tk => tk.type)).toEqual(['ANCHOR', 'LITERAL', 'ANCHOR', 'EOF']);
		});

		test('(?:a|b) → LPAREN LITERAL PIPE LITERAL RPAREN EOF', () => {
			const t = lex('(?:a|b)');
			expect(t.map(tk => tk.type)).toEqual(['LPAREN', 'LITERAL', 'PIPE', 'LITERAL', 'RPAREN', 'EOF']);
		});

		test('[^a-z] → LBRACKET ANCHOR LITERAL LITERAL LITERAL RBRACKET EOF', () => {
			const t = lex('[^a-z]');
			expect(t.map(tk => tk.type)).toEqual(['LBRACKET', 'ANCHOR', 'LITERAL', 'LITERAL', 'LITERAL', 'RBRACKET', 'EOF']);
		});

		test('a{2,3}? → LITERAL QUANTIFIER EOF', () => {
			const t = lex('a{2,3}?');
			expect(t.map(tk => tk.type)).toEqual(['LITERAL', 'QUANTIFIER', 'EOF']);
		});

		test('(a)+ → LPAREN LITERAL RPAREN QUANTIFIER EOF', () => {
			const t = lex('(a)+');
			expect(t.map(tk => tk.type)).toEqual(['LPAREN', 'LITERAL', 'RPAREN', 'QUANTIFIER', 'EOF']);
		});

		test('\\1 → ESCAPE_SEQUENCE EOF', () => {
			const t = lex('\\1');
			expect(t.map(tk => tk.type)).toEqual(['ESCAPE_SEQUENCE', 'EOF']);
		});
	});

	// ─── Complex Tokenization Patterns ─────────────────────────────────

	describe('Complex Tokenization Patterns', () => {
		test('email pattern token count', () => {
			const t = lex('[\\w.+-]+@[\\w-]+\\.[a-zA-Z]{2,}');
			expect(t.length).toBeGreaterThan(15);
			expect(t[t.length - 1].type).toBe('EOF');
		});

		test('IP octet pattern: 25[0-5]', () => {
			const t = lex('25[0-5]');
			expect(t[0]).toMatchObject({ type: 'LITERAL', value: '2' });
			expect(t[1]).toMatchObject({ type: 'LITERAL', value: '5' });
			expect(t[2]).toMatchObject({ type: 'LBRACKET' });
		});

		test('hex pattern: [0-9a-fA-F]+', () => {
			const t = lex('[0-9a-fA-F]+');
			expect(t[0]).toMatchObject({ type: 'LBRACKET' });
			expect(t[t.length - 2]).toMatchObject({ type: 'QUANTIFIER', value: '+' });
		});

		test('password lookahead: (?=.*[A-Z])', () => {
			const t = lex('(?=.*[A-Z])');
			expect(t[0]).toMatchObject({ type: 'LPAREN', value: '(?=' });
			expect(t[t.length - 2]).toMatchObject({ type: 'RPAREN' });
		});

		test('backreference in pattern: (a)\\1', () => {
			const t = lex('(a)\\1');
			expect(t[0]).toMatchObject({ type: 'LPAREN' });
			expect(t[2]).toMatchObject({ type: 'RPAREN' });
			expect(t[3]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\1' });
		});

		test('multiple groups: (a)(b)(c)', () => {
			const t = lex('(a)(b)(c)');
			expect(t.filter(tk => tk.type === 'LPAREN')).toHaveLength(3);
			expect(t.filter(tk => tk.type === 'RPAREN')).toHaveLength(3);
		});

		test('nested groups: ((a))', () => {
			const t = lex('((a))');
			expect(t[0]).toMatchObject({ type: 'LPAREN', value: '(' });
			expect(t[1]).toMatchObject({ type: 'LPAREN', value: '(' });
			expect(t[3]).toMatchObject({ type: 'RPAREN' });
			expect(t[4]).toMatchObject({ type: 'RPAREN' });
		});

		test('alternation with quantifiers: a+|b*', () => {
			const t = lex('a+|b*');
			expect(t.map(tk => tk.type)).toEqual(['LITERAL', 'QUANTIFIER', 'PIPE', 'LITERAL', 'QUANTIFIER', 'EOF']);
		});

		test('complex anchored pattern: ^\\d{3}-\\d{4}$', () => {
			const t = lex('^\\d{3}-\\d{4}$');
			expect(t[0]).toMatchObject({ type: 'ANCHOR', value: '^' });
			expect(t[t.length - 2]).toMatchObject({ type: 'ANCHOR', value: '$' });
		});

		test('word boundary with class: \\b[A-Z]\\w+\\b', () => {
			const t = lex('\\b[A-Z]\\w+\\b');
			expect(t[0]).toMatchObject({ type: 'ANCHOR', value: '\\b' });
			expect(t[t.length - 2]).toMatchObject({ type: 'ANCHOR', value: '\\b' });
		});

		test('lazy dotstar: .*?', () => {
			const t = lex('.*?');
			expect(t.map(tk => tk.type)).toEqual(['DOT', 'QUANTIFIER', 'EOF']);
			expect(t[1].value).toBe('*?');
		});

		test('three-way alternation: x|y|z', () => {
			const t = lex('x|y|z');
			expect(t.filter(tk => tk.type === 'PIPE')).toHaveLength(2);
		});

		test('group with pipe: (a|b)', () => {
			const t = lex('(a|b)');
			expect(t.map(tk => tk.type)).toEqual(['LPAREN', 'LITERAL', 'PIPE', 'LITERAL', 'RPAREN', 'EOF']);
		});

		test('PCRE named group with content: (?<id>\\d+)', () => {
			const t = lex('(?<id>\\d+)', 'pcre');
			expect(t[0]).toMatchObject({ type: 'LPAREN' });
			expect(t[0].value).toContain('id');
			expect(t[1]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\d' });
		});

		test('unicode property with quantifier: \\p{L}+', () => {
			const t = lex('\\p{L}+');
			expect(t[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\p{L}' });
			expect(t[1]).toMatchObject({ type: 'QUANTIFIER', value: '+' });
		});

		test('multiple special classes: \\d\\w\\s\\D\\W\\S', () => {
			const t = lex('\\d\\w\\s\\D\\W\\S');
			expect(t.filter(tk => tk.type === 'ESCAPE_SEQUENCE')).toHaveLength(6);
		});

		test('possessive PCRE full pattern: \\w++@\\w++\\.\\w{2,}+', () => {
			const t = lex('\\w++@\\w++\\.\\w{2,}+', 'pcre');
			expect(t[1]).toMatchObject({ type: 'QUANTIFIER', value: '++' });
		});

		test('empty alternation in group: (|)', () => {
			const t = lex('(|)');
			expect(t.map(tk => tk.type)).toEqual(['LPAREN', 'PIPE', 'RPAREN', 'EOF']);
		});
	});

	// ─── Adjacent Token Types ──────────────────────────────────────────

	describe('Adjacent Token Types', () => {
		test('DOT + QUANTIFIER', () => {
			const t = lex('.+');
			expect(t[0].type).toBe('DOT');
			expect(t[1].type).toBe('QUANTIFIER');
		});

		test('ESCAPE + QUANTIFIER', () => {
			const t = lex('\\w*');
			expect(t[0].type).toBe('ESCAPE_SEQUENCE');
			expect(t[1].type).toBe('QUANTIFIER');
		});

		test('RBRACKET + QUANTIFIER', () => {
			const t = lex('[a]+');
			expect(t[2].type).toBe('RBRACKET');
			expect(t[3].type).toBe('QUANTIFIER');
		});

		test('RPAREN + QUANTIFIER', () => {
			const t = lex('(a)?');
			expect(t[2].type).toBe('RPAREN');
			expect(t[3].type).toBe('QUANTIFIER');
		});

		test('ANCHOR + LITERAL', () => {
			const t = lex('^a');
			expect(t[0].type).toBe('ANCHOR');
			expect(t[1].type).toBe('LITERAL');
		});

		test('LITERAL + ANCHOR', () => {
			const t = lex('a$');
			expect(t[0].type).toBe('LITERAL');
			expect(t[1].type).toBe('ANCHOR');
		});

		test('LPAREN + RPAREN (empty group)', () => {
			const t = lex('()');
			expect(t[0].type).toBe('LPAREN');
			expect(t[1].type).toBe('RPAREN');
		});

		test('LBRACKET + RBRACKET (empty class)', () => {
			const t = lex('[]');
			expect(t[0].type).toBe('LBRACKET');
			expect(t[1].type).toBe('RBRACKET');
		});

		test('RPAREN + PIPE', () => {
			const t = lex('(a)|');
			expect(t[2].type).toBe('RPAREN');
			expect(t[3].type).toBe('PIPE');
		});

		test('PIPE + LPAREN', () => {
			const t = lex('|(a)');
			expect(t[0].type).toBe('PIPE');
			expect(t[1].type).toBe('LPAREN');
		});

		test('QUANTIFIER + LITERAL', () => {
			const t = lex('a*b');
			expect(t[1].type).toBe('QUANTIFIER');
			expect(t[2].type).toBe('LITERAL');
		});

		test('QUANTIFIER + LPAREN', () => {
			const t = lex('a+(b)');
			expect(t[1].type).toBe('QUANTIFIER');
			expect(t[2].type).toBe('LPAREN');
		});

		test('QUANTIFIER + LBRACKET', () => {
			const t = lex('a+[b]');
			expect(t[1].type).toBe('QUANTIFIER');
			expect(t[2].type).toBe('LBRACKET');
		});

		test('DOT + DOT', () => {
			const t = lex('..');
			expect(t[0].type).toBe('DOT');
			expect(t[1].type).toBe('DOT');
		});

		test('ANCHOR + ANCHOR', () => {
			const t = lex('^$');
			expect(t[0].type).toBe('ANCHOR');
			expect(t[1].type).toBe('ANCHOR');
		});

		test('PIPE + PIPE', () => {
			const t = lex('||');
			expect(t[0].type).toBe('PIPE');
			expect(t[1].type).toBe('PIPE');
		});

		test('ESCAPE + ESCAPE', () => {
			const t = lex('\\d\\w');
			expect(t[0].type).toBe('ESCAPE_SEQUENCE');
			expect(t[1].type).toBe('ESCAPE_SEQUENCE');
		});

		test('ESCAPE + ANCHOR (boundary)', () => {
			const t = lex('\\d\\b');
			expect(t[0].type).toBe('ESCAPE_SEQUENCE');
			expect(t[1].type).toBe('ANCHOR');
		});

		test('ANCHOR + ESCAPE', () => {
			const t = lex('\\b\\d');
			expect(t[0].type).toBe('ANCHOR');
			expect(t[1].type).toBe('ESCAPE_SEQUENCE');
		});

		test('QUANTIFIER + QUANTIFIER (JS)', () => {
			const t = lex('a*+', 'js');
			expect(t[1].type).toBe('QUANTIFIER');
			expect(t[2].type).toBe('QUANTIFIER');
		});
	});

	// ─── Additional Position Tracking ──────────────────────────────────

	describe('Additional Position Tracking', () => {
		test('positions in complex pattern ^(a|b)+$', () => {
			const t = lex('^(a|b)+$');
			expect(t[0]).toMatchObject({ start: 0, end: 1, value: '^' });
			expect(t[1]).toMatchObject({ start: 1, end: 2, value: '(' });
			expect(t[2]).toMatchObject({ start: 2, end: 3, value: 'a' });
			expect(t[3]).toMatchObject({ start: 3, end: 4, value: '|' });
			expect(t[4]).toMatchObject({ start: 4, end: 5, value: 'b' });
			expect(t[5]).toMatchObject({ start: 5, end: 6, value: ')' });
			expect(t[6]).toMatchObject({ start: 6, end: 7, value: '+' });
			expect(t[7]).toMatchObject({ start: 7, end: 8, value: '$' });
		});

		test('positions with escape sequences', () => {
			const t = lex('a\\db');
			expect(t[0]).toMatchObject({ start: 0, end: 1 });
			expect(t[1]).toMatchObject({ start: 1, end: 3 });
			expect(t[2]).toMatchObject({ start: 3, end: 4 });
		});

		test('positions with brace quantifier', () => {
			const t = lex('a{10,20}b');
			expect(t[0]).toMatchObject({ start: 0, end: 1 });
			expect(t[1]).toMatchObject({ start: 1, end: 8 });
			expect(t[2]).toMatchObject({ start: 8, end: 9 });
		});

		test('positions with named group', () => {
			const t = lex('x(?<name>y)z');
			expect(t[0]).toMatchObject({ start: 0, end: 1, value: 'x' });
			expect(t[1]).toMatchObject({ start: 1, end: 9 });
			expect(t[2]).toMatchObject({ start: 9, end: 10, value: 'y' });
			expect(t[3]).toMatchObject({ start: 10, end: 11, value: ')' });
			expect(t[4]).toMatchObject({ start: 11, end: 12, value: 'z' });
		});

		test('positions with unicode property', () => {
			const t = lex('a\\p{Letter}b');
			expect(t[0]).toMatchObject({ start: 0, end: 1 });
			expect(t[1]).toMatchObject({ start: 1, end: 11 });
			expect(t[2]).toMatchObject({ start: 11, end: 12 });
		});

		test('positions with named backref', () => {
			const t = lex('a\\k<name>b');
			expect(t[0]).toMatchObject({ start: 0, end: 1 });
			expect(t[1]).toMatchObject({ start: 1, end: 9 });
			expect(t[2]).toMatchObject({ start: 9, end: 10 });
		});

		test('positions with lookbehind', () => {
			const t = lex('(?<=x)y');
			expect(t[0]).toMatchObject({ start: 0, end: 4, value: '(?<=' });
			expect(t[1]).toMatchObject({ start: 4, end: 5, value: 'x' });
			expect(t[2]).toMatchObject({ start: 5, end: 6, value: ')' });
			expect(t[3]).toMatchObject({ start: 6, end: 7, value: 'y' });
		});

		test('positions with Python backref', () => {
			const t = lex('a(?P=x)b', 'python');
			expect(t[0]).toMatchObject({ start: 0, end: 1, value: 'a' });
			expect(t[1]).toMatchObject({ start: 1, end: 7 });
			expect(t[2]).toMatchObject({ start: 7, end: 8, value: 'b' });
		});

		test('positions with possessive quantifier', () => {
			const t = lex('a++b', 'pcre');
			expect(t[0]).toMatchObject({ start: 0, end: 1 });
			expect(t[1]).toMatchObject({ start: 1, end: 3 });
			expect(t[2]).toMatchObject({ start: 3, end: 4 });
		});

		test('all positions contiguous (no gaps)', () => {
			const t = lex('(a+|[b])\\d');
			for (let i = 0; i < t.length - 1; i++) {
				if (t[i].type === 'EOF') break;
				expect(t[i].end).toBeLessThanOrEqual(t[i + 1].start);
			}
		});
	});

	// ─── Additional Edge Cases ─────────────────────────────────────────

	describe('Additional Edge Cases', () => {
		test('200 character input tokenizes fully', () => {
			const t = lex('a'.repeat(200));
			expect(t).toHaveLength(201);
		});

		test('50 pipes produce 50 PIPE tokens', () => {
			const t = lex('|'.repeat(50));
			expect(t.filter(tk => tk.type === 'PIPE')).toHaveLength(50);
		});

		test('20 groups produce correct paren count', () => {
			const pattern = '(a)'.repeat(20);
			const t = lex(pattern);
			expect(t.filter(tk => tk.type === 'LPAREN')).toHaveLength(20);
			expect(t.filter(tk => tk.type === 'RPAREN')).toHaveLength(20);
		});

		test('alternating escapes and literals', () => {
			const t = lex('\\da\\wb\\sc');
			expect(t[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE' });
			expect(t[1]).toMatchObject({ type: 'LITERAL' });
			expect(t[2]).toMatchObject({ type: 'ESCAPE_SEQUENCE' });
			expect(t[3]).toMatchObject({ type: 'LITERAL' });
		});

		test('deeply nested groups (10 levels)', () => {
			const pattern = '('.repeat(10) + 'a' + ')'.repeat(10);
			const t = lex(pattern);
			expect(t.filter(tk => tk.type === 'LPAREN')).toHaveLength(10);
			expect(t.filter(tk => tk.type === 'RPAREN')).toHaveLength(10);
		});

		test('mixed group types deeply nested', () => {
			const t = lex('((?:(?=a)))');
			expect(t[0]).toMatchObject({ type: 'LPAREN', value: '(' });
			expect(t[1]).toMatchObject({ type: 'LPAREN', value: '(?:' });
			expect(t[2]).toMatchObject({ type: 'LPAREN', value: '(?=' });
		});

		test('every metachar in sequence: .*+?^$|()[]{}', () => {
			const t = lex('.*+?^$|()[]{}');
			expect(t[0]).toMatchObject({ type: 'DOT' });
			expect(t[1]).toMatchObject({ type: 'QUANTIFIER' });
		});

		test('backslash then every metachar', () => {
			const t = lex('\\.\\*\\+\\?\\^\\$\\|\\(\\)\\[\\]\\{\\}');
			for (let i = 0; i < 12; i++) {
				expect(t[i].type).toBe('ESCAPE_SEQUENCE');
			}
		});

		test('quantifier at very end of input', () => {
			const t = lex('a*');
			expect(t[1]).toMatchObject({ type: 'QUANTIFIER' });
			expect(t[2]).toMatchObject({ type: 'EOF' });
		});

		test('multiple consecutive quantifiers: a*+?', () => {
			const t = lex('a*+?', 'js');
			expect(t[1]).toMatchObject({ type: 'QUANTIFIER', value: '*' });
			expect(t[2]).toMatchObject({ type: 'QUANTIFIER', value: '+?' });
		});

		test('emoji character as literal', () => {
			const t = lex('❤');
			expect(t[0]).toMatchObject({ type: 'LITERAL', value: '❤' });
		});

		test('mixed unicode and ASCII', () => {
			const t = lex('aéb');
			expect(t[0]).toMatchObject({ type: 'LITERAL', value: 'a' });
			expect(t[1]).toMatchObject({ type: 'LITERAL', value: 'é' });
			expect(t[2]).toMatchObject({ type: 'LITERAL', value: 'b' });
		});

		test('only special class escapes', () => {
			const t = lex('\\d\\D\\w\\W\\s\\S');
			expect(t).toHaveLength(7);
			for (let i = 0; i < 6; i++) {
				expect(t[i].type).toBe('ESCAPE_SEQUENCE');
			}
		});

		test('only anchors', () => {
			const t = lex('^$\\b\\B');
			expect(t).toHaveLength(5);
			for (let i = 0; i < 4; i++) {
				expect(t[i].type).toBe('ANCHOR');
			}
		});

		test('character class with all escape types inside', () => {
			const t = lex('[\\d\\w\\n\\t\\.]');
			expect(t[0]).toMatchObject({ type: 'LBRACKET' });
			for (let i = 1; i <= 5; i++) {
				expect(t[i].type).toBe('ESCAPE_SEQUENCE');
			}
		});

		test('Python named group with long name', () => {
			const t = lex('(?P<very_long_name_123>x)', 'python');
			expect(t[0]).toMatchObject({ type: 'LPAREN' });
			expect(t[0].value).toContain('very_long_name_123');
		});

		test('PCRE single-quote named group with long name', () => {
			const t = lex("(?'long_name'x)", 'pcre');
			expect(t[0]).toMatchObject({ type: 'LPAREN' });
			expect(t[0].value).toContain('long_name');
		});

		test('\\k with very long name', () => {
			const t = lex('\\k<very_long_backref_name>');
			expect(t[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE' });
			expect(t[0].value).toContain('very_long_backref_name');
		});

		test('\\p{} with long property name', () => {
			const t = lex('\\p{General_Category=Uppercase_Letter}');
			expect(t[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE' });
			expect(t[0].value).toBe('\\p{General_Category=Uppercase_Letter}');
		});

		test('consecutive brace quantifiers', () => {
			const t = lex('a{1}b{2}c{3}');
			expect(t[1]).toMatchObject({ type: 'QUANTIFIER', value: '{1}' });
			expect(t[3]).toMatchObject({ type: 'QUANTIFIER', value: '{2}' });
			expect(t[5]).toMatchObject({ type: 'QUANTIFIER', value: '{3}' });
		});

		test('pattern with every token type', () => {
			const t = lex('^(\\d|[a-z])+.?$');
			const types = t.map(tk => tk.type);
			expect(types).toContain('ANCHOR');
			expect(types).toContain('LPAREN');
			expect(types).toContain('ESCAPE_SEQUENCE');
			expect(types).toContain('PIPE');
			expect(types).toContain('LBRACKET');
			expect(types).toContain('LITERAL');
			expect(types).toContain('RBRACKET');
			expect(types).toContain('RPAREN');
			expect(types).toContain('QUANTIFIER');
			expect(types).toContain('DOT');
			expect(types).toContain('EOF');
		});
	});
});
