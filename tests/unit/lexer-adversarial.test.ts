import { describe, test, expect } from 'vitest';
import { Lexer } from '../../src/lib/parser/lexer';

function lex(pattern: string, flavor: 'js' | 'python' | 'pcre' = 'js') {
	return new Lexer(pattern, flavor).tokenize();
}

describe('Lexer - Adversarial', () => {
	// ─── Every Printable ASCII as Single-Char Input ───────────────────

	describe('Every printable ASCII as single-char input', () => {
		const expectedTypes: Record<string, string> = {
			'.': 'DOT', '*': 'QUANTIFIER', '+': 'QUANTIFIER', '?': 'QUANTIFIER',
			'^': 'ANCHOR', '$': 'ANCHOR', '|': 'PIPE',
			'(': 'LPAREN', ')': 'RPAREN', '[': 'LBRACKET', ']': 'RBRACKET'
		};

		for (let code = 32; code <= 126; code++) {
			const ch = String.fromCharCode(code);
			const expected = expectedTypes[ch] || 'LITERAL';
			if (ch === '\\') continue; // backslash handled separately
			if (ch === '{') {
				test(`ASCII ${code} '${ch}' → LITERAL (invalid brace)`, () => {
					expect(lex(ch)[0].type).toBe('LITERAL');
				});
			} else {
				test(`ASCII ${code} '${ch === "'" ? "'" : ch}' → ${expected}`, () => {
					const tokens = lex(ch);
					expect(tokens[0].type).toBe(expected);
					expect(tokens[tokens.length - 1].type).toBe('EOF');
				});
			}
		}

		test('backslash alone → LITERAL', () => {
			expect(lex('\\')[0]).toMatchObject({ type: 'LITERAL', value: '\\' });
		});
	});

	// ─── Metacharacter × Metacharacter 2-Char Combinations ───────────

	describe('Metacharacter × metacharacter 2-char combinations', () => {
		const metachars = ['.', '*', '+', '?', '^', '$', '|', '(', ')', '[', ']'];

		test('.* → DOT QUANTIFIER', () => {
			const t = lex('.*');
			expect(t[0].type).toBe('DOT');
			expect(t[1].type).toBe('QUANTIFIER');
		});

		test('.+ → DOT QUANTIFIER', () => {
			const t = lex('.+');
			expect(t[0].type).toBe('DOT');
			expect(t[1].type).toBe('QUANTIFIER');
		});

		test('.? → DOT QUANTIFIER', () => {
			const t = lex('.?');
			expect(t[0].type).toBe('DOT');
			expect(t[1].type).toBe('QUANTIFIER');
		});

		test('^$ → ANCHOR ANCHOR', () => {
			const t = lex('^$');
			expect(t[0].type).toBe('ANCHOR');
			expect(t[1].type).toBe('ANCHOR');
		});

		test('^. → ANCHOR DOT', () => {
			const t = lex('^.');
			expect(t[0].type).toBe('ANCHOR');
			expect(t[1].type).toBe('DOT');
		});

		test('(] → LPAREN RBRACKET', () => {
			const t = lex('(]');
			expect(t[0].type).toBe('LPAREN');
			expect(t[1].type).toBe('RBRACKET');
		});

		test(')( → RPAREN LPAREN', () => {
			const t = lex(')(');
			expect(t[0].type).toBe('RPAREN');
			expect(t[1].type).toBe('LPAREN');
		});

		test('[] → LBRACKET RBRACKET', () => {
			const t = lex('[]');
			expect(t[0].type).toBe('LBRACKET');
			expect(t[1].type).toBe('RBRACKET');
		});

		test('[( → LBRACKET LPAREN', () => {
			const t = lex('[(');
			expect(t[0].type).toBe('LBRACKET');
			expect(t[1].type).toBe('LPAREN');
		});

		test('|* → PIPE QUANTIFIER', () => {
			const t = lex('|*');
			expect(t[0].type).toBe('PIPE');
			expect(t[1].type).toBe('QUANTIFIER');
		});

		test('|| → PIPE PIPE', () => {
			const t = lex('||');
			expect(t[0].type).toBe('PIPE');
			expect(t[1].type).toBe('PIPE');
		});

		test('** → QUANTIFIER QUANTIFIER', () => {
			const t = lex('**');
			expect(t[0].type).toBe('QUANTIFIER');
			expect(t[1].type).toBe('QUANTIFIER');
		});

		test('++ in JS → QUANTIFIER QUANTIFIER', () => {
			const t = lex('++', 'js');
			expect(t[0].type).toBe('QUANTIFIER');
			expect(t[1].type).toBe('QUANTIFIER');
		});

		test('++ in PCRE → single QUANTIFIER ++', () => {
			const t = lex('++', 'pcre');
			expect(t[0]).toMatchObject({ type: 'QUANTIFIER', value: '++' });
		});

		test('?? → single QUANTIFIER ??', () => {
			const t = lex('??');
			expect(t[0]).toMatchObject({ type: 'QUANTIFIER', value: '??' });
		});

		test('*? → single QUANTIFIER *?', () => {
			const t = lex('*?');
			expect(t[0]).toMatchObject({ type: 'QUANTIFIER', value: '*?' });
		});

		test('+? → single QUANTIFIER +?', () => {
			const t = lex('+?');
			expect(t[0]).toMatchObject({ type: 'QUANTIFIER', value: '+?' });
		});

		test('.| → DOT PIPE', () => {
			const t = lex('.|');
			expect(t[0].type).toBe('DOT');
			expect(t[1].type).toBe('PIPE');
		});

		test('(. → LPAREN DOT', () => {
			const t = lex('(.');
			expect(t[0].type).toBe('LPAREN');
			expect(t[1].type).toBe('DOT');
		});

		test(') + → RPAREN QUANTIFIER', () => {
			const t = lex(')+');
			expect(t[0].type).toBe('RPAREN');
			expect(t[1].type).toBe('QUANTIFIER');
		});

		test(']* → RBRACKET QUANTIFIER', () => {
			const t = lex(']*');
			expect(t[0].type).toBe('RBRACKET');
			expect(t[1].type).toBe('QUANTIFIER');
		});

		test('$^ → ANCHOR ANCHOR', () => {
			const t = lex('$^');
			expect(t[0]).toMatchObject({ type: 'ANCHOR', value: '$' });
			expect(t[1]).toMatchObject({ type: 'ANCHOR', value: '^' });
		});

		test('every metachar pair does not crash', () => {
			for (const a of metachars) {
				for (const b of metachars) {
					const tokens = lex(a + b);
					expect(tokens.length).toBeGreaterThanOrEqual(2);
					expect(tokens[tokens.length - 1].type).toBe('EOF');
				}
			}
		});
	});

	// ─── Pathological Inputs ──────────────────────────────────────────

	describe('Pathological Inputs', () => {
		test('100 consecutive backslashes → 50 ESCAPE_SEQUENCE tokens', () => {
			const t = lex('\\'.repeat(100));
			const escapes = t.filter(tk => tk.type === 'ESCAPE_SEQUENCE');
			expect(escapes).toHaveLength(50);
		});

		test('99 consecutive backslashes → 49 ESCAPE_SEQUENCE + 1 LITERAL', () => {
			const t = lex('\\'.repeat(99));
			const escapes = t.filter(tk => tk.type === 'ESCAPE_SEQUENCE');
			const literals = t.filter(tk => tk.type === 'LITERAL');
			expect(escapes).toHaveLength(49);
			expect(literals).toHaveLength(1);
		});

		test('100 opening parens', () => {
			const t = lex('('.repeat(100));
			expect(t.filter(tk => tk.type === 'LPAREN')).toHaveLength(100);
		});

		test('100 closing parens', () => {
			const t = lex(')'.repeat(100));
			expect(t.filter(tk => tk.type === 'RPAREN')).toHaveLength(100);
		});

		test('100 opening brackets', () => {
			const t = lex('['.repeat(100));
			expect(t.filter(tk => tk.type === 'LBRACKET')).toHaveLength(100);
		});

		test('100 pipes', () => {
			const t = lex('|'.repeat(100));
			expect(t.filter(tk => tk.type === 'PIPE')).toHaveLength(100);
		});

		test('100 dots', () => {
			const t = lex('.'.repeat(100));
			expect(t.filter(tk => tk.type === 'DOT')).toHaveLength(100);
		});

		test('100 stars', () => {
			const t = lex('*'.repeat(100));
			const quants = t.filter(tk => tk.type === 'QUANTIFIER');
			expect(quants.length).toBeGreaterThan(0);
		});

		test('500 character literal string', () => {
			const t = lex('x'.repeat(500));
			expect(t).toHaveLength(501);
		});

		test('alternating paren-literal 50 times', () => {
			const pattern = '(a)'.repeat(50);
			const t = lex(pattern);
			expect(t.filter(tk => tk.type === 'LPAREN')).toHaveLength(50);
			expect(t.filter(tk => tk.type === 'RPAREN')).toHaveLength(50);
			expect(t.filter(tk => tk.type === 'LITERAL')).toHaveLength(50);
		});
	});

	// ─── Incomplete Escape Sequences at Various Positions ─────────────

	describe('Incomplete escape sequences at various positions', () => {
		test('backslash at end of 1-char input', () => {
			const t = lex('\\');
			expect(t[0]).toMatchObject({ type: 'LITERAL', value: '\\' });
		});

		test('backslash at end after 1 literal', () => {
			const t = lex('a\\');
			expect(t[1]).toMatchObject({ type: 'LITERAL', value: '\\' });
		});

		test('backslash at end after 5 literals', () => {
			const t = lex('abcde\\');
			expect(t[5]).toMatchObject({ type: 'LITERAL', value: '\\' });
		});

		test('backslash at end after escape', () => {
			const t = lex('\\d\\');
			expect(t[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\d' });
			expect(t[1]).toMatchObject({ type: 'LITERAL', value: '\\' });
		});

		test('backslash at end after group', () => {
			const t = lex('(a)\\');
			expect(t[3]).toMatchObject({ type: 'LITERAL', value: '\\' });
		});

		test('backslash at end after quantifier', () => {
			const t = lex('a+\\');
			expect(t[2]).toMatchObject({ type: 'LITERAL', value: '\\' });
		});

		test('backslash at end after bracket', () => {
			const t = lex('[a]\\');
			expect(t[3]).toMatchObject({ type: 'LITERAL', value: '\\' });
		});

		test('\\p at end (no brace)', () => {
			const t = lex('\\p');
			expect(t[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\p' });
		});

		test('\\p{ at end (unclosed)', () => {
			const t = lex('\\p{');
			expect(t[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE' });
		});

		test('\\p{abc at end (unclosed)', () => {
			const t = lex('\\p{abc');
			expect(t[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE' });
		});

		test('\\k at end (no delimiter)', () => {
			const t = lex('\\k');
			expect(t[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\k' });
		});

		test('\\k< at end (unclosed)', () => {
			const t = lex('\\k<');
			expect(t[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE' });
		});

		test('\\k<abc at end (unclosed)', () => {
			const t = lex('\\k<abc');
			expect(t[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE' });
			expect(t[0].value).toContain('\\k<');
		});
	});

	// ─── Character Class Member Type Combinations ─────────────────────

	describe('Character class member type combinations', () => {
		test('[a] single literal', () => {
			const t = lex('[a]');
			expect(t.map(tk => tk.type)).toEqual(['LBRACKET', 'LITERAL', 'RBRACKET', 'EOF']);
		});

		test('[\\d] single escape', () => {
			const t = lex('[\\d]');
			expect(t[1]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\d' });
		});

		test('[a-z] range', () => {
			const t = lex('[a-z]');
			expect(t[2]).toMatchObject({ type: 'LITERAL', value: '-' });
		});

		test('[^a] negation + literal', () => {
			const t = lex('[^a]');
			expect(t[1]).toMatchObject({ type: 'ANCHOR', value: '^' });
			expect(t[2]).toMatchObject({ type: 'LITERAL', value: 'a' });
		});

		test('[a-zA-Z0-9_\\-] mixed contents', () => {
			const t = lex('[a-zA-Z0-9_\\-]');
			expect(t[0]).toMatchObject({ type: 'LBRACKET' });
			expect(t[t.length - 2]).toMatchObject({ type: 'RBRACKET' });
		});

		test('[\\d\\w\\s\\D\\W\\S] all special classes inside', () => {
			const t = lex('[\\d\\w\\s\\D\\W\\S]');
			const escapes = t.filter(tk => tk.type === 'ESCAPE_SEQUENCE');
			expect(escapes).toHaveLength(6);
		});

		test('[\\]\\[\\\\] escaped brackets and backslash', () => {
			const t = lex('[\\]\\[\\\\]');
			expect(t[0]).toMatchObject({ type: 'LBRACKET' });
			expect(t[1]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\]' });
		});

		test('[.+*?|^${}()] metachar literals inside class', () => {
			const t = lex('[.+*?|^${}()]');
			expect(t[0]).toMatchObject({ type: 'LBRACKET' });
		});
	});

	// ─── Brace Quantifier Boundary Numbers ─────────────────────────────

	describe('Brace quantifier boundary numbers', () => {
		test('{0} → QUANTIFIER', () => { expect(lex('a{0}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{0}' }); });
		test('{1} → QUANTIFIER', () => { expect(lex('a{1}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{1}' }); });
		test('{255} → QUANTIFIER', () => { expect(lex('a{255}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{255}' }); });
		test('{256} → QUANTIFIER', () => { expect(lex('a{256}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{256}' }); });
		test('{9999} → QUANTIFIER', () => { expect(lex('a{9999}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{9999}' }); });
		test('{0,0} → QUANTIFIER', () => { expect(lex('a{0,0}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{0,0}' }); });
		test('{0,1} → QUANTIFIER', () => { expect(lex('a{0,1}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{0,1}' }); });
		test('{0,255} → QUANTIFIER', () => { expect(lex('a{0,255}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{0,255}' }); });
		test('{1,2} → QUANTIFIER', () => { expect(lex('a{1,2}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{1,2}' }); });
		test('{100,200} → QUANTIFIER', () => { expect(lex('a{100,200}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{100,200}' }); });
		test('{0,} → QUANTIFIER', () => { expect(lex('a{0,}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{0,}' }); });
		test('{999,} → QUANTIFIER', () => { expect(lex('a{999,}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{999,}' }); });
		test('{5,3} descending → QUANTIFIER (lexer accepts)', () => { expect(lex('a{5,3}')[1]).toMatchObject({ type: 'QUANTIFIER', value: '{5,3}' }); });
	});

	// ─── Token Stream Length for Known Patterns ───────────────────────

	describe('Token stream length for known patterns', () => {
		test('(a|b)+ → 7 tokens', () => { expect(lex('(a|b)+')).toHaveLength(7); });
		test('[a-z]{2,5} → 7 tokens', () => { expect(lex('[a-z]{2,5}')).toHaveLength(7); });
		test('(?:a) → 4 tokens', () => { expect(lex('(?:a)')).toHaveLength(4); });
		test('(?=a) → 4 tokens', () => { expect(lex('(?=a)')).toHaveLength(4); });
		test('(?<=a) → 4 tokens', () => { expect(lex('(?<=a)')).toHaveLength(4); });
		test('\\d{3}-\\d{4} → 6 tokens', () => { expect(lex('\\d{3}-\\d{4}')).toHaveLength(6); });
		test('^(a)+$ → 7 tokens', () => { expect(lex('^(a)+$')).toHaveLength(7); });
		test('\\w+\\b → 4 tokens', () => { expect(lex('\\w+\\b')).toHaveLength(4); });
		test('[^a-z] → 7 tokens', () => { expect(lex('[^a-z]')).toHaveLength(7); });
		test('a*?b+?c?? → 7 tokens', () => { expect(lex('a*?b+?c??')).toHaveLength(7); });
	});

	// ─── Every PCRE Possessive Quantifier Variant ──────────────────────

	describe('Every PCRE possessive quantifier variant', () => {
		test('*+ → QUANTIFIER *+', () => { expect(lex('a*+', 'pcre')[1]).toMatchObject({ value: '*+' }); });
		test('++ → QUANTIFIER ++', () => { expect(lex('a++', 'pcre')[1]).toMatchObject({ value: '++' }); });
		test('?+ → QUANTIFIER ?+', () => { expect(lex('a?+', 'pcre')[1]).toMatchObject({ value: '?+' }); });
		test('{2}+ → QUANTIFIER {2}+', () => { expect(lex('a{2}+', 'pcre')[1]).toMatchObject({ value: '{2}+' }); });
		test('{2,5}+ → QUANTIFIER {2,5}+', () => { expect(lex('a{2,5}+', 'pcre')[1]).toMatchObject({ value: '{2,5}+' }); });
		test('{2,}+ → QUANTIFIER {2,}+', () => { expect(lex('a{2,}+', 'pcre')[1]).toMatchObject({ value: '{2,}+' }); });
		test('{0}+ → QUANTIFIER {0}+', () => { expect(lex('a{0}+', 'pcre')[1]).toMatchObject({ value: '{0}+' }); });
		test('{0,1}+ → QUANTIFIER {0,1}+', () => { expect(lex('a{0,1}+', 'pcre')[1]).toMatchObject({ value: '{0,1}+' }); });

		test('possessive on dot: .++ in PCRE', () => { expect(lex('.++', 'pcre')[1]).toMatchObject({ type: 'QUANTIFIER', value: '++' }); });
		test('possessive on class: [a]*+ in PCRE', () => { expect(lex('[a]*+', 'pcre')[3]).toMatchObject({ type: 'QUANTIFIER', value: '*+' }); });
		test('possessive on group: (a)?+ in PCRE', () => { expect(lex('(a)?+', 'pcre')[3]).toMatchObject({ type: 'QUANTIFIER', value: '?+' }); });
		test('possessive on escape: \\d++ in PCRE', () => { expect(lex('\\d++', 'pcre')[1]).toMatchObject({ type: 'QUANTIFIER', value: '++' }); });
	});
});
