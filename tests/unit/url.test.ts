import { describe, test, expect } from 'vitest';
import { encodeState, decodeState } from '../../src/lib/sharing/url';

describe('URL Encoding', () => {
	test('round-trips state through URL encoding', () => {
		const state = {
			regex: '\\d{2,4}',
			testString: 'hello 2024',
			flavor: 'js' as const,
			flags: 'gi'
		};
		const hash = encodeState(state);
		const decoded = decodeState(hash);
		expect(decoded).toEqual(state);
	});

	test('handles special characters in regex', () => {
		const state = {
			regex: '[a-z]+@[a-z]+\\.com',
			testString: 'test@example.com',
			flavor: 'js' as const,
			flags: ''
		};
		const hash = encodeState(state);
		const decoded = decodeState(hash);
		expect(decoded).toEqual(state);
	});

	test('returns null for invalid hash', () => {
		expect(decodeState('#invalid=garbage')).toBeNull();
	});

	test('returns null for non-hash string', () => {
		expect(decodeState('no-hash')).toBeNull();
	});

	test('handles empty strings', () => {
		const state = { regex: '', testString: '', flavor: 'js' as const, flags: '' };
		const hash = encodeState(state);
		const decoded = decodeState(hash);
		expect(decoded).toEqual(state);
	});

	test('preserves flavor', () => {
		const state = { regex: 'a', testString: '', flavor: 'python' as const, flags: '' };
		const hash = encodeState(state);
		const decoded = decodeState(hash);
		expect(decoded?.flavor).toBe('python');
	});

	// --- Additional URL tests ---

	test('preserves pcre flavor', () => {
		const state = { regex: 'a', testString: '', flavor: 'pcre' as const, flags: '' };
		const hash = encodeState(state);
		const decoded = decodeState(hash);
		expect(decoded?.flavor).toBe('pcre');
	});

	test('preserves flags', () => {
		const state = { regex: 'a', testString: '', flavor: 'js' as const, flags: 'gims' };
		const hash = encodeState(state);
		const decoded = decodeState(hash);
		expect(decoded?.flags).toBe('gims');
	});

	test('handles regex with newlines', () => {
		const state = {
			regex: 'line1\nline2',
			testString: 'test\nstring',
			flavor: 'js' as const,
			flags: ''
		};
		const hash = encodeState(state);
		const decoded = decodeState(hash);
		expect(decoded).toEqual(state);
	});

	test('handles regex with unicode characters', () => {
		const state = {
			regex: '\\p{Script=Latin}',
			testString: 'cafe\u0301',
			flavor: 'js' as const,
			flags: 'u'
		};
		const hash = encodeState(state);
		const decoded = decodeState(hash);
		expect(decoded).toEqual(state);
	});

	test('handles regex with all base64 special characters', () => {
		const state = {
			regex: 'a+b/c=d',
			testString: 'x+y/z=w',
			flavor: 'js' as const,
			flags: ''
		};
		const hash = encodeState(state);
		const decoded = decodeState(hash);
		expect(decoded).toEqual(state);
	});

	test('returns null for invalid flavor', () => {
		const hash = '#r=YQ&t=&f=ruby&fl=';
		expect(decodeState(hash)).toBeNull();
	});

	test('returns null for missing r parameter', () => {
		const hash = '#t=YQ&f=js&fl=g';
		expect(decodeState(hash)).toBeNull();
	});

	test('returns null for missing f parameter', () => {
		const hash = '#r=YQ&t=YQ&fl=g';
		expect(decodeState(hash)).toBeNull();
	});

	test('handles missing t parameter as empty string', () => {
		const hash = '#r=YQ&f=js&fl=g';
		const decoded = decodeState(hash);
		expect(decoded?.testString).toBe('');
	});

	test('handles missing fl parameter as empty string', () => {
		const hash = '#r=YQ&t=YQ&f=js';
		const decoded = decodeState(hash);
		expect(decoded?.flags).toBe('');
	});

	test('hash starts with #', () => {
		const state = { regex: 'a', testString: 'b', flavor: 'js' as const, flags: '' };
		const hash = encodeState(state);
		expect(hash.startsWith('#')).toBe(true);
	});

	test('long regex round-trips correctly', () => {
		const longRegex = '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}';
		const state = {
			regex: longRegex,
			testString: 'user@example.com',
			flavor: 'js' as const,
			flags: 'gi'
		};
		const hash = encodeState(state);
		const decoded = decodeState(hash);
		expect(decoded).toEqual(state);
	});
});
