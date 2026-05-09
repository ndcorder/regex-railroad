import { describe, test, expect } from 'vitest';
import { Lexer } from '../../src/lib/parser/lexer';

describe('Lexer', () => {
	test('tokenizes simple string', () => {
		const lexer = new Lexer('abc', 'js');
		const tokens = lexer.tokenize();
		expect(tokens).toHaveLength(4); // 3 literals + EOF
		expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: 'a' });
		expect(tokens[1]).toMatchObject({ type: 'LITERAL', value: 'b' });
		expect(tokens[2]).toMatchObject({ type: 'LITERAL', value: 'c' });
		expect(tokens[3]).toMatchObject({ type: 'EOF' });
	});

	test('tokenizes metacharacters', () => {
		const lexer = new Lexer('.^$', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[0]).toMatchObject({ type: 'DOT' });
		expect(tokens[1]).toMatchObject({ type: 'ANCHOR', value: '^' });
		expect(tokens[2]).toMatchObject({ type: 'ANCHOR', value: '$' });
	});

	test('tokenizes pipe', () => {
		const lexer = new Lexer('a|b', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[1]).toMatchObject({ type: 'PIPE' });
	});

	test('tokenizes brackets', () => {
		const lexer = new Lexer('[a]', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[0]).toMatchObject({ type: 'LBRACKET' });
		expect(tokens[2]).toMatchObject({ type: 'RBRACKET' });
	});

	test('tokenizes parentheses', () => {
		const lexer = new Lexer('(a)', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(' });
		expect(tokens[2]).toMatchObject({ type: 'RPAREN' });
	});

	test('tokenizes non-capturing group modifier', () => {
		const lexer = new Lexer('(?:a)', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(?:' });
	});

	test('tokenizes lookahead modifiers', () => {
		const lexer = new Lexer('(?=a)(?!b)', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(?=' });
		expect(tokens[3]).toMatchObject({ type: 'LPAREN', value: '(?!' });
	});

	test('tokenizes lookbehind modifiers', () => {
		const lexer = new Lexer('(?<=a)(?<!b)', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[0]).toMatchObject({ type: 'LPAREN', value: '(?<=' });
		expect(tokens[3]).toMatchObject({ type: 'LPAREN', value: '(?<!' });
	});

	test('tokenizes quantifiers', () => {
		const lexer = new Lexer('a*b+c?', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '*' });
		expect(tokens[3]).toMatchObject({ type: 'QUANTIFIER', value: '+' });
		expect(tokens[5]).toMatchObject({ type: 'QUANTIFIER', value: '?' });
	});

	test('tokenizes lazy quantifiers', () => {
		const lexer = new Lexer('a*?b+?', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '*?' });
		expect(tokens[3]).toMatchObject({ type: 'QUANTIFIER', value: '+?' });
	});

	test('tokenizes brace quantifiers', () => {
		const lexer = new Lexer('a{3}b{2,5}c{1,}', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{3}' });
		expect(tokens[3]).toMatchObject({ type: 'QUANTIFIER', value: '{2,5}' });
		expect(tokens[5]).toMatchObject({ type: 'QUANTIFIER', value: '{1,}' });
	});

	test('tokenizes lazy brace quantifier', () => {
		const lexer = new Lexer('a{2,5}?', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '{2,5}?' });
	});

	test('tokenizes escape sequences', () => {
		const lexer = new Lexer('\\d\\w\\s', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\d' });
		expect(tokens[1]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\w' });
		expect(tokens[2]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\s' });
	});

	test('tokenizes word boundary as anchor', () => {
		const lexer = new Lexer('\\b\\B', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[0]).toMatchObject({ type: 'ANCHOR', value: '\\b' });
		expect(tokens[1]).toMatchObject({ type: 'ANCHOR', value: '\\B' });
	});

	test('tokenizes unicode property', () => {
		const lexer = new Lexer('\\p{Letter}', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\p{Letter}' });
	});

	test('tokenizes backreference', () => {
		const lexer = new Lexer('\\1\\9', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\1' });
		expect(tokens[1]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\9' });
	});

	test('tokenizes named backreference', () => {
		const lexer = new Lexer('\\k<name>', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\k<name>' });
	});

	test('tokenizes escaped literal characters', () => {
		const lexer = new Lexer('\\(\\)', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\(' });
		expect(tokens[1]).toMatchObject({ type: 'ESCAPE_SEQUENCE', value: '\\)' });
	});

	test('invalid brace is treated as literal', () => {
		const lexer = new Lexer('{abc}', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[0]).toMatchObject({ type: 'LITERAL', value: '{' });
	});

	test('backslash at end of input', () => {
		const lexer = new Lexer('a\\', 'js');
		const tokens = lexer.tokenize();
		expect(tokens).toHaveLength(3); // a, \, EOF
	});

	test('token positions are correct', () => {
		const lexer = new Lexer('a.b', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[0]).toMatchObject({ start: 0, end: 1 });
		expect(tokens[1]).toMatchObject({ start: 1, end: 2 });
		expect(tokens[2]).toMatchObject({ start: 2, end: 3 });
	});

	test('named group JS flavor', () => {
		const lexer = new Lexer('(?<foo>)', 'js');
		const tokens = lexer.tokenize();
		expect(tokens[0].type).toBe('LPAREN');
		expect(tokens[0].value).toContain('foo');
	});

	test('named group Python flavor', () => {
		const lexer = new Lexer('(?P<foo>)', 'python');
		const tokens = lexer.tokenize();
		expect(tokens[0].type).toBe('LPAREN');
		expect(tokens[0].value).toContain('foo');
	});

	test('Python backreference (?P=name)', () => {
		const lexer = new Lexer('(?P=foo)', 'python');
		const tokens = lexer.tokenize();
		expect(tokens[0]).toMatchObject({ type: 'ESCAPE_SEQUENCE' });
		expect(tokens[0].value).toContain('foo');
	});

	test('empty input produces only EOF', () => {
		const lexer = new Lexer('', 'js');
		const tokens = lexer.tokenize();
		expect(tokens).toHaveLength(1);
		expect(tokens[0]).toMatchObject({ type: 'EOF' });
	});

	test('PCRE possessive quantifier', () => {
		const lexer = new Lexer('a++', 'pcre');
		const tokens = lexer.tokenize();
		expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '++' });
	});

	test('JS does not parse possessive quantifier', () => {
		const lexer = new Lexer('a++', 'js');
		const tokens = lexer.tokenize();
		// In JS, ++ should be two quantifiers or quantifier + literal
		expect(tokens[1]).toMatchObject({ type: 'QUANTIFIER', value: '+' });
	});
});
