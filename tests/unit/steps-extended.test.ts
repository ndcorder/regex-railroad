import { describe, test, expect } from 'vitest';
import { parseFlags } from '../../src/lib/engine/steps';
import type { RegexFlags } from '../../src/lib/engine/steps';

describe('Steps - Extended', () => {
	describe('Flag Parsing', () => {
		test('empty string yields all false', () => {
			const f = parseFlags('');
			expect(f.global).toBe(false); expect(f.ignoreCase).toBe(false); expect(f.multiline).toBe(false); expect(f.dotAll).toBe(false);
		});
		test('g alone', () => { const f = parseFlags('g'); expect(f.global).toBe(true); expect(f.ignoreCase).toBe(false); expect(f.multiline).toBe(false); expect(f.dotAll).toBe(false); });
		test('i alone', () => { const f = parseFlags('i'); expect(f.global).toBe(false); expect(f.ignoreCase).toBe(true); expect(f.multiline).toBe(false); expect(f.dotAll).toBe(false); });
		test('m alone', () => { const f = parseFlags('m'); expect(f.global).toBe(false); expect(f.ignoreCase).toBe(false); expect(f.multiline).toBe(true); expect(f.dotAll).toBe(false); });
		test('s alone', () => { const f = parseFlags('s'); expect(f.global).toBe(false); expect(f.ignoreCase).toBe(false); expect(f.multiline).toBe(false); expect(f.dotAll).toBe(true); });
		test('all flags combined gims', () => { const f = parseFlags('gims'); expect(f.global).toBe(true); expect(f.ignoreCase).toBe(true); expect(f.multiline).toBe(true); expect(f.dotAll).toBe(true); });
		test('duplicate flags ggg treated as single', () => { expect(parseFlags('ggg').global).toBe(true); });
		test('unknown flags xyz ignored', () => { const f = parseFlags('xyz'); expect(f.global).toBe(false); expect(f.ignoreCase).toBe(false); expect(f.multiline).toBe(false); expect(f.dotAll).toBe(false); });
		test('mixed known and unknown gxiy', () => { const f = parseFlags('gxiy'); expect(f.global).toBe(true); expect(f.ignoreCase).toBe(true); expect(f.multiline).toBe(false); expect(f.dotAll).toBe(false); });
		test('gi combination', () => { const f = parseFlags('gi'); expect(f.global).toBe(true); expect(f.ignoreCase).toBe(true); expect(f.multiline).toBe(false); expect(f.dotAll).toBe(false); });
		test('gm combination', () => { const f = parseFlags('gm'); expect(f.global).toBe(true); expect(f.multiline).toBe(true); });
		test('gs combination', () => { const f = parseFlags('gs'); expect(f.global).toBe(true); expect(f.dotAll).toBe(true); });
		test('im combination', () => { const f = parseFlags('im'); expect(f.ignoreCase).toBe(true); expect(f.multiline).toBe(true); });
		test('is combination', () => { const f = parseFlags('is'); expect(f.ignoreCase).toBe(true); expect(f.dotAll).toBe(true); });
		test('ms combination', () => { const f = parseFlags('ms'); expect(f.multiline).toBe(true); expect(f.dotAll).toBe(true); });
		test('reverse order smig', () => { const f = parseFlags('smig'); expect(f.global).toBe(true); expect(f.ignoreCase).toBe(true); expect(f.multiline).toBe(true); expect(f.dotAll).toBe(true); });
		test('very long flag string', () => { const f = parseFlags('ggggiiiimmmmssss'); expect(f.global).toBe(true); expect(f.ignoreCase).toBe(true); expect(f.multiline).toBe(true); expect(f.dotAll).toBe(true); });
	});

	describe('Three-Flag Combinations', () => {
		test('gim combination', () => { const f = parseFlags('gim'); expect(f.global).toBe(true); expect(f.ignoreCase).toBe(true); expect(f.multiline).toBe(true); expect(f.dotAll).toBe(false); });
		test('gis combination', () => { const f = parseFlags('gis'); expect(f.global).toBe(true); expect(f.ignoreCase).toBe(true); expect(f.multiline).toBe(false); expect(f.dotAll).toBe(true); });
		test('gms combination', () => { const f = parseFlags('gms'); expect(f.global).toBe(true); expect(f.ignoreCase).toBe(false); expect(f.multiline).toBe(true); expect(f.dotAll).toBe(true); });
		test('ims combination', () => { const f = parseFlags('ims'); expect(f.global).toBe(false); expect(f.ignoreCase).toBe(true); expect(f.multiline).toBe(true); expect(f.dotAll).toBe(true); });
	});

	describe('Non-Letter Input', () => {
		test('numeric string has all flags false', () => { const f = parseFlags('12345'); expect(f.global).toBe(false); expect(f.ignoreCase).toBe(false); });
		test('special characters have all flags false', () => { const f = parseFlags('!@#$%'); expect(f.global).toBe(false); expect(f.ignoreCase).toBe(false); });
		test('uppercase flags are not recognized', () => { const f = parseFlags('GIMS'); expect(f.global).toBe(false); expect(f.ignoreCase).toBe(false); expect(f.multiline).toBe(false); expect(f.dotAll).toBe(false); });
		test('spaces with flags still works', () => { const f = parseFlags(' g i m s '); expect(f.global).toBe(true); expect(f.ignoreCase).toBe(true); expect(f.multiline).toBe(true); expect(f.dotAll).toBe(true); });
		test('single space is not a flag', () => { expect(parseFlags(' ').global).toBe(false); });
		test('unicode characters are not flags', () => { expect(parseFlags('éüñ').global).toBe(false); });
		test('tab character is not a flag', () => { expect(parseFlags('\t').global).toBe(false); });
		test('newline character is not a flag', () => { expect(parseFlags('\n').global).toBe(false); });
	});

	describe('Type Validation', () => {
		test('return type has all four fields', () => {
			const f = parseFlags('');
			expect('global' in f).toBe(true); expect('ignoreCase' in f).toBe(true); expect('multiline' in f).toBe(true); expect('dotAll' in f).toBe(true);
		});
		test('values are booleans not truthy/falsy', () => {
			const f = parseFlags('gi');
			expect(typeof f.global).toBe('boolean'); expect(typeof f.ignoreCase).toBe('boolean'); expect(typeof f.multiline).toBe('boolean'); expect(typeof f.dotAll).toBe('boolean');
		});
		test('result satisfies RegexFlags interface', () => { const f: RegexFlags = parseFlags('gi'); expect(f.global).toBe(true); });
		test('empty result satisfies RegexFlags interface', () => { const f: RegexFlags = parseFlags(''); expect(f.global).toBe(false); });
		test('no extra properties beyond the four flags', () => {
			const keys = Object.keys(parseFlags('gims'));
			expect(keys).toHaveLength(4); expect(keys.sort()).toEqual(['dotAll', 'global', 'ignoreCase', 'multiline']);
		});
	});

	describe('Idempotency', () => {
		test('parsing same flags twice gives same result', () => { expect(parseFlags('gims')).toEqual(parseFlags('gims')); });
		test('flag order does not matter gi vs ig', () => { expect(parseFlags('gi')).toEqual(parseFlags('ig')); });
		test('flag order does not matter gims vs smig', () => { expect(parseFlags('gims')).toEqual(parseFlags('smig')); });
		test('flag order does not matter ms vs sm', () => { expect(parseFlags('ms')).toEqual(parseFlags('sm')); });
		test('duplicate flags same as single g', () => { expect(parseFlags('g')).toEqual(parseFlags('ggg')); });
		test('duplicate flags same as single gi', () => { expect(parseFlags('gi')).toEqual(parseFlags('ggii')); });
	});
});
