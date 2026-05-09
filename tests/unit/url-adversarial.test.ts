import { describe, test, expect } from 'vitest';
import { encodeState, decodeState } from '../../src/lib/sharing/url';
import type { AppState } from '../../src/lib/sharing/url';
import { patterns } from '../../src/lib/library/patterns';

function roundTrip(state: AppState): AppState | null {
	return decodeState(encodeState(state));
}

describe('URL - Adversarial', () => {
	describe('Round-Trip Every Library Pattern', () => {
		for (const p of patterns) {
			test(`pattern ${p.id} round-trips`, () => {
				const state: AppState = { regex: p.pattern, testString: p.examples[0]?.input ?? '', flavor: p.flavor, flags: p.flags };
				expect(roundTrip(state)).toEqual(state);
			});
		}
	});

	describe('Malicious/Malformed Hashes', () => {
		test('XSS attempt in hash', () => {
			expect(decodeState('#r=<script>alert(1)</script>&f=js')).toBeNull();
		});
		test('SQL injection string', () => {
			expect(decodeState("#r='; DROP TABLE users;--&f=js")).toBeNull();
		});
		test('extremely long hash (10KB+)', () => {
			const longVal = 'A'.repeat(10000);
			const hash = `#r=${longVal}&f=js`;
			const result = decodeState(hash);
			if (result) expect(typeof result.regex).toBe('string');
		});
		test('hash with javascript: protocol', () => {
			expect(decodeState('#r=javascript:alert(1)&f=js')).toBeNull();
		});
		test('hash with data: URI', () => {
			expect(decodeState('#r=data:text/html,<h1>hi</h1>&f=js')).toBeNull();
		});
		test('null bytes in hash', () => {
			expect(decodeState('#r=\x00\x00&f=js')).toBeNull();
		});
	});

	describe('Duplicate Parameters', () => {
		test('duplicate r parameter uses first', () => {
			const result = decodeState('#r=YQ&r=Yg&f=js');
			expect(result?.regex).toBe('a');
		});
		test('duplicate f parameter uses first', () => {
			const result = decodeState('#r=YQ&f=js&f=python');
			expect(result?.flavor).toBe('js');
		});
		test('duplicate fl parameter uses first', () => {
			const result = decodeState('#r=YQ&f=js&fl=g&fl=i');
			expect(result?.flags).toBe('g');
		});
	});

	describe('URL-Encoded Values', () => {
		test('URL-encoded r parameter', () => {
			const result = decodeState('#r=YQ%3D%3D&f=js');
			if (result) expect(typeof result.regex).toBe('string');
		});
		test('URL-encoded f parameter', () => {
			const result = decodeState('#r=YQ&f=%6A%73');
			expect(result?.flavor).toBe('js');
		});
		test('URL-encoded ampersand in value', () => {
			const state: AppState = { regex: 'a&b', testString: 'a&b', flavor: 'js', flags: '' };
			expect(roundTrip(state)).toEqual(state);
		});
	});

	describe('Empty Values', () => {
		test('r empty, f valid', () => {
			const result = decodeState('#r=&f=js');
			expect(result?.regex).toBe('');
		});
		test('t empty, rest valid', () => {
			const result = decodeState('#r=YQ&t=&f=js&fl=g');
			expect(result?.testString).toBe('');
		});
		test('fl empty, rest valid', () => {
			const result = decodeState('#r=YQ&t=YQ&f=js&fl=');
			expect(result?.flags).toBe('');
		});
		test('all empty except f', () => {
			const result = decodeState('#r=&t=&f=js&fl=');
			expect(result).not.toBeNull();
			expect(result?.regex).toBe('');
			expect(result?.testString).toBe('');
			expect(result?.flags).toBe('');
		});
	});

	describe('Extra Hash Characters', () => {
		test('double hash prefix', () => { expect(decodeState('##r=YQ&f=js')).toBeNull(); });
		test('triple hash prefix', () => { expect(decodeState('###r=YQ&f=js')).toBeNull(); });
		test('hash in middle of value via round-trip', () => {
			const state: AppState = { regex: 'a#b#c', testString: 'x#y', flavor: 'js', flags: '' };
			expect(roundTrip(state)).toEqual(state);
		});
	});

	describe('Every Printable ASCII Round-Trip', () => {
		test('all printable ASCII in regex', () => {
			let ascii = '';
			for (let i = 32; i < 127; i++) ascii += String.fromCharCode(i);
			const state: AppState = { regex: ascii, testString: '', flavor: 'js', flags: '' };
			expect(roundTrip(state)?.regex).toBe(ascii);
		});
		test('all printable ASCII in test string', () => {
			let ascii = '';
			for (let i = 32; i < 127; i++) ascii += String.fromCharCode(i);
			const state: AppState = { regex: '.', testString: ascii, flavor: 'js', flags: '' };
			expect(roundTrip(state)?.testString).toBe(ascii);
		});
		test('digits only', () => {
			const state: AppState = { regex: '0123456789', testString: '0123456789', flavor: 'js', flags: '' };
			expect(roundTrip(state)).toEqual(state);
		});
		test('punctuation only', () => {
			const punct = '!@#$%^&*()-_=+[]{}|;:\',.<>?/`~';
			const state: AppState = { regex: '.', testString: punct, flavor: 'js', flags: '' };
			expect(roundTrip(state)?.testString).toBe(punct);
		});
	});

	describe('Whitespace Variants Round-Trip', () => {
		test('tab', () => {
			const s: AppState = { regex: '.', testString: '\t', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('newline', () => {
			const s: AppState = { regex: '.', testString: '\n', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('carriage return', () => {
			const s: AppState = { regex: '.', testString: '\r', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('form feed', () => {
			const s: AppState = { regex: '.', testString: '\f', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('vertical tab', () => {
			const s: AppState = { regex: '.', testString: '\v', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('non-breaking space', () => {
			const s: AppState = { regex: '.', testString: ' ', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('zero-width space', () => {
			const s: AppState = { regex: '.', testString: '​', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('mixed whitespace', () => {
			const s: AppState = { regex: '\\s+', testString: ' \t\n\r\f\v', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
	});

	describe('Binary-ish Data', () => {
		test('null byte round-trip', () => {
			const s: AppState = { regex: '.', testString: '\x00', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('low ASCII control chars', () => {
			const s: AppState = { regex: '.', testString: '\x01\x02\x03', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
		test('DEL character', () => {
			const s: AppState = { regex: '.', testString: '\x7F', flavor: 'js', flags: '' };
			expect(roundTrip(s)).toEqual(s);
		});
	});
});
