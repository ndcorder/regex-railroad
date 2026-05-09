import { describe, test, expect } from 'vitest';
import { parseFlags } from '../../src/lib/engine/steps';

describe('parseFlags', () => {
	test('parses empty flags', () => {
		const flags = parseFlags('');
		expect(flags.global).toBe(false);
		expect(flags.ignoreCase).toBe(false);
		expect(flags.multiline).toBe(false);
		expect(flags.dotAll).toBe(false);
	});

	test('parses g flag', () => {
		expect(parseFlags('g').global).toBe(true);
	});

	test('parses i flag', () => {
		expect(parseFlags('i').ignoreCase).toBe(true);
	});

	test('parses m flag', () => {
		expect(parseFlags('m').multiline).toBe(true);
	});

	test('parses s flag', () => {
		expect(parseFlags('s').dotAll).toBe(true);
	});

	test('parses combined flags', () => {
		const flags = parseFlags('gims');
		expect(flags.global).toBe(true);
		expect(flags.ignoreCase).toBe(true);
		expect(flags.multiline).toBe(true);
		expect(flags.dotAll).toBe(true);
	});

	test('ignores unknown flag characters', () => {
		const flags = parseFlags('gxyz');
		expect(flags.global).toBe(true);
		expect(flags.ignoreCase).toBe(false);
	});

	test('handles flags in any order', () => {
		const flags = parseFlags('smig');
		expect(flags.global).toBe(true);
		expect(flags.ignoreCase).toBe(true);
		expect(flags.multiline).toBe(true);
		expect(flags.dotAll).toBe(true);
	});
});
