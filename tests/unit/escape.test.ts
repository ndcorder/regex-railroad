import { describe, test, expect } from 'vitest';
import { escapeForLanguage } from '../../src/lib/copy/escape';

describe('Escape', () => {
	test('escapes for JavaScript', () => {
		expect(escapeForLanguage('\\d+', 'g', 'javascript')).toBe('/\\d+/g');
	});

	test('escapes for Python', () => {
		expect(escapeForLanguage('\\d+', '', 'python')).toBe("r'\\d+'");
	});

	test('escapes for Java', () => {
		expect(escapeForLanguage('\\d+', '', 'java')).toBe('"\\\\d+"');
	});

	test('escapes for Go raw string', () => {
		expect(escapeForLanguage('\\d+', '', 'go')).toBe('`\\d+`');
	});

	test('escapes for C# verbatim', () => {
		expect(escapeForLanguage('he said "hi"', '', 'csharp')).toBe('@"he said ""hi"""');
	});

	test('escapes for Rust', () => {
		const result = escapeForLanguage('\\d+', '', 'rust');
		expect(result).toBe('r"\\d+"');
	});

	test('escapes for PHP', () => {
		const result = escapeForLanguage('\\d+', 'g', 'php');
		expect(result).toBe("'/\\d+/g'");
	});

	test('Python uses double quotes when pattern has single quotes', () => {
		const result = escapeForLanguage("it's", '', 'python');
		expect(result).toBe('r"it\'s"');
	});

	test('Go falls back to escaped string when pattern has backticks', () => {
		const result = escapeForLanguage('a`b', '', 'go');
		expect(result).toBe('"a`b"');
	});

	// --- Additional escape tests ---

	test('JavaScript includes flags', () => {
		expect(escapeForLanguage('abc', 'gi', 'javascript')).toBe('/abc/gi');
	});

	test('JavaScript with no flags', () => {
		expect(escapeForLanguage('abc', '', 'javascript')).toBe('/abc/');
	});

	test('Python triple quotes when pattern has both quote types', () => {
		const result = escapeForLanguage('it\'s a "test"', '', 'python');
		expect(result).toBe("r'''it's a \"test\"'''");
	});

	test('Java escapes backslashes and quotes', () => {
		const result = escapeForLanguage('\\d+\\.\\w+', '', 'java');
		expect(result).toBe('"\\\\d+\\\\.\\\\w+"');
	});

	test('Rust with no special chars uses simple raw string', () => {
		const result = escapeForLanguage('abc', '', 'rust');
		expect(result).toBe('r"abc"');
	});

	test('C# verbatim doubles all double quotes', () => {
		const result = escapeForLanguage('a"b"c', '', 'csharp');
		expect(result).toBe('@"a""b""c"');
	});

	test('C# verbatim with no special chars', () => {
		const result = escapeForLanguage('\\d+', '', 'csharp');
		expect(result).toBe('@"\\d+"');
	});

	test('PHP escapes single quotes in pattern', () => {
		const result = escapeForLanguage("it's", 'g', 'php');
		expect(result).toBe("'/it\\'s/g'");
	});

	test('empty regex for all languages', () => {
		expect(escapeForLanguage('', '', 'javascript')).toBe('//');
		expect(escapeForLanguage('', '', 'python')).toBe("r''");
		expect(escapeForLanguage('', '', 'java')).toBe('""');
		expect(escapeForLanguage('', '', 'go')).toBe('``');
		expect(escapeForLanguage('', '', 'rust')).toBe('r""');
		expect(escapeForLanguage('', '', 'csharp')).toBe('@""');
		expect(escapeForLanguage('', '', 'php')).toBe("'//'");
	});

	test('regex with special regex chars for JavaScript', () => {
		expect(escapeForLanguage('^(a|b)+$', 'g', 'javascript')).toBe('/^(a|b)+$/g');
	});

	test('Go raw string preserves backslashes', () => {
		expect(escapeForLanguage('\\d+\\.\\w+', '', 'go')).toBe('`\\d+\\.\\w+`');
	});

	test('Java handles complex pattern', () => {
		const result = escapeForLanguage('^[a-z]+@[a-z]+\\.[a-z]{2,}$', '', 'java');
		expect(result).toBe('"^[a-z]+@[a-z]+\\\\.[a-z]{2,}$"');
	});
});
