import { describe, test, expect } from 'vitest';
import { encodeState, decodeState } from '../../src/lib/sharing/url';
import type { AppState } from '../../src/lib/sharing/url';

function roundTrip(state: AppState): AppState | null {
	return decodeState(encodeState(state));
}

describe('URL - Extended', () => {
	describe('Round-Trip Encoding', () => {
		test('simple regex', () => {
			expect(roundTrip({ regex: 'abc', testString: 'abc', flavor: 'js', flags: '' })).toEqual({ regex: 'abc', testString: 'abc', flavor: 'js', flags: '' });
		});
		test('complex regex with special chars', () => {
			const s: AppState = { regex: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$', testString: 'user@example.com', flavor: 'js', flags: 'gi' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('regex with unicode', () => {
			const s: AppState = { regex: '\\p{Script=Latin}', testString: 'café', flavor: 'js', flags: 'u' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('js flavor preserved', () => {
			expect(roundTrip({ regex: 'a', testString: '', flavor: 'js', flags: '' })?.flavor).toBe('js');
		});
		test('python flavor preserved', () => {
			expect(roundTrip({ regex: 'a', testString: '', flavor: 'python', flags: '' })?.flavor).toBe('python');
		});
		test('pcre flavor preserved', () => {
			expect(roundTrip({ regex: 'a', testString: '', flavor: 'pcre', flags: '' })?.flavor).toBe('pcre');
		});
		test('g flag preserved', () => {
			expect(roundTrip({ regex: 'a', testString: '', flavor: 'js', flags: 'g' })?.flags).toBe('g');
		});
		test('gi flags preserved', () => {
			expect(roundTrip({ regex: 'a', testString: '', flavor: 'js', flags: 'gi' })?.flags).toBe('gi');
		});
		test('gims flags preserved', () => {
			expect(roundTrip({ regex: 'a', testString: '', flavor: 'js', flags: 'gims' })?.flags).toBe('gims');
		});
		test('empty regex', () => {
			expect(roundTrip({ regex: '', testString: '', flavor: 'js', flags: '' })).toEqual({ regex: '', testString: '', flavor: 'js', flags: '' });
		});
		test('empty test string', () => {
			expect(roundTrip({ regex: 'abc', testString: '', flavor: 'js', flags: '' })?.testString).toBe('');
		});
		test('empty flags', () => {
			expect(roundTrip({ regex: 'abc', testString: 'x', flavor: 'js', flags: '' })?.flags).toBe('');
		});
		test('very long regex', () => {
			const s: AppState = { regex: '[a-zA-Z0-9]'.repeat(30), testString: 'test', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('test string with newlines', () => {
			const s: AppState = { regex: '^line', testString: 'line1\nline2\nline3', flavor: 'js', flags: 'm' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('test string with tabs', () => {
			const s: AppState = { regex: '\\t', testString: 'col1\tcol2\tcol3', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('test string with unicode emoji', () => {
			const s: AppState = { regex: '.', testString: 'hello 😀 world', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('test string with CJK characters', () => {
			const s: AppState = { regex: '.', testString: '你好世界', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('pattern with plus sign', () => {
			const s: AppState = { regex: 'a+b+c', testString: 'aabbc', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('pattern with forward slash', () => {
			const s: AppState = { regex: 'a/b/c', testString: 'a/b/c', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('pattern with equals sign', () => {
			const s: AppState = { regex: 'key=value', testString: 'key=value', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
	});

	describe('Round-Trip: Unicode Scripts', () => {
		test('Arabic text', () => {
			const s: AppState = { regex: '.', testString: 'مرحبا', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('Cyrillic text', () => {
			const s: AppState = { regex: '.', testString: 'Привет', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('Korean text', () => {
			const s: AppState = { regex: '.', testString: '안녕하세요', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('Japanese text', () => {
			const s: AppState = { regex: '.', testString: 'こんにちは', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('mixed emoji sequence', () => {
			const s: AppState = { regex: '.+', testString: '😀🎉👍', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('mathematical symbols', () => {
			const s: AppState = { regex: '.', testString: '√π∑∫Δ', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
	});

	describe('Round-Trip: Special URL Characters', () => {
		test('hash character in regex', () => {
			const s: AppState = { regex: 'a#b', testString: 'a#b', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('ampersand in regex', () => {
			const s: AppState = { regex: 'a&b', testString: 'a&b', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('equals in regex', () => {
			const s: AppState = { regex: 'a=b', testString: 'a=b', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('question mark in regex', () => {
			const s: AppState = { regex: 'a?b', testString: 'ab', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('percent in test string', () => {
			const s: AppState = { regex: '.', testString: '50%', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('angle brackets in regex', () => {
			const s: AppState = { regex: '<div>', testString: '<div>', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('backslashes in regex', () => {
			const s: AppState = { regex: '\\d+\\w+', testString: '42abc', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('braces in regex', () => {
			const s: AppState = { regex: 'a{2,5}', testString: 'aaa', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('pipe in regex', () => {
			const s: AppState = { regex: 'a|b|c', testString: 'b', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('parentheses in regex', () => {
			const s: AppState = { regex: '(a)(b)(c)', testString: 'abc', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
	});

	describe('Round-Trip: Whitespace Variations', () => {
		test('only spaces', () => {
			const s: AppState = { regex: ' +', testString: '   ', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('carriage return + newline', () => {
			const s: AppState = { regex: '.', testString: 'a\r\nb', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('multiple newlines', () => {
			const s: AppState = { regex: '.', testString: '\n\n\n', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('mixed whitespace', () => {
			const s: AppState = { regex: '\\s+', testString: ' \t\n\r', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
	});

	describe('Decode Edge Cases', () => {
		test('empty string returns null', () => { expect(decodeState('')).toBeNull(); });
		test('string without hash prefix returns null', () => { expect(decodeState('no-hash')).toBeNull(); });
		test('string without hash prefix but valid params returns null', () => { expect(decodeState('r=YQ&f=js')).toBeNull(); });
		test('missing r parameter returns null', () => { expect(decodeState('#t=YQ&f=js&fl=g')).toBeNull(); });
		test('missing f parameter returns null', () => { expect(decodeState('#r=YQ&t=YQ&fl=g')).toBeNull(); });
		test('invalid flavor ruby returns null', () => { expect(decodeState('#r=YQ&f=ruby&fl=')).toBeNull(); });
		test('invalid flavor perl returns null', () => { expect(decodeState('#r=YQ&f=perl')).toBeNull(); });
		test('invalid flavor empty string returns null', () => { expect(decodeState('#r=YQ&f=')).toBeNull(); });
		test('invalid base64 in r returns null', () => { expect(decodeState('#r=!!!invalid!!!&f=js')).toBeNull(); });
		test('missing t parameter defaults to empty test string', () => { expect(decodeState('#r=YQ&f=js&fl=g')?.testString).toBe(''); });
		test('missing fl parameter defaults to empty flags', () => { expect(decodeState('#r=YQ&t=YQ&f=js')?.flags).toBe(''); });
		test('extra unknown parameters are ignored', () => {
			const r = decodeState('#r=YQ&t=YQ&f=js&fl=g&extra=foo&bar=baz');
			expect(r).not.toBeNull();
			expect(r?.regex).toBe('a');
		});
		test('empty hash returns null', () => { expect(decodeState('#')).toBeNull(); });
		test('hash with only unknown params returns null', () => { expect(decodeState('#foo=bar')).toBeNull(); });
		test('completely garbage hash returns null', () => { expect(decodeState('#aaaa!!!bbb@@@ccc')).toBeNull(); });
		test('r parameter with empty value decodes to empty regex', () => { expect(decodeState('#r=&f=js')?.regex).toBe(''); });
		test('corrupted t parameter returns null', () => { expect(decodeState('#r=YQ&t=!!!&f=js')).toBeNull(); });
		test('double hash prefix returns null', () => { expect(decodeState('##r=YQ&f=js')).toBeNull(); });
		test('hash with only r parameter returns null', () => { expect(decodeState('#r=YQ')).toBeNull(); });
		test('hash with only f parameter returns null', () => { expect(decodeState('#f=js')).toBeNull(); });
		test('valid js flavor is accepted', () => { expect(decodeState('#r=YQ&f=js')?.flavor).toBe('js'); });
		test('valid python flavor is accepted', () => { expect(decodeState('#r=YQ&f=python')?.flavor).toBe('python'); });
		test('valid pcre flavor is accepted', () => { expect(decodeState('#r=YQ&f=pcre')?.flavor).toBe('pcre'); });
		test('case-sensitive flavor check rejects JS', () => { expect(decodeState('#r=YQ&f=JS')).toBeNull(); });
		test('flavor javascript is not valid', () => { expect(decodeState('#r=YQ&f=javascript')).toBeNull(); });
		test('flavor PCRE uppercase is not valid', () => { expect(decodeState('#r=YQ&f=PCRE')).toBeNull(); });
		test('flavor Python uppercase is not valid', () => { expect(decodeState('#r=YQ&f=Python')).toBeNull(); });
		test('only whitespace after hash returns null', () => { expect(decodeState('#   ')).toBeNull(); });
		test('f parameter with extra text', () => { expect(decodeState('#r=YQ&f=jscript')).toBeNull(); });
		test('extremely long r value still decodes', () => {
			const long = 'a'.repeat(1000);
			const s: AppState = { regex: long, testString: '', flavor: 'js', flags: '' };
			expect(decodeState(encodeState(s))?.regex).toBe(long);
		});
	});

	describe('Encode Format', () => {
		test('hash starts with #', () => {
			expect(encodeState({ regex: 'a', testString: 'b', flavor: 'js', flags: '' }).startsWith('#')).toBe(true);
		});
		test('contains r= parameter', () => {
			expect(encodeState({ regex: 'a', testString: '', flavor: 'js', flags: '' })).toContain('r=');
		});
		test('contains t= parameter', () => {
			expect(encodeState({ regex: 'a', testString: 'b', flavor: 'js', flags: '' })).toContain('t=');
		});
		test('contains f= parameter', () => {
			expect(encodeState({ regex: 'a', testString: '', flavor: 'js', flags: '' })).toContain('f=js');
		});
		test('contains fl= parameter', () => {
			expect(encodeState({ regex: 'a', testString: '', flavor: 'js', flags: 'gi' })).toContain('fl=gi');
		});
		test('base64url uses dash instead of plus', () => {
			expect(encodeState({ regex: '\x00\x00\x3e', testString: '', flavor: 'js', flags: '' })).not.toContain('+');
		});
		test('base64url uses underscore instead of slash', () => {
			expect(encodeState({ regex: '\x00\x00\x3f', testString: '', flavor: 'js', flags: '' })).not.toContain('/');
		});
		test('no padding equals signs in base64 values', () => {
			const hash = encodeState({ regex: 'a', testString: '', flavor: 'js', flags: '' });
			const params = new URLSearchParams(hash.slice(1));
			expect(params.get('r')!).not.toContain('=');
		});
		test('encodes properly for js flavor', () => {
			expect(encodeState({ regex: 'a', testString: '', flavor: 'js', flags: '' })).toContain('f=js');
		});
		test('encodes properly for python flavor', () => {
			expect(encodeState({ regex: 'a', testString: '', flavor: 'python', flags: '' })).toContain('f=python');
		});
		test('encodes properly for pcre flavor', () => {
			expect(encodeState({ regex: 'a', testString: '', flavor: 'pcre', flags: '' })).toContain('f=pcre');
		});
		test('flags preserved exactly', () => {
			expect(encodeState({ regex: 'a', testString: '', flavor: 'js', flags: 'gims' })).toContain('fl=gims');
		});
		test('parameter order is consistent', () => {
			const hash = encodeState({ regex: 'a', testString: 'b', flavor: 'js', flags: 'g' });
			const params = hash.slice(1).split('&').map((p) => p.split('=')[0]);
			expect(params).toEqual(['r', 't', 'f', 'fl']);
		});
		test('encoded hash is decodable', () => {
			const s: AppState = { regex: '\\d{3}-\\d{4}', testString: '555-1234', flavor: 'python', flags: 'gm' };
			expect(decodeState(encodeState(s))).toEqual(s);
		});
		test('special chars in regex do not break format', () => {
			const s: AppState = { regex: '(?:a|b)+(c)\\1{2,}', testString: 'abcc', flavor: 'js', flags: '' };
			const hash = encodeState(s);
			expect(hash.startsWith('#')).toBe(true);
			expect(decodeState(hash)).toEqual(s);
		});
		test('different regexes produce different hashes', () => {
			const h1 = encodeState({ regex: 'abc', testString: '', flavor: 'js', flags: '' });
			const h2 = encodeState({ regex: 'xyz', testString: '', flavor: 'js', flags: '' });
			expect(h1).not.toBe(h2);
		});
		test('different flavors produce different hashes', () => {
			const h1 = encodeState({ regex: 'a', testString: '', flavor: 'js', flags: '' });
			const h2 = encodeState({ regex: 'a', testString: '', flavor: 'python', flags: '' });
			expect(h1).not.toBe(h2);
		});
		test('different flags produce different hashes', () => {
			const h1 = encodeState({ regex: 'a', testString: '', flavor: 'js', flags: 'g' });
			const h2 = encodeState({ regex: 'a', testString: '', flavor: 'js', flags: 'i' });
			expect(h1).not.toBe(h2);
		});
		test('same input produces same hash', () => {
			const s: AppState = { regex: 'test', testString: 'hello', flavor: 'js', flags: 'g' };
			expect(encodeState(s)).toBe(encodeState(s));
		});
		test('hash contains no spaces', () => {
			const hash = encodeState({ regex: 'hello world', testString: 'test data', flavor: 'js', flags: '' });
			expect(hash.slice(1)).not.toContain(' ');
		});
	});
});
