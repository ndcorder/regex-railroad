import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { simulate } from '../../src/lib/engine/simulator';
import { parseFlags, type RegexFlags } from '../../src/lib/engine/steps';

function match(pattern: string, input: string, flags: RegexFlags = {}, stepLimit?: number) {
	const ast = parse(pattern, 'js');
	return simulate(ast.nodes, input, flags, stepLimit);
}

describe('Simulator - Extended', () => {
	// ─── 1. Literal Matching ───────────────────────────────────────────
	describe('Literal Matching', () => {
		test('single character match', () => {
			const r = match('a', 'a');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('multi-character literal', () => {
			const r = match('hello', 'say hello there');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 4, end: 9 });
		});

		test('case-sensitive by default rejects wrong case', () => {
			expect(match('abc', 'ABC').matched).toBe(false);
		});

		test('case-insensitive flag matches wrong case', () => {
			const r = match('abc', 'ABC', { ignoreCase: true });
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('match in the middle of string', () => {
			const r = match('cd', 'abcdef');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 2, end: 4 });
		});

		test('match at end of string', () => {
			const r = match('ef', 'abcdef');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 4, end: 6 });
		});

		test('no match returns false with null span', () => {
			const r = match('xyz', 'abc');
			expect(r.matched).toBe(false);
			expect(r.matchSpan).toBeNull();
		});

		test('empty string input fails for non-empty pattern', () => {
			expect(match('a', '').matched).toBe(false);
		});

		test('unicode character café', () => {
			const r = match('caf', 'café');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('escaped dot matches literal dot', () => {
			const r = match('\\.', 'a.b');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 1, end: 2 });
		});

		test('escaped star matches literal star', () => {
			const r = match('\\*', 'a*b');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 1, end: 2 });
		});

		test('escaped plus matches literal plus', () => {
			const r = match('\\+', '1+2');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 1, end: 2 });
		});

		test('literal match at every possible position', () => {
			const r = match('b', 'aaba');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 2, end: 3 });
		});

		test('case-insensitive mixed case pattern', () => {
			const r = match('HeLLo', 'hello', { ignoreCase: true });
			expect(r.matched).toBe(true);
		});

		test('repeated literal characters', () => {
			const r = match('aaa', 'baaab');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 1, end: 4 });
		});

		test('single char no match', () => {
			expect(match('z', 'abc').matched).toBe(false);
		});

		test('escaped backslash matches literal backslash', () => {
			const r = match('\\\\', 'a\\b');
			expect(r.matched).toBe(true);
		});

		test('long literal pattern', () => {
			const r = match('abcdefgh', 'xxabcdefghxx');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 2, end: 10 });
		});

		test('literal at exact start', () => {
			const r = match('ab', 'abcd');
			expect(r.matchSpan).toEqual({ start: 0, end: 2 });
		});

		test('literal match finds first occurrence', () => {
			const r = match('ab', 'xxabyyab');
			expect(r.matchSpan).toEqual({ start: 2, end: 4 });
		});

		test('digit literal matches digit character', () => {
			const r = match('5', '12345');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 4, end: 5 });
		});

		test('space literal matches space', () => {
			const r = match(' ', 'a b');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 1, end: 2 });
		});

		test('tab literal does not match space', () => {
			expect(match('\t', ' ').matched).toBe(false);
		});
	});

	// ─── 2. Dot Matching ──────────────────────────────────────────────
	describe('Dot Matching', () => {
		test('dot matches a letter', () => {
			const r = match('.', 'a');
			expect(r.matched).toBe(true);
		});

		test('dot matches a digit', () => {
			expect(match('.', '5').matched).toBe(true);
		});

		test('dot matches a space', () => {
			expect(match('.', ' ').matched).toBe(true);
		});

		test('dot matches a tab', () => {
			expect(match('.', '\t').matched).toBe(true);
		});

		test('dot matches carriage return', () => {
			expect(match('.', '\r').matched).toBe(true);
		});

		test('dot does NOT match newline by default', () => {
			expect(match('.', '\n').matched).toBe(false);
		});

		test('dot matches newline with dotAll flag', () => {
			expect(match('.', '\n', { dotAll: true }).matched).toBe(true);
		});

		test('dot does not match empty string', () => {
			expect(match('.', '').matched).toBe(false);
		});

		test('dot matches symbol characters', () => {
			expect(match('.', '@').matched).toBe(true);
			expect(match('.', '#').matched).toBe(true);
		});

		test('multiple dots match multiple chars', () => {
			const r = match('...', 'abcd');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('dot star matches everything on one line', () => {
			const r = match('.*', 'hello world');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 11 });
		});

		test('dot star stops at newline by default', () => {
			const r = match('.*', 'hello\nworld');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 5 });
		});

		test('dot star with dotAll spans newline', () => {
			const r = match('^.*$', 'hello\nworld', { dotAll: true });
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 11 });
		});

		test('dot plus requires at least one char', () => {
			expect(match('.+', '').matched).toBe(false);
			expect(match('.+', 'a').matched).toBe(true);
		});

		test('dot question matches zero or one char', () => {
			const r = match('^.?$', '');
			expect(r.matched).toBe(true);
			const r2 = match('^.?$', 'a');
			expect(r2.matched).toBe(true);
			const r3 = match('^.?$', 'ab');
			expect(r3.matched).toBe(false);
		});

		test('dot in multiline with dotAll matches newlines', () => {
			const r = match('.+', 'a\nb\nc', { dotAll: true });
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 5 });
		});

		test('dot matches underscore', () => {
			expect(match('.', '_').matched).toBe(true);
		});

		test('three dots fail on two-char input', () => {
			const r = match('^...$', 'ab');
			expect(r.matched).toBe(false);
		});

		test('dot followed by literal', () => {
			const r = match('.b', 'ab');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 2 });
		});
	});

	// ─── 3. Special Classes ────────────────────────────────────────────
	describe('Special Classes', () => {
		describe('\\d (digit)', () => {
			test('matches digits 0-9', () => {
				for (const d of '0123456789') {
					expect(match('\\d', d).matched).toBe(true);
				}
			});

			test('does not match letters', () => {
				expect(match('\\d', 'a').matched).toBe(false);
				expect(match('\\d', 'Z').matched).toBe(false);
			});

			test('does not match symbols', () => {
				expect(match('\\d', '@').matched).toBe(false);
				expect(match('\\d', '#').matched).toBe(false);
			});

			test('does not match space', () => {
				expect(match('\\d', ' ').matched).toBe(false);
			});

			test('\\d+ matches sequence of digits', () => {
				const r = match('\\d+', 'abc123def');
				expect(r.matched).toBe(true);
				expect(r.matchSpan).toEqual({ start: 3, end: 6 });
			});

			test('\\d{3} matches exactly 3 digits', () => {
				const r = match('^\\d{3}$', '123');
				expect(r.matched).toBe(true);
				expect(match('^\\d{3}$', '12').matched).toBe(false);
			});

			test('\\d* matches zero digits', () => {
				const r = match('^\\d*$', '');
				expect(r.matched).toBe(true);
			});
		});

		describe('\\D (non-digit)', () => {
			test('matches letters', () => {
				expect(match('\\D', 'a').matched).toBe(true);
				expect(match('\\D', 'Z').matched).toBe(true);
			});

			test('matches whitespace', () => {
				expect(match('\\D', ' ').matched).toBe(true);
				expect(match('\\D', '\t').matched).toBe(true);
			});

			test('matches symbols', () => {
				expect(match('\\D', '@').matched).toBe(true);
			});

			test('does not match digits', () => {
				for (const d of '0123456789') {
					expect(match('\\D', d).matched).toBe(false);
				}
			});

			test('\\D+ matches non-digit run', () => {
				const r = match('\\D+', '123abc456');
				expect(r.matched).toBe(true);
				expect(r.matchSpan).toEqual({ start: 3, end: 6 });
			});
		});

		describe('\\w (word)', () => {
			test('matches lowercase letters', () => {
				expect(match('\\w', 'a').matched).toBe(true);
				expect(match('\\w', 'z').matched).toBe(true);
			});

			test('matches uppercase letters', () => {
				expect(match('\\w', 'A').matched).toBe(true);
				expect(match('\\w', 'Z').matched).toBe(true);
			});

			test('matches digits', () => {
				expect(match('\\w', '0').matched).toBe(true);
				expect(match('\\w', '9').matched).toBe(true);
			});

			test('matches underscore', () => {
				expect(match('\\w', '_').matched).toBe(true);
			});

			test('does not match space', () => {
				expect(match('\\w', ' ').matched).toBe(false);
			});

			test('does not match symbols', () => {
				expect(match('\\w', '@').matched).toBe(false);
				expect(match('\\w', '-').matched).toBe(false);
			});

			test('\\w+ matches word', () => {
				const r = match('\\w+', 'hello world');
				expect(r.matchSpan).toEqual({ start: 0, end: 5 });
			});
		});

		describe('\\W (non-word)', () => {
			test('matches space', () => {
				expect(match('\\W', ' ').matched).toBe(true);
			});

			test('matches symbols', () => {
				expect(match('\\W', '@').matched).toBe(true);
				expect(match('\\W', '-').matched).toBe(true);
				expect(match('\\W', '!').matched).toBe(true);
			});

			test('does not match word characters', () => {
				expect(match('\\W', 'a').matched).toBe(false);
				expect(match('\\W', '5').matched).toBe(false);
				expect(match('\\W', '_').matched).toBe(false);
			});
		});

		describe('\\s (whitespace)', () => {
			test('matches space', () => {
				expect(match('\\s', ' ').matched).toBe(true);
			});

			test('matches tab', () => {
				expect(match('\\s', '\t').matched).toBe(true);
			});

			test('matches newline', () => {
				expect(match('\\s', '\n').matched).toBe(true);
			});

			test('matches carriage return', () => {
				expect(match('\\s', '\r').matched).toBe(true);
			});

			test('matches form feed', () => {
				expect(match('\\s', '\f').matched).toBe(true);
			});

			test('does not match letters', () => {
				expect(match('\\s', 'a').matched).toBe(false);
			});

			test('does not match digits', () => {
				expect(match('\\s', '5').matched).toBe(false);
			});

			test('\\s+ matches whitespace run', () => {
				const r = match('\\s+', 'a  \t b');
				expect(r.matched).toBe(true);
				expect(r.matchSpan).toEqual({ start: 1, end: 5 });
			});
		});

		describe('\\S (non-whitespace)', () => {
			test('matches letters', () => {
				expect(match('\\S', 'a').matched).toBe(true);
			});

			test('matches digits', () => {
				expect(match('\\S', '5').matched).toBe(true);
			});

			test('does not match whitespace', () => {
				expect(match('\\S', ' ').matched).toBe(false);
				expect(match('\\S', '\t').matched).toBe(false);
				expect(match('\\S', '\n').matched).toBe(false);
			});
		});

		describe('mixed special classes', () => {
			test('\\d\\w\\s sequence', () => {
				const r = match('\\d\\w\\s', '3a ');
				expect(r.matched).toBe(true);
				expect(r.matchSpan).toEqual({ start: 0, end: 3 });
			});

			test('special class on empty string fails', () => {
				expect(match('\\d', '').matched).toBe(false);
				expect(match('\\w', '').matched).toBe(false);
				expect(match('\\s', '').matched).toBe(false);
			});

			test('special class inside character class [\\d\\w]', () => {
				expect(match('[\\d\\w]', 'a').matched).toBe(true);
				expect(match('[\\d\\w]', '5').matched).toBe(true);
				expect(match('[\\d\\w]', ' ').matched).toBe(false);
			});

			test('[\\d.] matches digit or dot', () => {
				expect(match('[\\d.]', '5').matched).toBe(true);
				expect(match('[\\d.]', '.').matched).toBe(true);
				expect(match('[\\d.]', 'a').matched).toBe(false);
			});
		});
	});

	// ─── 4. Character Classes ──────────────────────────────────────────
	describe('Character Classes', () => {
		test('[abc] matches a, b, c', () => {
			expect(match('[abc]', 'a').matched).toBe(true);
			expect(match('[abc]', 'b').matched).toBe(true);
			expect(match('[abc]', 'c').matched).toBe(true);
		});

		test('[abc] does not match d', () => {
			expect(match('[abc]', 'd').matched).toBe(false);
		});

		test('[a-z] matches lowercase letters', () => {
			expect(match('[a-z]', 'a').matched).toBe(true);
			expect(match('[a-z]', 'm').matched).toBe(true);
			expect(match('[a-z]', 'z').matched).toBe(true);
		});

		test('[a-z] does not match uppercase', () => {
			expect(match('[a-z]', 'A').matched).toBe(false);
		});

		test('[a-z] does not match digits', () => {
			expect(match('[a-z]', '0').matched).toBe(false);
		});

		test('[a-zA-Z] matches both cases', () => {
			expect(match('[a-zA-Z]', 'a').matched).toBe(true);
			expect(match('[a-zA-Z]', 'Z').matched).toBe(true);
			expect(match('[a-zA-Z]', '5').matched).toBe(false);
		});

		test('[^abc] matches d but not a', () => {
			expect(match('[^abc]', 'd').matched).toBe(true);
			expect(match('[^abc]', 'a').matched).toBe(false);
		});

		test('[^a-z] matches uppercase and digits', () => {
			expect(match('[^a-z]', 'A').matched).toBe(true);
			expect(match('[^a-z]', '0').matched).toBe(true);
			expect(match('[^a-z]', 'a').matched).toBe(false);
		});

		test('[a-z0-9._] mixed members and ranges', () => {
			expect(match('[a-z0-9._]', 'a').matched).toBe(true);
			expect(match('[a-z0-9._]', '5').matched).toBe(true);
			expect(match('[a-z0-9._]', '.').matched).toBe(true);
			expect(match('[a-z0-9._]', '_').matched).toBe(true);
			expect(match('[a-z0-9._]', 'A').matched).toBe(false);
		});

		test('single member class [x] matches x only', () => {
			expect(match('[x]', 'x').matched).toBe(true);
			expect(match('[x]', 'y').matched).toBe(false);
		});

		test('[0-9] matches all digits', () => {
			for (const d of '0123456789') {
				expect(match('[0-9]', d).matched).toBe(true);
			}
			expect(match('[0-9]', 'a').matched).toBe(false);
		});

		test('character class with quantifier [a-z]+', () => {
			const r = match('[a-z]+', '123hello456');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 3, end: 8 });
		});

		test('character class no match on empty', () => {
			expect(match('[a-z]', '').matched).toBe(false);
		});

		test('negated range [^0-9] matches non-digits', () => {
			expect(match('[^0-9]', 'a').matched).toBe(true);
			expect(match('[^0-9]', '5').matched).toBe(false);
		});

		test('character class at end of input', () => {
			const r = match('[xyz]', 'abcz');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 3, end: 4 });
		});

		test('character class with special class inside [\\d.]', () => {
			expect(match('[\\d.]', '7').matched).toBe(true);
			expect(match('[\\d.]', '.').matched).toBe(true);
			expect(match('[\\d.]', 'a').matched).toBe(false);
		});

		test('character class with [\\w-] matches word chars and hyphen', () => {
			expect(match('[\\w-]', 'a').matched).toBe(true);
			expect(match('[\\w-]', '-').matched).toBe(true);
			expect(match('[\\w-]', ' ').matched).toBe(false);
		});

		test('multiple char classes in sequence', () => {
			const r = match('[a-z][0-9]', 'x5');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 2 });
		});

		test('negated class on empty string fails', () => {
			expect(match('[^a]', '').matched).toBe(false);
		});
	});

	// ─── 5. Anchors ────────────────────────────────────────────────────
	describe('Anchors', () => {
		test('^ at start of string matches', () => {
			expect(match('^a', 'abc').matched).toBe(true);
		});

		test('^ not at start fails', () => {
			expect(match('^b', 'abc').matched).toBe(false);
		});

		test('$ at end matches', () => {
			expect(match('c$', 'abc').matched).toBe(true);
		});

		test('$ not at end fails', () => {
			expect(match('b$', 'abc').matched).toBe(false);
		});

		test('^...$ exact match', () => {
			expect(match('^abc$', 'abc').matched).toBe(true);
			expect(match('^abc$', 'abcd').matched).toBe(false);
			expect(match('^abc$', 'xabc').matched).toBe(false);
		});

		test('\\b word boundary at start of word', () => {
			const r = match('\\bcat', 'the cat');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 4, end: 7 });
		});

		test('\\b word boundary at end of word', () => {
			expect(match('cat\\b', 'the cat sat').matched).toBe(true);
		});

		test('\\b between word and non-word', () => {
			const r = match('\\b\\d+\\b', 'abc 123 def');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 4, end: 7 });
		});

		test('\\B non-word boundary in middle of word', () => {
			const r = match('\\Bat', 'cat');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 1, end: 3 });
		});

		test('\\B fails at word boundary', () => {
			expect(match('\\Bcat', 'cat sat').matched).toBe(false);
		});

		test('\\B between two non-word characters', () => {
			const r = match('\\B!', '!!');
			expect(r.matched).toBe(true);
		});

		test('multiline ^ matches after newline', () => {
			const r = match('^hello', 'world\nhello', { multiline: true });
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 6, end: 11 });
		});

		test('multiline $ matches before newline', () => {
			const r = match('hello$', 'hello\nworld', { multiline: true });
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 5 });
		});

		test('non-multiline ^ does not match after newline', () => {
			expect(match('^hello', 'world\nhello').matched).toBe(false);
		});

		test('non-multiline $ does not match before newline', () => {
			expect(match('world$', 'world\nhello').matched).toBe(false);
		});

		test('\\b at start of input', () => {
			const r = match('\\bfoo', 'foo bar');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('\\b at end of input', () => {
			const r = match('bar\\b', 'foo bar');
			expect(r.matched).toBe(true);
		});

		test('anchor-only pattern ^', () => {
			const r = match('^', 'abc');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('anchor-only pattern $', () => {
			const r = match('$', 'abc');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 3, end: 3 });
		});

		test('^$ matches empty string', () => {
			expect(match('^$', '').matched).toBe(true);
		});

		test('^$ does not match non-empty string', () => {
			expect(match('^$', 'a').matched).toBe(false);
		});

		test('anchor steps have anchor-check action', () => {
			const r = match('^a', 'a');
			expect(r.steps.some(s => s.action === 'anchor-check')).toBe(true);
		});

		test('multiple ^ with multiline', () => {
			const r1 = match('^line', 'line1\nline2', { multiline: true });
			expect(r1.matched).toBe(true);
			expect(r1.matchSpan).toEqual({ start: 0, end: 4 });
		});

		test('\\b does not match between two non-word chars', () => {
			expect(match('\\b', '  ', {}).steps.some(s => s.action === 'fail')).toBe(true);
		});

		test('\\b in the middle of digits', () => {
			expect(match('1\\b2', '12').matched).toBe(false);
		});

		test('$ at end of input with multiline on empty last line', () => {
			const r = match('abc$', 'abc\n', { multiline: true });
			expect(r.matched).toBe(true);
		});

		test('^ on empty string matches', () => {
			expect(match('^', '').matched).toBe(true);
		});

		test('$ on empty string matches', () => {
			expect(match('$', '').matched).toBe(true);
		});
	});

	// ─── 6. Groups & Captures ──────────────────────────────────────────
	describe('Groups & Captures', () => {
		test('capturing group creates numbered capture', () => {
			const r = match('(abc)', 'abc');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('abc');
		});

		test('multiple groups numbered sequentially', () => {
			const r = match('(a)(b)(c)', 'abc');
			expect(r.groups.get(1)?.value).toBe('a');
			expect(r.groups.get(2)?.value).toBe('b');
			expect(r.groups.get(3)?.value).toBe('c');
		});

		test('named group captures with name key', () => {
			const r = match('(?<year>\\d{4})', '2024');
			expect(r.groups.get('year')?.value).toBe('2024');
		});

		test('named group also accessible by number', () => {
			const r = match('(?<year>\\d{4})', '2024');
			expect(r.groups.get(1)?.value).toBe('2024');
		});

		test('non-capturing group creates no capture', () => {
			const r = match('(?:abc)', 'abc');
			expect(r.matched).toBe(true);
			expect(r.groups.size).toBe(0);
		});

		test('non-capturing group does not affect numbering', () => {
			const r = match('(?:a)(b)', 'ab');
			expect(r.groups.get(1)?.value).toBe('b');
			expect(r.groups.has(2)).toBe(false);
		});

		test('nested groups outer=1 inner=2,3', () => {
			const r = match('((a)(b))', 'ab');
			expect(r.groups.get(1)?.value).toBe('ab');
			expect(r.groups.get(2)?.value).toBe('a');
			expect(r.groups.get(3)?.value).toBe('b');
		});

		test('group with alternation captures matched branch', () => {
			const r = match('(cat|dog)', 'a dog');
			expect(r.groups.get(1)?.value).toBe('dog');
		});

		test('group with quantifier captures last iteration', () => {
			const r = match('(ab)+', 'ababab');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('ab');
		});

		test('five capturing groups', () => {
			const r = match('(a)(b)(c)(d)(e)', 'abcde');
			expect(r.groups.size).toBe(5);
			expect(r.groups.get(5)?.value).toBe('e');
		});

		test('empty group matches empty string', () => {
			const r = match('()', 'abc');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('');
		});

		test('group capture has correct start/end span', () => {
			const r = match('x(ab)y', 'xaby');
			expect(r.groups.get(1)).toEqual({ start: 1, end: 3, value: 'ab' });
		});

		test('nested group with quantifier', () => {
			const r = match('(a(b))+', 'abab');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('ab');
			expect(r.groups.get(2)?.value).toBe('b');
		});

		test('named and numbered groups coexist', () => {
			const r = match('(a)(?<second>b)', 'ab');
			expect(r.groups.get(1)?.value).toBe('a');
			expect(r.groups.get('second')?.value).toBe('b');
			expect(r.groups.get(2)?.value).toBe('b');
		});

		test('group inside alternation', () => {
			const r = match('(a)|(b)', 'b');
			expect(r.matched).toBe(true);
			expect(r.groups.get(2)?.value).toBe('b');
		});

		test('group with complex content', () => {
			const r = match('(\\d{2,4})', 'abc12345');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toMatch(/^\d{2,4}$/);
		});

		test('deeply nested groups', () => {
			const r = match('(((a)))', 'a');
			expect(r.groups.get(1)?.value).toBe('a');
			expect(r.groups.get(2)?.value).toBe('a');
			expect(r.groups.get(3)?.value).toBe('a');
		});

		test('group followed by quantified group', () => {
			const r = match('(a)(b){2}', 'abb');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('a');
			expect(r.groups.get(2)?.value).toBe('b');
		});
	});

	// ─── 7. Quantifiers — Greedy ───────────────────────────────────────
	describe('Quantifiers — Greedy', () => {
		test('a* on empty matches empty', () => {
			const r = match('^a*$', '');
			expect(r.matched).toBe(true);
		});

		test('a* on single char', () => {
			const r = match('a*', 'a');
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('a* on multiple chars', () => {
			const r = match('a*', 'aaaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 4 });
		});

		test('a+ on empty fails', () => {
			expect(match('^a+$', '').matched).toBe(false);
		});

		test('a+ on single char', () => {
			const r = match('a+', 'a');
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('a+ on multiple chars takes all', () => {
			const r = match('a+', 'aaaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 4 });
		});

		test('a? on empty matches empty', () => {
			const r = match('^a?$', '');
			expect(r.matched).toBe(true);
		});

		test('a? on single char', () => {
			const r = match('^a?$', 'a');
			expect(r.matched).toBe(true);
		});

		test('a? on multiple chars matches one greedily', () => {
			const r = match('a?', 'aa');
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('a{3} exact on 3 chars', () => {
			const r = match('^a{3}$', 'aaa');
			expect(r.matched).toBe(true);
		});

		test('a{3} fails on 2 chars', () => {
			expect(match('^a{3}$', 'aa').matched).toBe(false);
		});

		test('a{3} on 4 chars matches first 3', () => {
			const r = match('a{3}', 'aaaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('a{2,4} range: 1 fails', () => {
			expect(match('^a{2,4}$', 'a').matched).toBe(false);
		});

		test('a{2,4} range: 2 matches', () => {
			expect(match('^a{2,4}$', 'aa').matched).toBe(true);
		});

		test('a{2,4} range: 3 matches', () => {
			expect(match('^a{2,4}$', 'aaa').matched).toBe(true);
		});

		test('a{2,4} range: 4 matches', () => {
			expect(match('^a{2,4}$', 'aaaa').matched).toBe(true);
		});

		test('a{2,4} range: 5 fails exact match', () => {
			expect(match('^a{2,4}$', 'aaaaa').matched).toBe(false);
		});

		test('a{2,4} greedy takes maximum', () => {
			const r = match('a{2,4}', 'aaaaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 4 });
		});

		test('a{3,} matches 3 or more', () => {
			expect(match('^a{3,}$', 'aa').matched).toBe(false);
			expect(match('^a{3,}$', 'aaa').matched).toBe(true);
			expect(match('^a{3,}$', 'aaaaaaaaaa').matched).toBe(true);
		});

		test('a{0} matches empty', () => {
			const r = match('^a{0}$', '');
			expect(r.matched).toBe(true);
		});

		test('greedy takes maximum: a+ on aaaa matches all 4', () => {
			const r = match('a+', 'aaaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 4 });
		});

		test('greedy with backtracking: a+a on aaa', () => {
			const r = match('a+a', 'aaa');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
			expect(r.steps.some(s => s.action === 'backtrack')).toBe(true);
		});

		test('quantifier on group: (ab){2}', () => {
			const r = match('^(ab){2}$', 'abab');
			expect(r.matched).toBe(true);
		});

		test('quantifier on group fails with insufficient repeats', () => {
			expect(match('^(ab){2}$', 'ab').matched).toBe(false);
		});

		test('quantifier on char class: [a-z]+', () => {
			const r = match('[a-z]+', 'HELLO world');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 6, end: 11 });
		});

		test('quantifier on dot: .+ matches everything', () => {
			const r = match('.+', 'hello world');
			expect(r.matchSpan).toEqual({ start: 0, end: 11 });
		});

		test('quantifier on special class: \\d{4}', () => {
			const r = match('\\d{4}', 'year2024end');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 4, end: 8 });
		});

		test('.* matches empty string', () => {
			const r = match('^.*$', '');
			expect(r.matched).toBe(true);
		});

		test('greedy quantifier with complex backtracking .*x', () => {
			const r = match('.*x', 'abcx');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 4 });
		});

		test('quantifier {1,1} behaves like no quantifier', () => {
			const r = match('^a{1,1}$', 'a');
			expect(r.matched).toBe(true);
			expect(match('^a{1,1}$', 'aa').matched).toBe(false);
		});

		test('star quantifier on non-matching char', () => {
			const r = match('^a*b$', 'b');
			expect(r.matched).toBe(true);
		});

		test('plus on character that appears once', () => {
			const r = match('^a+$', 'a');
			expect(r.matched).toBe(true);
		});
	});

	// ─── 8. Quantifiers — Lazy ────────────────────────────────────────
	describe('Quantifiers — Lazy', () => {
		test('a*? on aaa matches empty (0 chars)', () => {
			const r = match('a*?', 'aaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('a+? on aaa matches 1 char', () => {
			const r = match('a+?', 'aaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('a?? on a matches empty', () => {
			const r = match('a??', 'a');
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('a{2,4}? on aaaa matches 2', () => {
			const r = match('a{2,4}?', 'aaaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 2 });
		});

		test('lazy with following context: a+?b on aaab', () => {
			const r = match('a+?b', 'aaab');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 4 });
		});

		test('lazy quoted string: ".*?"', () => {
			const r = match('".*?"', '"hello" "world"');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 7 });
		});

		test('lazy HTML tag: <.+?>', () => {
			const r = match('<.+?>', '<b>text</b>');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('lazy vs greedy: greedy .* captures all between quotes', () => {
			const greedy = match('".*"', '"a" "b"');
			const lazy = match('".*?"', '"a" "b"');
			expect(greedy.matchSpan).toEqual({ start: 0, end: 7 });
			expect(lazy.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('lazy + on single char required', () => {
			const r = match('^a+?$', 'a');
			expect(r.matched).toBe(true);
		});

		test('lazy {3,5}? takes minimum 3', () => {
			const r = match('a{3,5}?', 'aaaaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('lazy quantifier forced to expand by context', () => {
			const r = match('a+?aa', 'aaaa');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('lazy star with required suffix', () => {
			const r = match('.*?end', 'start middle end');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 16 });
		});

		test('lazy \\d+? matches single digit', () => {
			const r = match('\\d+?', '12345');
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('lazy quantifier on empty fails same as greedy', () => {
			expect(match('^a+?$', '').matched).toBe(false);
		});

		test('lazy \\w+? matches single word char', () => {
			const r = match('\\w+?', 'abc');
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('lazy quantifier with anchored end', () => {
			const r = match('^a+?$', 'aaa');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('lazy {0,}? same as *?', () => {
			const r = match('a{0,}?', 'aaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('lazy {1,}? same as +?', () => {
			const r = match('a{1,}?', 'aaa');
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('lazy {0,1}? same as ??', () => {
			const r = match('a{0,1}?', 'a');
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('lazy inside group: (a+?)b', () => {
			const r = match('(a+?)b', 'aaab');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('aaa');
		});
	});

	// ─── 9. Alternation ────────────────────────────────────────────────
	describe('Alternation', () => {
		test('a|b matches a', () => {
			const r = match('a|b', 'a');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('a|b matches b', () => {
			const r = match('a|b', 'b');
			expect(r.matched).toBe(true);
		});

		test('a|b does not match c', () => {
			expect(match('a|b', 'c').matched).toBe(false);
		});

		test('cat|dog in longer string', () => {
			const r = match('cat|dog', 'I love dogs');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 7, end: 10 });
		});

		test('three alternatives: a|b|c|d', () => {
			expect(match('a|b|c|d', 'c').matched).toBe(true);
			expect(match('a|b|c|d', 'd').matched).toBe(true);
			expect(match('a|b|c|d', 'e').matched).toBe(false);
		});

		test('overlapping: a|ab prefers first', () => {
			const r = match('a|ab', 'ab');
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('complex branches: \\d+|[a-z]+ on mixed', () => {
			const r = match('\\d+|[a-z]+', 'abc123');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('alternation with anchors: ^a|^b', () => {
			expect(match('^a|^b', 'a').matched).toBe(true);
			expect(match('^a|^b', 'b').matched).toBe(true);
			expect(match('^a|^b', 'c').matched).toBe(false);
		});

		test('alternation inside group captures', () => {
			const r = match('(yes|no)', 'say no');
			expect(r.groups.get(1)?.value).toBe('no');
		});

		test('nested alternation: (a|b)|(c|d)', () => {
			const r = match('(a|b)|(c|d)', 'c');
			expect(r.matched).toBe(true);
			expect(r.groups.get(2)?.value).toBe('c');
		});

		test('alternation with different-length matches', () => {
			const r = match('abc|xy', 'xy');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 2 });
		});

		test('alternation branch steps recorded', () => {
			const r = match('a|b', 'b');
			expect(r.steps.some(s => s.action === 'branch')).toBe(true);
		});

		test('alternation tries first branch first', () => {
			const r = match('(x|y|z)', 'z');
			expect(r.matched).toBe(true);
			const branchSteps = r.steps.filter(s => s.action === 'branch');
			expect(branchSteps.length).toBeGreaterThan(0);
		});

		test('longer first alt matches when it fits', () => {
			const r = match('abc|a', 'abc');
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('alternation with quantifiers in branches', () => {
			const r = match('\\d+|\\w+', '123');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('alternation matching empty first branch', () => {
			const r = match('|a', 'a');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('alternation with group on each branch', () => {
			const r = match('(\\d+)|(\\w+)', 'abc');
			expect(r.matched).toBe(true);
			expect(r.groups.get(2)?.value).toBe('abc');
		});

		test('nested alternation inside quantifier', () => {
			const r = match('(a|b)+', 'abba');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 4 });
		});

		test('alternation backtrack recorded', () => {
			const r = match('a|b', 'b');
			expect(r.steps.some(s => s.action === 'backtrack')).toBe(true);
		});
	});

	// ─── 10. Lookaround ────────────────────────────────────────────────
	describe('Lookaround', () => {
		describe('Positive Lookahead', () => {
			test('(?=...) is zero-width', () => {
				const r = match('a(?=b)', 'ab');
				expect(r.matched).toBe(true);
				expect(r.matchSpan).toEqual({ start: 0, end: 1 });
			});

			test('lookahead does not consume input', () => {
				const r = match('foo(?=bar)bar', 'foobar');
				expect(r.matched).toBe(true);
				expect(r.matchSpan).toEqual({ start: 0, end: 6 });
			});

			test('lookahead fails when content does not follow', () => {
				expect(match('a(?=b)', 'ac').matched).toBe(false);
			});

			test('lookahead with quantifier inside: (?=\\d+)', () => {
				const r = match('(?=\\d+)\\d{3}', '12345');
				expect(r.matched).toBe(true);
				expect(r.matchSpan).toEqual({ start: 0, end: 3 });
			});

			test('lookahead at end of string', () => {
				expect(match('a(?=b)', 'a').matched).toBe(false);
			});

			test('lookahead with word boundary', () => {
				const r = match('\\w+(?= )', 'hello world');
				expect(r.matched).toBe(true);
				expect(r.matchSpan).toEqual({ start: 0, end: 5 });
			});
		});

		describe('Negative Lookahead', () => {
			test('(?!...) passes when content does not follow', () => {
				const r = match('a(?!b)', 'ac');
				expect(r.matched).toBe(true);
			});

			test('negative lookahead fails when content follows', () => {
				expect(match('a(?!b)', 'ab').matched).toBe(false);
			});

			test('foo(?!bar) matches foobaz', () => {
				expect(match('foo(?!bar)', 'foobaz').matched).toBe(true);
			});

			test('foo(?!bar) does not match foobar', () => {
				expect(match('foo(?!bar)', 'foobar').matched).toBe(false);
			});

			test('negative lookahead at end of string passes', () => {
				expect(match('a(?!b)', 'a').matched).toBe(true);
			});

			test('negative lookahead with quantifier', () => {
				const r = match('\\d+(?!\\d)', '123abc');
				expect(r.matched).toBe(true);
				expect(r.matchSpan).toEqual({ start: 0, end: 3 });
			});
		});

		describe('Positive Lookbehind', () => {
			test('(?<=...) matches preceded by', () => {
				const r = match('(?<=@)\\w+', 'user@host');
				expect(r.matched).toBe(true);
				expect(r.matchSpan).toEqual({ start: 5, end: 9 });
			});

			test('(?<=$)\\d+ matches digits after dollar', () => {
				const r = match('(?<=\\$)\\d+', 'price $100');
				expect(r.matched).toBe(true);
				expect(r.matchSpan).toEqual({ start: 7, end: 10 });
			});

			test('lookbehind fails when not preceded by', () => {
				expect(match('(?<=@)x', 'ax').matched).toBe(false);
			});

			test('lookbehind at string start fails for non-empty lookbehind', () => {
				expect(match('(?<=a)b', 'b').matched).toBe(false);
			});
		});

		describe('Negative Lookbehind', () => {
			test('(?<!...) passes when NOT preceded by', () => {
				const r = match('(?<!\\d)px', 'my px');
				expect(r.matched).toBe(true);
			});

			test('(?<!\\d)px fails when preceded by digit', () => {
				expect(match('(?<!\\d)px', '10px').matched).toBe(false);
			});

			test('negative lookbehind at string start passes', () => {
				const r = match('(?<!a)b', 'b');
				expect(r.matched).toBe(true);
			});
		});

		describe('Lookaround — general', () => {
			test('lookaround steps have lookaround-enter and lookaround-exit', () => {
				const r = match('a(?=b)', 'ab');
				expect(r.steps.some(s => s.action === 'lookaround-enter')).toBe(true);
				expect(r.steps.some(s => s.action === 'lookaround-exit')).toBe(true);
			});

			test('multiple lookaheads: password-style (?=.*\\d)(?=.*[a-z])', () => {
				const r = match('(?=.*\\d)(?=.*[a-z]).+', 'abc123');
				expect(r.matched).toBe(true);
			});

			test('multiple lookaheads fail when condition unmet', () => {
				expect(match('(?=.*\\d)(?=.*[a-z]).+', '123456').matched).toBe(false);
			});

			test('lookahead is zero-width — position does not advance', () => {
				const r = match('(?=abc)abc', 'abc');
				expect(r.matched).toBe(true);
				expect(r.matchSpan).toEqual({ start: 0, end: 3 });
			});

			test('lookbehind with multi-char pattern', () => {
				const r = match('(?<=ab)c', 'abc');
				expect(r.matched).toBe(true);
				expect(r.matchSpan).toEqual({ start: 2, end: 3 });
			});

			test('negative lookahead with alternation', () => {
				const r = match('(?!cat|dog)\\w+', 'fish');
				expect(r.matched).toBe(true);
			});
		});
	});

	// ─── 11. Backreferences ────────────────────────────────────────────
	describe('Backreferences', () => {
		test('(a)\\1 matches aa', () => {
			const r = match('(a)\\1', 'aa');
			expect(r.matched).toBe(true);
		});

		test('(a)\\1 fails on ab', () => {
			expect(match('(a)\\1', 'ab').matched).toBe(false);
		});

		test('(\\w+)\\s+\\1 matches repeated word', () => {
			const r = match('(\\w+)\\s+\\1', 'the the');
			expect(r.matched).toBe(true);
		});

		test('(\\w+)\\s+\\1 fails on different words', () => {
			expect(match('(\\w+)\\s+\\1', 'the cat').matched).toBe(false);
		});

		test('named backreference (?<word>\\w+)\\k<word>', () => {
			const r = match('(?<word>\\w+)\\s+\\k<word>', 'hello hello');
			expect(r.matched).toBe(true);
		});

		test('multiple backreferences: (a)(b)\\2\\1 matches abba', () => {
			const r = match('(a)(b)\\2\\1', 'abba');
			expect(r.matched).toBe(true);
		});

		test('multiple backreferences: (a)(b)\\2\\1 fails on abab', () => {
			expect(match('(a)(b)\\2\\1', 'abab').matched).toBe(false);
		});

		test('backreference to uncaptured group fails', () => {
			const ast = parse('\\1', 'js');
			const r = simulate(ast.nodes, 'a', {});
			expect(r.matched).toBe(false);
		});

		test('backreference with multi-char capture', () => {
			const r = match('(abc)\\1', 'abcabc');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 6 });
		});

		test('backreference with quantifier: (a)\\1+', () => {
			const r = match('(a)\\1+', 'aaa');
			expect(r.matched).toBe(true);
		});

		test('backreference step description mentions backreference', () => {
			const r = match('(a)\\1', 'aa');
			expect(r.steps.some(s => s.description.includes('Backreference'))).toBe(true);
		});

		test('backreference in longer input', () => {
			const r = match('(\\w+) and \\1', 'cats and cats');
			expect(r.matched).toBe(true);
		});

		test('backreference fails on partial match', () => {
			expect(match('(abc)\\1', 'abcab').matched).toBe(false);
		});

		test('backreference to empty group matches empty', () => {
			const r = match('()\\1', 'abc');
			expect(r.matched).toBe(true);
		});
	});

	// ─── 12. Flag Combinations ─────────────────────────────────────────
	describe('Flag Combinations', () => {
		test('no flags — defaults', () => {
			const r = match('^Hello$', 'Hello');
			expect(r.matched).toBe(true);
		});

		test('ignoreCase alone', () => {
			expect(match('hello', 'HELLO', { ignoreCase: true }).matched).toBe(true);
		});

		test('multiline alone: ^ matches after newline', () => {
			expect(match('^b', 'a\nb', { multiline: true }).matched).toBe(true);
		});

		test('dotAll alone: . matches newline', () => {
			expect(match('.', '\n', { dotAll: true }).matched).toBe(true);
		});

		test('ignoreCase + multiline', () => {
			const r = match('^HELLO$', 'world\nhello', { ignoreCase: true, multiline: true });
			expect(r.matched).toBe(true);
		});

		test('ignoreCase + dotAll', () => {
			const r = match('A.B', 'a\nb', { ignoreCase: true, dotAll: true });
			expect(r.matched).toBe(true);
		});

		test('multiline + dotAll', () => {
			const r = match('^.+$', 'a\nb', { multiline: true, dotAll: true });
			expect(r.matched).toBe(true);
		});

		test('all flags together', () => {
			const r = match('^.+$', 'HELLO\nWORLD', {
				ignoreCase: true,
				multiline: true,
				dotAll: true
			});
			expect(r.matched).toBe(true);
		});

		test('case-insensitive with special class', () => {
			const r = match('\\w+', 'HELLO', { ignoreCase: true });
			expect(r.matched).toBe(true);
		});

		test('case-insensitive literal in char class context', () => {
			const r = match('(hello)', 'HELLO', { ignoreCase: true });
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('HELLO');
		});

		test('multiline does not affect \\b', () => {
			const r = match('\\bword\\b', 'word', { multiline: true });
			expect(r.matched).toBe(true);
		});

		test('dotAll does not affect anchors', () => {
			const r = match('^hello$', 'hello', { dotAll: true });
			expect(r.matched).toBe(true);
		});

		test('no flags: .+ without anchors stops at newline', () => {
			const r = match('.+', 'hello\nworld');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 5 });
		});

		test('multiline ^ multiple lines', () => {
			const r = match('^\\d+', 'abc\n123', { multiline: true });
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 4, end: 7 });
		});

		test('case-insensitive with anchored pattern', () => {
			const r = match('^ABC$', 'abc', { ignoreCase: true });
			expect(r.matched).toBe(true);
		});
	});

	// ─── 13. Backtracking Behavior ─────────────────────────────────────
	describe('Backtracking Behavior', () => {
		test('a+ab forces backtracking', () => {
			const r = match('a+ab', 'aaab');
			expect(r.matched).toBe(true);
			expect(r.steps.some(s => s.action === 'backtrack')).toBe(true);
		});

		test('.*x at end of string with greedy backtrack', () => {
			const r = match('.*x', 'abcdx');
			expect(r.matched).toBe(true);
			expect(r.steps.some(s => s.action === 'backtrack')).toBe(true);
		});

		test('(a+)+b on failing input — many backtracks', () => {
			const r = match('(a+)+b', 'aaac', {}, 500);
			expect(r.matched).toBe(false);
			const btCount = r.steps.filter(s => s.action === 'backtrack').length;
			expect(btCount).toBeGreaterThan(0);
		});

		test('truncation when step limit hit', () => {
			const r = match('(a+)+b', 'aaaaaaaaaaaaaaaaac', {}, 100);
			expect(r.truncated).toBe(true);
			expect(r.steps.length).toBeLessThanOrEqual(100);
		});

		test('custom step limit respected', () => {
			const r = match('(a+)+b', 'aaaaac', {}, 50);
			expect(r.truncated).toBe(true);
			expect(r.steps.length).toBeLessThanOrEqual(50);
		});

		test('pattern with no backtracking has no backtrack steps', () => {
			const r = match('abc', 'abc');
			expect(r.matched).toBe(true);
			expect(r.steps.filter(s => s.action === 'backtrack').length).toBe(0);
		});

		test('backtrack step count increases with input length', () => {
			const r1 = match('a+b', 'aab');
			const r2 = match('a+b', 'aaaab');
			expect(r2.steps.length).toBeGreaterThan(r1.steps.length);
		});

		test('alternation backtracking between branches', () => {
			const r = match('ab|a', 'a');
			expect(r.matched).toBe(true);
			expect(r.steps.some(s => s.action === 'branch')).toBe(true);
			expect(r.steps.some(s => s.action === 'backtrack')).toBe(true);
		});

		test('non-truncated result has truncated=false', () => {
			const r = match('abc', 'abc');
			expect(r.truncated).toBe(false);
		});

		test('step limit of 1 truncates immediately on complex pattern', () => {
			const r = match('a+b', 'aaab', {}, 1);
			expect(r.truncated).toBe(true);
		});

		test('default step limit is high enough for normal patterns', () => {
			const r = match('\\w+@\\w+\\.\\w+', 'user@example.com');
			expect(r.truncated).toBe(false);
		});

		test('backtrack description is human readable', () => {
			const r = match('a+ab', 'aaab');
			const bt = r.steps.find(s => s.action === 'backtrack');
			expect(bt).toBeDefined();
			expect(bt!.description.length).toBeGreaterThan(0);
		});
	});

	// ─── 14. Debug Steps ───────────────────────────────────────────────
	describe('Debug Steps', () => {
		test('steps have valid astNodeId', () => {
			const r = match('abc', 'abc');
			for (const step of r.steps) {
				expect(step.astNodeId).toBeTruthy();
				expect(typeof step.astNodeId).toBe('string');
			}
		});

		test('steps have non-empty descriptions', () => {
			const r = match('\\d+', '123');
			for (const step of r.steps) {
				expect(step.description.length).toBeGreaterThan(0);
			}
		});

		test('match steps record correct string positions', () => {
			const r = match('ab', 'ab');
			const matchSteps = r.steps.filter(s => s.action === 'match');
			expect(matchSteps.length).toBe(2);
			expect(matchSteps[0].stringPosition).toEqual({ start: 0, end: 1 });
			expect(matchSteps[1].stringPosition).toEqual({ start: 1, end: 2 });
		});

		test('backtrack steps appear for quantifier', () => {
			const r = match('a+ab', 'aaab');
			expect(r.steps.some(s => s.action === 'backtrack')).toBe(true);
		});

		test('branch steps for alternation', () => {
			const r = match('a|b', 'a');
			expect(r.steps.some(s => s.action === 'branch')).toBe(true);
		});

		test('anchor-check steps for anchors', () => {
			const r = match('^a', 'a');
			expect(r.steps.some(s => s.action === 'anchor-check')).toBe(true);
		});

		test('lookaround-enter and exit steps', () => {
			const r = match('(?=a)a', 'a');
			expect(r.steps.some(s => s.action === 'lookaround-enter')).toBe(true);
			expect(r.steps.some(s => s.action === 'lookaround-exit')).toBe(true);
		});

		test('step count reasonable for simple abc match', () => {
			const r = match('abc', 'abc');
			expect(r.steps.length).toBeLessThan(20);
		});

		test('capture state snapshots at each step', () => {
			const r = match('(a)(b)', 'ab');
			for (const step of r.steps) {
				expect(step.captureState).toBeInstanceOf(Map);
			}
		});

		test('capture state evolves during matching', () => {
			const r = match('(a)(b)', 'ab');
			const matchSteps = r.steps.filter(s => s.action === 'match');
			const lastStep = matchSteps[matchSteps.length - 1];
			expect(lastStep.captureState.size).toBeGreaterThan(0);
		});

		test('stepIndex is sequential', () => {
			const r = match('a+b', 'aab');
			for (let i = 0; i < r.steps.length; i++) {
				expect(r.steps[i].stepIndex).toBe(i);
			}
		});

		test('patternPosition has valid start/end', () => {
			const r = match('abc', 'abc');
			for (const step of r.steps) {
				expect(step.patternPosition.start).toBeGreaterThanOrEqual(0);
				expect(step.patternPosition.end).toBeGreaterThanOrEqual(step.patternPosition.start);
			}
		});

		test('fail steps for non-matching input', () => {
			const r = match('xyz', 'abc');
			expect(r.steps.some(s => s.action === 'fail')).toBe(true);
		});

		test('no steps for empty pattern on empty string', () => {
			const ast = parse('', 'js');
			const r = simulate(ast.nodes, '', {});
			expect(r.matched).toBe(true);
			expect(r.steps.length).toBe(0);
		});

		test('steps are present even for non-match', () => {
			const r = match('xyz', 'abc');
			expect(r.steps.length).toBeGreaterThan(0);
		});

		test('string positions never exceed input length', () => {
			const r = match('.+', 'abc');
			for (const step of r.steps) {
				expect(step.stringPosition.end).toBeLessThanOrEqual(3);
			}
		});

		test('match steps have end > start for consuming nodes', () => {
			const r = match('abc', 'abc');
			const matchSteps = r.steps.filter(s => s.action === 'match');
			for (const step of matchSteps) {
				expect(step.stringPosition.end).toBeGreaterThan(step.stringPosition.start);
			}
		});
	});

	// ─── 15. Real-World Pattern Matching ───────────────────────────────
	describe('Real-World Patterns', () => {
		test('email: simple pattern matches', () => {
			const r = match('\\w+@\\w+\\.\\w+', 'user@example.com');
			expect(r.matched).toBe(true);
		});

		test('email: no match on invalid', () => {
			expect(match('\\w+@\\w+\\.\\w+', 'not-an-email').matched).toBe(false);
		});

		test('IPv4: valid address', () => {
			const r = match('\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}', '192.168.1.1');
			expect(r.matched).toBe(true);
		});

		test('IPv4: partial digits still match', () => {
			const r = match('\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}', '10.0.0.1');
			expect(r.matched).toBe(true);
		});

		test('ISO date: valid format', () => {
			const r = match('\\d{4}-\\d{2}-\\d{2}', '2024-01-15');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 10 });
		});

		test('ISO date: no match on wrong format', () => {
			expect(match('^\\d{4}-\\d{2}-\\d{2}$', '01-15-2024').matched).toBe(false);
		});

		test('US phone: matches (555) 123-4567', () => {
			const r = match('\\(\\d{3}\\)\\s\\d{3}-\\d{4}', '(555) 123-4567');
			expect(r.matched).toBe(true);
		});

		test('HTML tag: matches <div>', () => {
			const r = match('<[a-z]+>', '<div>');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 5 });
		});

		test('HTML tag: no match on unclosed', () => {
			expect(match('^<[a-z]+>$', '<div').matched).toBe(false);
		});

		test('URL: matches simple http URL', () => {
			const r = match('https?://\\w+\\.\\w+', 'visit https://example.com');
			expect(r.matched).toBe(true);
		});

		test('hex color: matches #fff', () => {
			const r = match('#[0-9a-f]{3}', '#fff');
			expect(r.matched).toBe(true);
		});

		test('hex color: matches #ffffff', () => {
			const r = match('#[0-9a-f]{6}', '#ffffff');
			expect(r.matched).toBe(true);
		});

		test('repeated word detection', () => {
			const r = match('(\\w+)\\s+\\1', 'the the quick');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('the');
		});

		test('simple password: has digit and letter', () => {
			const r = match('(?=.*\\d)(?=.*[a-z]).{6,}', 'pass1word');
			expect(r.matched).toBe(true);
		});

		test('simple password: fails without digit', () => {
			expect(match('(?=.*\\d)(?=.*[a-z]).{6,}', 'password').matched).toBe(false);
		});

		test('CSV field: quoted field', () => {
			const r = match('"[^"]*"', '"hello, world"');
			expect(r.matched).toBe(true);
		});

		test('time: HH:MM format', () => {
			const r = match('\\d{2}:\\d{2}', 'at 14:30 today');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 3, end: 8 });
		});

		test('file extension: .ts', () => {
			const r = match('\\.ts$', 'main.ts');
			expect(r.matched).toBe(true);
		});

		test('username: alphanumeric with underscore', () => {
			const r = match('^[a-zA-Z_]\\w*$', 'user_123');
			expect(r.matched).toBe(true);
		});

		test('username: fails starting with digit', () => {
			expect(match('^[a-zA-Z_]\\w*$', '123user').matched).toBe(false);
		});

		test('whitespace trimming', () => {
			const r = match('^\\s+', '  hello');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 2 });
		});

		test('key=value pair', () => {
			const r = match('(\\w+)=(\\w+)', 'name=John');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('name');
			expect(r.groups.get(2)?.value).toBe('John');
		});

		test('sentence boundary', () => {
			const r = match('[.!?]\\s', 'Hello! World');
			expect(r.matched).toBe(true);
		});

		test('number with optional decimal', () => {
			const r1 = match('\\d+\\.?\\d*', '42');
			expect(r1.matched).toBe(true);
			const r2 = match('\\d+\\.?\\d*', '3.14');
			expect(r2.matched).toBe(true);
		});

		test('variable name extraction', () => {
			const r = match('\\$\\{(\\w+)\\}', 'value is ${name} here');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('name');
		});
	});

	// ─── 16. Edge Cases ────────────────────────────────────────────────
	describe('Edge Cases', () => {
		test('empty pattern on empty string', () => {
			const ast = parse('', 'js');
			const r = simulate(ast.nodes, '', {});
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('empty pattern on non-empty string', () => {
			const ast = parse('', 'js');
			const r = simulate(ast.nodes, 'abc', {});
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('long input string (1000+ chars)', () => {
			const longStr = 'a'.repeat(999) + 'b';
			const r = match('b', longStr);
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 999, end: 1000 });
		});

		test('pattern with only anchors ^$', () => {
			const r = match('^$', '');
			expect(r.matched).toBe(true);
		});

		test('nested groups (((a)))', () => {
			const r = match('(((a)))', 'a');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('a');
			expect(r.groups.get(2)?.value).toBe('a');
			expect(r.groups.get(3)?.value).toBe('a');
		});

		test('single character repeated pattern', () => {
			const r = match('^a+$', 'aaaaaaaaaa');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 10 });
		});

		test('alternation with many branches', () => {
			const r = match('a|b|c|d|e|f|g', 'g');
			expect(r.matched).toBe(true);
		});

		test('groups result is empty Map on no match', () => {
			const r = match('(abc)', 'xyz');
			expect(r.groups.size).toBe(0);
		});

		test('matchSpan is null on no match', () => {
			const r = match('xyz', 'abc');
			expect(r.matchSpan).toBeNull();
		});

		test('dot on single-char string', () => {
			const r = match('^.$', 'x');
			expect(r.matched).toBe(true);
		});

		test('quantifier on literal not in string', () => {
			const r = match('^z+$', 'abc');
			expect(r.matched).toBe(false);
		});

		test('very nested pattern still works', () => {
			const r = match('((((a))))', 'a');
			expect(r.matched).toBe(true);
			expect(r.groups.get(4)?.value).toBe('a');
		});

		test('consecutive quantifiers on different chars', () => {
			const r = match('a+b+c+', 'aabbbcc');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 7 });
		});

		test('zero-width match at every position', () => {
			const r = match('', 'abc');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('char class with only a range [a-a]', () => {
			expect(match('[a-a]', 'a').matched).toBe(true);
			expect(match('[a-a]', 'b').matched).toBe(false);
		});

		test('match at position 0 of long string', () => {
			const r = match('abc', 'abc' + 'x'.repeat(1000));
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('match at end of long string', () => {
			const r = match('xyz', 'a'.repeat(500) + 'xyz');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 500, end: 503 });
		});

		test('groups map is empty on no match', () => {
			const r = match('(x)', 'abc');
			expect(r.groups).toBeInstanceOf(Map);
			expect(r.groups.size).toBe(0);
		});

		test('steps array is always present', () => {
			const r = match('x', 'y');
			expect(Array.isArray(r.steps)).toBe(true);
		});

		test('truncated is always boolean', () => {
			const r = match('a', 'a');
			expect(typeof r.truncated).toBe('boolean');
		});
	});

	// ═══ 17. Exhaustive \d Individual Digit Tests ═══════════════════════
	describe('Exhaustive \\d Individual Digits', () => {
		test('\\d matches 0', () => { expect(match('\\d', '0').matched).toBe(true); });
		test('\\d matches 1', () => { expect(match('\\d', '1').matched).toBe(true); });
		test('\\d matches 2', () => { expect(match('\\d', '2').matched).toBe(true); });
		test('\\d matches 3', () => { expect(match('\\d', '3').matched).toBe(true); });
		test('\\d matches 4', () => { expect(match('\\d', '4').matched).toBe(true); });
		test('\\d matches 5', () => { expect(match('\\d', '5').matched).toBe(true); });
		test('\\d matches 6', () => { expect(match('\\d', '6').matched).toBe(true); });
		test('\\d matches 7', () => { expect(match('\\d', '7').matched).toBe(true); });
		test('\\d matches 8', () => { expect(match('\\d', '8').matched).toBe(true); });
		test('\\d matches 9', () => { expect(match('\\d', '9').matched).toBe(true); });
		test('\\d rejects a', () => { expect(match('\\d', 'a').matched).toBe(false); });
		test('\\d rejects z', () => { expect(match('\\d', 'z').matched).toBe(false); });
		test('\\d rejects A', () => { expect(match('\\d', 'A').matched).toBe(false); });
		test('\\d rejects Z', () => { expect(match('\\d', 'Z').matched).toBe(false); });
		test('\\d rejects space', () => { expect(match('\\d', ' ').matched).toBe(false); });
		test('\\d rejects tab', () => { expect(match('\\d', '\t').matched).toBe(false); });
		test('\\d rejects newline', () => { expect(match('\\d', '\n').matched).toBe(false); });
		test('\\d rejects @', () => { expect(match('\\d', '@').matched).toBe(false); });
		test('\\d rejects #', () => { expect(match('\\d', '#').matched).toBe(false); });
		test('\\d rejects _', () => { expect(match('\\d', '_').matched).toBe(false); });
		test('\\d rejects -', () => { expect(match('\\d', '-').matched).toBe(false); });
		test('\\d rejects .', () => { expect(match('\\d', '.').matched).toBe(false); });
		test('\\d rejects !', () => { expect(match('\\d', '!').matched).toBe(false); });
	});

	// ═══ 18. Exhaustive \D Individual Non-Digit Tests ═══════════════════
	describe('Exhaustive \\D Individual Non-Digits', () => {
		test('\\D rejects 0', () => { expect(match('\\D', '0').matched).toBe(false); });
		test('\\D rejects 1', () => { expect(match('\\D', '1').matched).toBe(false); });
		test('\\D rejects 5', () => { expect(match('\\D', '5').matched).toBe(false); });
		test('\\D rejects 9', () => { expect(match('\\D', '9').matched).toBe(false); });
		test('\\D matches a', () => { expect(match('\\D', 'a').matched).toBe(true); });
		test('\\D matches Z', () => { expect(match('\\D', 'Z').matched).toBe(true); });
		test('\\D matches space', () => { expect(match('\\D', ' ').matched).toBe(true); });
		test('\\D matches tab', () => { expect(match('\\D', '\t').matched).toBe(true); });
		test('\\D matches newline', () => { expect(match('\\D', '\n').matched).toBe(true); });
		test('\\D matches @', () => { expect(match('\\D', '@').matched).toBe(true); });
		test('\\D matches _', () => { expect(match('\\D', '_').matched).toBe(true); });
		test('\\D matches -', () => { expect(match('\\D', '-').matched).toBe(true); });
		test('\\D matches !', () => { expect(match('\\D', '!').matched).toBe(true); });
	});

	// ═══ 19. Exhaustive \w Individual Word Chars ═══════════════════════
	describe('Exhaustive \\w Individual Word Chars', () => {
		test('\\w matches a', () => { expect(match('\\w', 'a').matched).toBe(true); });
		test('\\w matches b', () => { expect(match('\\w', 'b').matched).toBe(true); });
		test('\\w matches m', () => { expect(match('\\w', 'm').matched).toBe(true); });
		test('\\w matches z', () => { expect(match('\\w', 'z').matched).toBe(true); });
		test('\\w matches A', () => { expect(match('\\w', 'A').matched).toBe(true); });
		test('\\w matches B', () => { expect(match('\\w', 'B').matched).toBe(true); });
		test('\\w matches M', () => { expect(match('\\w', 'M').matched).toBe(true); });
		test('\\w matches Z', () => { expect(match('\\w', 'Z').matched).toBe(true); });
		test('\\w matches 0', () => { expect(match('\\w', '0').matched).toBe(true); });
		test('\\w matches 5', () => { expect(match('\\w', '5').matched).toBe(true); });
		test('\\w matches 9', () => { expect(match('\\w', '9').matched).toBe(true); });
		test('\\w matches _', () => { expect(match('\\w', '_').matched).toBe(true); });
		test('\\w rejects space', () => { expect(match('\\w', ' ').matched).toBe(false); });
		test('\\w rejects tab', () => { expect(match('\\w', '\t').matched).toBe(false); });
		test('\\w rejects newline', () => { expect(match('\\w', '\n').matched).toBe(false); });
		test('\\w rejects @', () => { expect(match('\\w', '@').matched).toBe(false); });
		test('\\w rejects #', () => { expect(match('\\w', '#').matched).toBe(false); });
		test('\\w rejects -', () => { expect(match('\\w', '-').matched).toBe(false); });
		test('\\w rejects .', () => { expect(match('\\w', '.').matched).toBe(false); });
		test('\\w rejects /', () => { expect(match('\\w', '/').matched).toBe(false); });
		test('\\w rejects !', () => { expect(match('\\w', '!').matched).toBe(false); });
		test('\\w rejects $', () => { expect(match('\\w', '$').matched).toBe(false); });
	});

	// ═══ 20. Exhaustive \W Individual Non-Word Chars ═══════════════════
	describe('Exhaustive \\W Individual Non-Word Chars', () => {
		test('\\W rejects a', () => { expect(match('\\W', 'a').matched).toBe(false); });
		test('\\W rejects z', () => { expect(match('\\W', 'z').matched).toBe(false); });
		test('\\W rejects A', () => { expect(match('\\W', 'A').matched).toBe(false); });
		test('\\W rejects Z', () => { expect(match('\\W', 'Z').matched).toBe(false); });
		test('\\W rejects 0', () => { expect(match('\\W', '0').matched).toBe(false); });
		test('\\W rejects 9', () => { expect(match('\\W', '9').matched).toBe(false); });
		test('\\W rejects _', () => { expect(match('\\W', '_').matched).toBe(false); });
		test('\\W matches space', () => { expect(match('\\W', ' ').matched).toBe(true); });
		test('\\W matches tab', () => { expect(match('\\W', '\t').matched).toBe(true); });
		test('\\W matches newline', () => { expect(match('\\W', '\n').matched).toBe(true); });
		test('\\W matches @', () => { expect(match('\\W', '@').matched).toBe(true); });
		test('\\W matches #', () => { expect(match('\\W', '#').matched).toBe(true); });
		test('\\W matches -', () => { expect(match('\\W', '-').matched).toBe(true); });
		test('\\W matches .', () => { expect(match('\\W', '.').matched).toBe(true); });
		test('\\W matches !', () => { expect(match('\\W', '!').matched).toBe(true); });
		test('\\W matches $', () => { expect(match('\\W', '$').matched).toBe(true); });
		test('\\W matches /', () => { expect(match('\\W', '/').matched).toBe(true); });
	});

	// ═══ 21. Exhaustive \s Individual Whitespace Chars ═══════════════════
	describe('Exhaustive \\s Individual Whitespace Chars', () => {
		test('\\s matches space (0x20)', () => { expect(match('\\s', ' ').matched).toBe(true); });
		test('\\s matches tab (0x09)', () => { expect(match('\\s', '\t').matched).toBe(true); });
		test('\\s matches newline (0x0A)', () => { expect(match('\\s', '\n').matched).toBe(true); });
		test('\\s matches carriage return (0x0D)', () => { expect(match('\\s', '\r').matched).toBe(true); });
		test('\\s matches form feed (0x0C)', () => { expect(match('\\s', '\f').matched).toBe(true); });
		test('\\s matches vertical tab (0x0B)', () => { expect(match('\\s', '\v').matched).toBe(true); });
		test('\\s rejects a', () => { expect(match('\\s', 'a').matched).toBe(false); });
		test('\\s rejects 0', () => { expect(match('\\s', '0').matched).toBe(false); });
		test('\\s rejects _', () => { expect(match('\\s', '_').matched).toBe(false); });
		test('\\s rejects @', () => { expect(match('\\s', '@').matched).toBe(false); });
		test('\\s rejects #', () => { expect(match('\\s', '#').matched).toBe(false); });
		test('\\s rejects -', () => { expect(match('\\s', '-').matched).toBe(false); });
	});

	// ═══ 22. Exhaustive \S Individual Non-Whitespace Chars ═══════════════
	describe('Exhaustive \\S Individual Non-Whitespace Chars', () => {
		test('\\S rejects space', () => { expect(match('\\S', ' ').matched).toBe(false); });
		test('\\S rejects tab', () => { expect(match('\\S', '\t').matched).toBe(false); });
		test('\\S rejects newline', () => { expect(match('\\S', '\n').matched).toBe(false); });
		test('\\S rejects carriage return', () => { expect(match('\\S', '\r').matched).toBe(false); });
		test('\\S rejects form feed', () => { expect(match('\\S', '\f').matched).toBe(false); });
		test('\\S rejects vertical tab', () => { expect(match('\\S', '\v').matched).toBe(false); });
		test('\\S matches a', () => { expect(match('\\S', 'a').matched).toBe(true); });
		test('\\S matches Z', () => { expect(match('\\S', 'Z').matched).toBe(true); });
		test('\\S matches 0', () => { expect(match('\\S', '0').matched).toBe(true); });
		test('\\S matches _', () => { expect(match('\\S', '_').matched).toBe(true); });
		test('\\S matches @', () => { expect(match('\\S', '@').matched).toBe(true); });
		test('\\S matches !', () => { expect(match('\\S', '!').matched).toBe(true); });
	});

	// ═══ 23. Quantifier Combinatorics ═══════════════════════════════════
	describe('Quantifier Combinatorics', () => {
		describe('star quantifier exhaustive', () => {
			test('x* on empty string matches empty', () => {
				const r = match('^x*$', '');
				expect(r.matched).toBe(true);
			});

			test('x* on x matches x', () => {
				const r = match('^x*$', 'x');
				expect(r.matched).toBe(true);
			});

			test('x* on xxx matches xxx', () => {
				const r = match('^x*$', 'xxx');
				expect(r.matched).toBe(true);
			});

			test('x* on y matches empty at start', () => {
				const r = match('x*', 'y');
				expect(r.matched).toBe(true);
				expect(r.matchSpan).toEqual({ start: 0, end: 0 });
			});

			test('[abc]* on empty', () => {
				const r = match('^[abc]*$', '');
				expect(r.matched).toBe(true);
			});

			test('[abc]* on abcabc', () => {
				const r = match('^[abc]*$', 'abcabc');
				expect(r.matched).toBe(true);
			});

			test('\\d* on 12345', () => {
				const r = match('^\\d*$', '12345');
				expect(r.matched).toBe(true);
			});

			test('.* on any string', () => {
				const r = match('^.*$', 'anything here 123');
				expect(r.matched).toBe(true);
			});
		});

		describe('plus quantifier exhaustive', () => {
			test('x+ on empty fails', () => {
				expect(match('^x+$', '').matched).toBe(false);
			});

			test('x+ on x matches', () => {
				expect(match('^x+$', 'x').matched).toBe(true);
			});

			test('x+ on xxx matches', () => {
				expect(match('^x+$', 'xxx').matched).toBe(true);
			});

			test('x+ on y fails', () => {
				expect(match('^x+$', 'y').matched).toBe(false);
			});

			test('[0-9]+ on 0', () => {
				expect(match('^[0-9]+$', '0').matched).toBe(true);
			});

			test('[0-9]+ on 999', () => {
				expect(match('^[0-9]+$', '999').matched).toBe(true);
			});

			test('\\w+ on single underscore', () => {
				expect(match('^\\w+$', '_').matched).toBe(true);
			});

			test('\\s+ on mixed whitespace', () => {
				expect(match('^\\s+$', ' \t\n\r').matched).toBe(true);
			});
		});

		describe('question mark quantifier exhaustive', () => {
			test('x? on empty matches', () => {
				expect(match('^x?$', '').matched).toBe(true);
			});

			test('x? on x matches', () => {
				expect(match('^x?$', 'x').matched).toBe(true);
			});

			test('x? on xx fails exact', () => {
				expect(match('^x?$', 'xx').matched).toBe(false);
			});

			test('\\d? on digit', () => {
				expect(match('^\\d?$', '7').matched).toBe(true);
			});

			test('\\d? on empty', () => {
				expect(match('^\\d?$', '').matched).toBe(true);
			});

			test('\\d? on letter fails exact', () => {
				expect(match('^\\d?$', 'a').matched).toBe(false);
			});
		});

		describe('exact quantifier {n}', () => {
			test('a{1} matches one a', () => {
				expect(match('^a{1}$', 'a').matched).toBe(true);
			});

			test('a{2} matches two a', () => {
				expect(match('^a{2}$', 'aa').matched).toBe(true);
			});

			test('a{5} matches five a', () => {
				expect(match('^a{5}$', 'aaaaa').matched).toBe(true);
			});

			test('a{5} fails on four a', () => {
				expect(match('^a{5}$', 'aaaa').matched).toBe(false);
			});

			test('a{5} fails on six a', () => {
				expect(match('^a{5}$', 'aaaaaa').matched).toBe(false);
			});

			test('\\d{4} matches exactly 4 digits', () => {
				expect(match('^\\d{4}$', '1234').matched).toBe(true);
				expect(match('^\\d{4}$', '123').matched).toBe(false);
				expect(match('^\\d{4}$', '12345').matched).toBe(false);
			});

			test('[a-z]{3} matches exactly 3 lowercase', () => {
				expect(match('^[a-z]{3}$', 'abc').matched).toBe(true);
				expect(match('^[a-z]{3}$', 'ab').matched).toBe(false);
			});
		});

		describe('range quantifier {n,m}', () => {
			test('a{0,0} matches empty', () => {
				expect(match('^a{0,0}$', '').matched).toBe(true);
			});

			test('a{0,0} fails on a', () => {
				expect(match('^a{0,0}$', 'a').matched).toBe(false);
			});

			test('a{0,1} same as a?', () => {
				expect(match('^a{0,1}$', '').matched).toBe(true);
				expect(match('^a{0,1}$', 'a').matched).toBe(true);
				expect(match('^a{0,1}$', 'aa').matched).toBe(false);
			});

			test('a{1,3} boundary tests', () => {
				expect(match('^a{1,3}$', '').matched).toBe(false);
				expect(match('^a{1,3}$', 'a').matched).toBe(true);
				expect(match('^a{1,3}$', 'aa').matched).toBe(true);
				expect(match('^a{1,3}$', 'aaa').matched).toBe(true);
				expect(match('^a{1,3}$', 'aaaa').matched).toBe(false);
			});

			test('a{2,2} same as a{2}', () => {
				expect(match('^a{2,2}$', 'a').matched).toBe(false);
				expect(match('^a{2,2}$', 'aa').matched).toBe(true);
				expect(match('^a{2,2}$', 'aaa').matched).toBe(false);
			});

			test('a{0,5} matches 0 through 5', () => {
				for (let i = 0; i <= 5; i++) {
					expect(match('^a{0,5}$', 'a'.repeat(i)).matched).toBe(true);
				}
				expect(match('^a{0,5}$', 'a'.repeat(6)).matched).toBe(false);
			});
		});

		describe('open-ended quantifier {n,}', () => {
			test('a{0,} same as a*', () => {
				expect(match('^a{0,}$', '').matched).toBe(true);
				expect(match('^a{0,}$', 'aaa').matched).toBe(true);
			});

			test('a{1,} same as a+', () => {
				expect(match('^a{1,}$', '').matched).toBe(false);
				expect(match('^a{1,}$', 'a').matched).toBe(true);
				expect(match('^a{1,}$', 'aaaaaaa').matched).toBe(true);
			});

			test('a{5,} requires at least 5', () => {
				expect(match('^a{5,}$', 'aaaa').matched).toBe(false);
				expect(match('^a{5,}$', 'aaaaa').matched).toBe(true);
				expect(match('^a{5,}$', 'aaaaaaaaaa').matched).toBe(true);
			});
		});

		describe('lazy quantifier variants', () => {
			test('a*? takes 0 when possible', () => {
				const r = match('a*?', 'aaa');
				expect(r.matchSpan).toEqual({ start: 0, end: 0 });
			});

			test('a+? takes 1 when possible', () => {
				const r = match('a+?', 'aaa');
				expect(r.matchSpan).toEqual({ start: 0, end: 1 });
			});

			test('a{2,5}? takes 2 when possible', () => {
				const r = match('a{2,5}?', 'aaaaa');
				expect(r.matchSpan).toEqual({ start: 0, end: 2 });
			});

			test('a{3,}? takes 3 when possible', () => {
				const r = match('a{3,}?', 'aaaaaa');
				expect(r.matchSpan).toEqual({ start: 0, end: 3 });
			});

			test('a?? takes 0 when possible', () => {
				const r = match('a??', 'a');
				expect(r.matchSpan).toEqual({ start: 0, end: 0 });
			});

			test('\\d+? takes 1 digit', () => {
				const r = match('\\d+?', '999');
				expect(r.matchSpan).toEqual({ start: 0, end: 1 });
			});

			test('\\w{2,}? takes 2 word chars', () => {
				const r = match('\\w{2,}?', 'abcdef');
				expect(r.matchSpan).toEqual({ start: 0, end: 2 });
			});

			test('[a-z]+? takes 1 letter', () => {
				const r = match('[a-z]+?', 'hello');
				expect(r.matchSpan).toEqual({ start: 0, end: 1 });
			});

			test('.+? takes 1 char', () => {
				const r = match('.+?', 'abc');
				expect(r.matchSpan).toEqual({ start: 0, end: 1 });
			});

			test('.*? takes 0 chars', () => {
				const r = match('.*?', 'abc');
				expect(r.matchSpan).toEqual({ start: 0, end: 0 });
			});
		});

		describe('greedy vs lazy comparison', () => {
			test('a+ vs a+? on aaaa', () => {
				const greedy = match('a+', 'aaaa');
				const lazy = match('a+?', 'aaaa');
				expect(greedy.matchSpan).toEqual({ start: 0, end: 4 });
				expect(lazy.matchSpan).toEqual({ start: 0, end: 1 });
			});

			test('a* vs a*? on aaa', () => {
				const greedy = match('a*', 'aaa');
				const lazy = match('a*?', 'aaa');
				expect(greedy.matchSpan).toEqual({ start: 0, end: 3 });
				expect(lazy.matchSpan).toEqual({ start: 0, end: 0 });
			});

			test('a{2,4} vs a{2,4}? on aaaa', () => {
				const greedy = match('a{2,4}', 'aaaa');
				const lazy = match('a{2,4}?', 'aaaa');
				expect(greedy.matchSpan).toEqual({ start: 0, end: 4 });
				expect(lazy.matchSpan).toEqual({ start: 0, end: 2 });
			});

			test('.+ vs .+? between delimiters', () => {
				const greedy = match('\\[.+\\]', '[a][b]');
				const lazy = match('\\[.+?\\]', '[a][b]');
				expect(greedy.matchSpan).toEqual({ start: 0, end: 6 });
				expect(lazy.matchSpan).toEqual({ start: 0, end: 3 });
			});

			test('<.+> vs <.+?> on nested tags', () => {
				const greedy = match('<.+>', '<b>bold</b>');
				const lazy = match('<.+?>', '<b>bold</b>');
				expect(greedy.matchSpan).toEqual({ start: 0, end: 11 });
				expect(lazy.matchSpan).toEqual({ start: 0, end: 3 });
			});
		});
	});

	// ═══ 24. Advanced Character Class Tests ═══════════════════════════════
	describe('Advanced Character Classes', () => {
		test('[a-zA-Z0-9_] matches all word chars', () => {
			for (const ch of 'azAZ09_') {
				expect(match('[a-zA-Z0-9_]', ch).matched).toBe(true);
			}
		});

		test('[a-zA-Z0-9_] rejects non-word chars', () => {
			for (const ch of ' @#-!') {
				expect(match('[a-zA-Z0-9_]', ch).matched).toBe(false);
			}
		});

		test('negated class [^\\s] same as \\S', () => {
			expect(match('[^\\s]', 'a').matched).toBe(true);
			expect(match('[^\\s]', ' ').matched).toBe(false);
			expect(match('[^\\s]', '\t').matched).toBe(false);
		});

		test('[\\d\\s] matches digit or whitespace', () => {
			expect(match('[\\d\\s]', '5').matched).toBe(true);
			expect(match('[\\d\\s]', ' ').matched).toBe(true);
			expect(match('[\\d\\s]', 'a').matched).toBe(false);
		});

		test('[a-fA-F0-9] hex chars', () => {
			for (const ch of '0123456789abcdefABCDEF') {
				expect(match('[a-fA-F0-9]', ch).matched).toBe(true);
			}
			expect(match('[a-fA-F0-9]', 'g').matched).toBe(false);
			expect(match('[a-fA-F0-9]', 'G').matched).toBe(false);
		});

		test('[^a-fA-F0-9] non-hex chars', () => {
			expect(match('[^a-fA-F0-9]', 'g').matched).toBe(true);
			expect(match('[^a-fA-F0-9]', 'a').matched).toBe(false);
		});

		test('multiple ranges [a-cA-C0-2]', () => {
			expect(match('[a-cA-C0-2]', 'a').matched).toBe(true);
			expect(match('[a-cA-C0-2]', 'B').matched).toBe(true);
			expect(match('[a-cA-C0-2]', '1').matched).toBe(true);
			expect(match('[a-cA-C0-2]', 'd').matched).toBe(false);
			expect(match('[a-cA-C0-2]', '3').matched).toBe(false);
		});

		test('[.] literal dot inside class', () => {
			expect(match('[.]', '.').matched).toBe(true);
			expect(match('[.]', 'a').matched).toBe(false);
		});

		test('[*+] literal quantifier chars inside class', () => {
			expect(match('[*+]', '*').matched).toBe(true);
			expect(match('[*+]', '+').matched).toBe(true);
			expect(match('[*+]', 'a').matched).toBe(false);
		});

		test('[()] parens inside class', () => {
			expect(match('[()]', '(').matched).toBe(true);
			expect(match('[()]', ')').matched).toBe(true);
			expect(match('[()]', 'a').matched).toBe(false);
		});

		test('char class with quantifier [aeiou]{2}', () => {
			expect(match('^[aeiou]{2}$', 'ae').matched).toBe(true);
			expect(match('^[aeiou]{2}$', 'ax').matched).toBe(false);
			expect(match('^[aeiou]{2}$', 'a').matched).toBe(false);
		});

		test('negated class with quantifier [^0-9]+', () => {
			const r = match('[^0-9]+', 'abc123');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});
	});

	// ═══ 25. Advanced Anchor Tests ═══════════════════════════════════════
	describe('Advanced Anchors', () => {
		test('\\b around punctuation-separated words', () => {
			const r = match('\\bworld\\b', 'hello.world.foo');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 6, end: 11 });
		});

		test('\\b with underscore counts as word', () => {
			expect(match('\\b_\\b', ' _ ').matched).toBe(true);
		});

		test('\\b at transition from digit to letter', () => {
			expect(match('\\b', '1a').matched).toBe(true);
		});

		test('no \\b between two digits', () => {
			expect(match('1\\b2', '12').matched).toBe(false);
		});

		test('no \\b between two letters', () => {
			expect(match('a\\bb', 'ab').matched).toBe(false);
		});

		test('\\B inside word', () => {
			const r = match('\\Bll\\B', 'hello');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 2, end: 4 });
		});

		test('multiline ^$ on three-line input', () => {
			const r = match('^second$', 'first\nsecond\nthird', { multiline: true });
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 6, end: 12 });
		});

		test('multiline ^ matches at pos 0 and after each newline', () => {
			const r1 = match('^a', 'a\nb\nc', { multiline: true });
			expect(r1.matched).toBe(true);
			expect(r1.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('multiline $ matches end of last line without trailing newline', () => {
			const r = match('c$', 'a\nb\nc', { multiline: true });
			expect(r.matched).toBe(true);
		});

		test('^\\d+$ matches each line of digits in multiline', () => {
			const r = match('^\\d+$', 'abc\n123\ndef', { multiline: true });
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 4, end: 7 });
		});

		test('anchors are zero-width — position unchanged', () => {
			const r = match('^', 'abc');
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('\\b is zero-width', () => {
			const r = match('\\b', 'abc');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});
	});

	// ═══ 26. Advanced Group & Capture Tests ══════════════════════════════
	describe('Advanced Groups', () => {
		test('6 capturing groups', () => {
			const r = match('(a)(b)(c)(d)(e)(f)', 'abcdef');
			expect(r.groups.size).toBe(6);
			expect(r.groups.get(6)?.value).toBe('f');
		});

		test('group captures span correctly', () => {
			const r = match('xx(abc)yy', 'xxabcyy');
			expect(r.groups.get(1)).toEqual({ start: 2, end: 5, value: 'abc' });
		});

		test('multiple named groups', () => {
			const r = match('(?<first>\\w+)\\s(?<last>\\w+)', 'John Doe');
			expect(r.groups.get('first')?.value).toBe('John');
			expect(r.groups.get('last')?.value).toBe('Doe');
		});

		test('non-capturing group with quantifier (?:ab)+', () => {
			const r = match('^(?:ab)+$', 'ababab');
			expect(r.matched).toBe(true);
			expect(r.groups.size).toBe(0);
		});

		test('non-capturing group inside capturing group', () => {
			const r = match('((?:a|b)+)', 'aabb');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('aabb');
			expect(r.groups.has(2)).toBe(false);
		});

		test('capturing group with alternation — captures winning branch', () => {
			const r = match('(red|green|blue)', 'I like green');
			expect(r.groups.get(1)?.value).toBe('green');
		});

		test('group quantifier overwrites capture each iteration', () => {
			const r = match('(\\d)+', '1234');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('4');
		});

		test('nested alternation in groups', () => {
			const r = match('((a|b)|(c|d))', 'd');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('d');
		});

		test('group with dot and quantifier (.+) matches', () => {
			const r = match('(.+)', 'abc');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('abc');
		});

		test('multiple named + numbered groups mixed', () => {
			const r = match('(\\d+)-(?<month>\\d+)-(?<day>\\d+)', '2024-01-15');
			expect(r.groups.get(1)?.value).toBe('2024');
			expect(r.groups.get('month')?.value).toBe('01');
			expect(r.groups.get('day')?.value).toBe('15');
		});
	});

	// ═══ 27. Advanced Lookaround Tests ══════════════════════════════════
	describe('Advanced Lookaround', () => {
		test('positive lookahead with char class (?=[aeiou])', () => {
			const r = match('.(?=[aeiou])', 'hi');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('negative lookahead with char class (?![0-9])', () => {
			const r = match('\\w(?![0-9])', 'a1b');
			expect(r.matched).toBe(true);
		});

		test('lookahead chaining: (?=.*a)(?=.*b)', () => {
			expect(match('(?=.*a)(?=.*b).+', 'ab').matched).toBe(true);
			expect(match('(?=.*a)(?=.*b).+', 'ba').matched).toBe(true);
			expect(match('(?=.*a)(?=.*b).+', 'aa').matched).toBe(false);
		});

		test('triple lookahead (?=.*\\d)(?=.*[a-z])(?=.*[A-Z])', () => {
			expect(match('(?=.*\\d)(?=.*[a-z])(?=.*[A-Z]).+', 'aB1').matched).toBe(true);
			expect(match('(?=.*\\d)(?=.*[a-z])(?=.*[A-Z]).+', 'ab1').matched).toBe(false);
			expect(match('(?=.*\\d)(?=.*[a-z])(?=.*[A-Z]).+', 'AB1').matched).toBe(false);
		});

		test('lookbehind with special class (?<=\\d)', () => {
			const r = match('(?<=\\d)\\w', '1a');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 1, end: 2 });
		});

		test('negative lookbehind (?<!\\w)', () => {
			const r = match('(?<!\\w)\\d+', ' 42');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 1, end: 3 });
		});

		test('lookbehind with literal (?<=foo)bar', () => {
			const r = match('(?<=foo)bar', 'foobar');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 3, end: 6 });
		});

		test('lookbehind fails when prefix wrong', () => {
			expect(match('(?<=foo)bar', 'bazbar').matched).toBe(false);
		});

		test('negative lookahead at end of input', () => {
			const r = match('x(?!y)', 'x');
			expect(r.matched).toBe(true);
		});

		test('positive lookahead at end of input fails', () => {
			expect(match('x(?=y)', 'x').matched).toBe(false);
		});

		test('lookbehind with quantifier (?<=a+)', () => {
			const r = match('(?<=a+)b', 'aab');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 2, end: 3 });
		});

		test('combined lookahead and lookbehind', () => {
			const r = match('(?<=\\()\\d+(?=\\))', '(42)');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 1, end: 3 });
		});

		test('negative lookbehind and negative lookahead', () => {
			const r = match('(?<!\\d)\\w+(?!\\d)', 'abc');
			expect(r.matched).toBe(true);
		});

		test('lookaround enter/exit pairs balanced', () => {
			const r = match('(?=a)a', 'a');
			const enters = r.steps.filter(s => s.action === 'lookaround-enter').length;
			const exits = r.steps.filter(s => s.action === 'lookaround-exit').length;
			expect(enters).toBe(exits);
			expect(enters).toBeGreaterThan(0);
		});
	});

	// ═══ 28. Advanced Backreference Tests ════════════════════════════════
	describe('Advanced Backreferences', () => {
		test('backreference to single-char group', () => {
			const r = match('(x)\\1', 'xx');
			expect(r.matched).toBe(true);
		});

		test('backreference to multi-char group', () => {
			const r = match('(hello)\\1', 'hellohello');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 10 });
		});

		test('backreference fails when chars differ', () => {
			expect(match('(abc)\\1', 'abcabd').matched).toBe(false);
		});

		test('backreference to group 2', () => {
			const r = match('(a)(b)\\2', 'abb');
			expect(r.matched).toBe(true);
		});

		test('backreference \\1 then \\2 in sequence', () => {
			const r = match('(a)(b)\\1\\2', 'abab');
			expect(r.matched).toBe(true);
		});

		test('backreference palindrome-style (a)(b)(c)\\2\\1', () => {
			const r = match('(a)(b)(c)\\2\\1', 'abcba');
			expect(r.matched).toBe(true);
		});

		test('backreference with word chars', () => {
			const r = match('(\\w+)=\\1', 'test=test');
			expect(r.matched).toBe(true);
		});

		test('backreference with word chars fails on mismatch', () => {
			expect(match('(\\w+)=\\1', 'test=fail').matched).toBe(false);
		});

		test('named backreference \\k<name>', () => {
			const r = match('(?<tag>\\w+):\\k<tag>', 'div:div');
			expect(r.matched).toBe(true);
		});

		test('named backreference fails on mismatch', () => {
			expect(match('(?<tag>\\w+):\\k<tag>', 'div:span').matched).toBe(false);
		});

		test('backreference to empty capture succeeds', () => {
			const r = match('(x?)\\1', 'y');
			expect(r.matched).toBe(true);
		});
	});

	// ═══ 29. Advanced Flag Combination Tests ═════════════════════════════
	describe('Advanced Flag Combinations', () => {
		test('ignoreCase with literals abc vs ABC', () => {
			expect(match('^abc$', 'ABC', { ignoreCase: true }).matched).toBe(true);
			expect(match('^abc$', 'Abc', { ignoreCase: true }).matched).toBe(true);
			expect(match('^abc$', 'aBc', { ignoreCase: true }).matched).toBe(true);
		});

		test('ignoreCase does not affect \\d', () => {
			expect(match('\\d', '5', { ignoreCase: true }).matched).toBe(true);
			expect(match('\\d', 'a', { ignoreCase: true }).matched).toBe(false);
		});

		test('ignoreCase with backreference', () => {
			const r = match('(abc)\\1', 'abcabc', { ignoreCase: true });
			expect(r.matched).toBe(true);
		});

		test('multiline ^$ on 4-line input', () => {
			const r = match('^line3$', 'line1\nline2\nline3\nline4', { multiline: true });
			expect(r.matched).toBe(true);
		});

		test('multiline with ignoreCase', () => {
			const r = match('^HELLO$', 'foo\nhello\nbar', { multiline: true, ignoreCase: true });
			expect(r.matched).toBe(true);
		});

		test('dotAll with multiline .+ spans everything', () => {
			const r = match('^.+$', 'a\nb\nc', { dotAll: true });
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 5 });
		});

		test('dotAll without multiline: $ is end-of-string', () => {
			const r = match('^.+$', 'a\nb', { dotAll: true });
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('all three flags: ignoreCase + multiline + dotAll', () => {
			const r = match('^.+$', 'HELLO\nWORLD', {
				ignoreCase: true, multiline: true, dotAll: true
			});
			expect(r.matched).toBe(true);
		});

		test('ignoreCase on alternation', () => {
			const r = match('cat|DOG', 'Cat', { ignoreCase: true });
			expect(r.matched).toBe(true);
		});

		test('flags do not affect quantifier behavior', () => {
			const r = match('a+', 'AAA', { ignoreCase: true });
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});
	});

	// ═══ 30. Complex Backtracking Scenarios ══════════════════════════════
	describe('Complex Backtracking', () => {
		test('nested quantifiers (a+)+ with limit', () => {
			const r = match('(a+)+b', 'aaaaab');
			expect(r.matched).toBe(true);
		});

		test('nested quantifiers fail with step limit', () => {
			const r = match('(a+)+b', 'a'.repeat(20) + 'c', {}, 200);
			expect(r.truncated).toBe(true);
		});

		test('catastrophic backtracking detection via truncation', () => {
			const r = match('(a+)+$', 'a'.repeat(15) + 'b', {}, 500);
			expect(r.truncated).toBe(true);
		});

		test('step limit 10 truncates even simple patterns', () => {
			const r = match('.+x', 'abcdefghijk', {}, 10);
			expect(r.truncated).toBe(true);
		});

		test('step limit large enough for moderate pattern', () => {
			const r = match('\\w+@\\w+\\.\\w+', 'a@b.c', {}, 10000);
			expect(r.truncated).toBe(false);
		});

		test('backtracking produces correct final match', () => {
			const r = match('a+ab', 'aaab');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 4 });
		});

		test('alternation exhausts all branches before failing', () => {
			const r = match('^(x|y|z)a$', 'qa');
			expect(r.matched).toBe(false);
			const branches = r.steps.filter(s => s.action === 'branch');
			expect(branches.length).toBeGreaterThanOrEqual(3);
		});

		test('greedy .* then literal forces full backtrack', () => {
			const r = match('.*z', 'abcdefghijz');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 11 });
		});

		test('multiple greedy quantifiers backtrack independently', () => {
			const r = match('a+b+c', 'aabbc');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 5 });
		});
	});

	// ═══ 31. Real-World Pattern Matching Extended ════════════════════════
	describe('Real-World Patterns Extended', () => {
		test('semantic version: 1.2.3', () => {
			const r = match('\\d+\\.\\d+\\.\\d+', 'v1.2.3');
			expect(r.matched).toBe(true);
		});

		test('semantic version with capture: (\\d+)\\.(\\d+)\\.(\\d+)', () => {
			const r = match('(\\d+)\\.(\\d+)\\.(\\d+)', '1.22.333');
			expect(r.groups.get(1)?.value).toBe('1');
			expect(r.groups.get(2)?.value).toBe('22');
			expect(r.groups.get(3)?.value).toBe('333');
		});

		test('CSS color: #[0-9a-fA-F]{3,6}', () => {
			expect(match('#[0-9a-fA-F]{3}', '#FFF').matched).toBe(true);
			expect(match('#[0-9a-fA-F]{6}', '#FF00CC').matched).toBe(true);
		});

		test('markdown bold: \\*\\*...\\*\\*', () => {
			const r = match('\\*\\*.+?\\*\\*', '**bold text**');
			expect(r.matched).toBe(true);
		});

		test('markdown italic: \\*...\\*', () => {
			const r = match('\\*[^*]+\\*', '*italic*');
			expect(r.matched).toBe(true);
		});

		test('log line: timestamp pattern', () => {
			const r = match('\\d{4}-\\d{2}-\\d{2}\\s\\d{2}:\\d{2}:\\d{2}', '2024-01-15 14:30:00 ERROR');
			expect(r.matched).toBe(true);
		});

		test('file path: unix-style', () => {
			const r = match('/[a-z]+(/[a-z]+)*', '/usr/local/bin');
			expect(r.matched).toBe(true);
		});

		test('JSON key: "key":', () => {
			const r = match('"\\w+":', '"name": "value"');
			expect(r.matched).toBe(true);
		});

		test('import statement: import ... from', () => {
			const r = match('import\\s+.+\\s+from', "import { foo } from 'bar'");
			expect(r.matched).toBe(true);
		});

		test('email with subdomain', () => {
			const r = match('\\w+@\\w+\\.\\w+\\.\\w+', 'user@mail.example.com');
			expect(r.matched).toBe(true);
		});

		test('credit card last 4: \\*{4}\\d{4}', () => {
			const r = match('\\*{4}\\d{4}', '****1234');
			expect(r.matched).toBe(true);
		});

		test('CSS class selector: \\.[a-z][a-z0-9-]*', () => {
			const r = match('\\.[a-z][a-z0-9-]*', '.my-class-1');
			expect(r.matched).toBe(true);
		});

		test('key-value with optional whitespace', () => {
			const r = match('(\\w+)\\s*=\\s*(\\w+)', 'key = value');
			expect(r.groups.get(1)?.value).toBe('key');
			expect(r.groups.get(2)?.value).toBe('value');
		});

		test('domain name: [a-z]+\\.[a-z]{2,}', () => {
			const r = match('[a-z]+\\.[a-z]{2,}', 'example.com');
			expect(r.matched).toBe(true);
		});

		test('MAC address pattern', () => {
			const r = match('[0-9a-f]{2}(:[0-9a-f]{2}){5}', '00:1a:2b:3c:4d:5e');
			expect(r.matched).toBe(true);
		});

		test('slug: [a-z0-9]+(-[a-z0-9]+)*', () => {
			const r = match('^[a-z0-9]+(-[a-z0-9]+)*$', 'my-blog-post-123');
			expect(r.matched).toBe(true);
		});

		test('SQL-like: SELECT ... FROM', () => {
			const r = match('SELECT\\s+.+\\s+FROM\\s+\\w+', 'SELECT name FROM users', { ignoreCase: true });
			expect(r.matched).toBe(true);
		});

		test('environment variable: [A-Z_]+=.+', () => {
			const r = match('[A-Z_]+=.+', 'HOME=/usr/home');
			expect(r.matched).toBe(true);
		});

		test('comma-separated values', () => {
			const r = match('\\w+(,\\w+)*', 'a,b,c,d');
			expect(r.matched).toBe(true);
		});
	});

	// ═══ 32. Dot with Various Characters ═════════════════════════════════
	describe('Dot Matching — Exhaustive Characters', () => {
		test('dot matches a', () => { expect(match('.', 'a').matched).toBe(true); });
		test('dot matches Z', () => { expect(match('.', 'Z').matched).toBe(true); });
		test('dot matches 0', () => { expect(match('.', '0').matched).toBe(true); });
		test('dot matches 9', () => { expect(match('.', '9').matched).toBe(true); });
		test('dot matches _', () => { expect(match('.', '_').matched).toBe(true); });
		test('dot matches @', () => { expect(match('.', '@').matched).toBe(true); });
		test('dot matches #', () => { expect(match('.', '#').matched).toBe(true); });
		test('dot matches $', () => { expect(match('.', '$').matched).toBe(true); });
		test('dot matches %', () => { expect(match('.', '%').matched).toBe(true); });
		test('dot matches ^', () => { expect(match('.', '^').matched).toBe(true); });
		test('dot matches &', () => { expect(match('.', '&').matched).toBe(true); });
		test('dot matches *', () => { expect(match('.', '*').matched).toBe(true); });
		test('dot matches (', () => { expect(match('.', '(').matched).toBe(true); });
		test('dot matches )', () => { expect(match('.', ')').matched).toBe(true); });
		test('dot matches -', () => { expect(match('.', '-').matched).toBe(true); });
		test('dot matches +', () => { expect(match('.', '+').matched).toBe(true); });
		test('dot matches =', () => { expect(match('.', '=').matched).toBe(true); });
		test('dot matches [', () => { expect(match('.', '[').matched).toBe(true); });
		test('dot matches ]', () => { expect(match('.', ']').matched).toBe(true); });
		test('dot matches {', () => { expect(match('.', '{').matched).toBe(true); });
		test('dot matches }', () => { expect(match('.', '}').matched).toBe(true); });
		test('dot matches |', () => { expect(match('.', '|').matched).toBe(true); });
		test('dot matches \\', () => { expect(match('.', '\\').matched).toBe(true); });
		test('dot matches /', () => { expect(match('.', '/').matched).toBe(true); });
		test('dot matches <', () => { expect(match('.', '<').matched).toBe(true); });
		test('dot matches >', () => { expect(match('.', '>').matched).toBe(true); });
		test('dot matches ,', () => { expect(match('.', ',').matched).toBe(true); });
		test('dot matches .', () => { expect(match('.', '.').matched).toBe(true); });
		test('dot matches ;', () => { expect(match('.', ';').matched).toBe(true); });
		test('dot matches :', () => { expect(match('.', ':').matched).toBe(true); });
		test('dot matches \' (single quote)', () => { expect(match('.', "'").matched).toBe(true); });
		test('dot matches " (double quote)', () => { expect(match('.', '"').matched).toBe(true); });
		test('dot matches ` (backtick)', () => { expect(match('.', '`').matched).toBe(true); });
		test('dot matches ~ (tilde)', () => { expect(match('.', '~').matched).toBe(true); });
		test('dot matches space', () => { expect(match('.', ' ').matched).toBe(true); });
		test('dot matches tab', () => { expect(match('.', '\t').matched).toBe(true); });
		test('dot matches carriage return', () => { expect(match('.', '\r').matched).toBe(true); });
		test('dot REJECTS newline', () => { expect(match('.', '\n').matched).toBe(false); });
		test('dot matches newline with dotAll', () => { expect(match('.', '\n', { dotAll: true }).matched).toBe(true); });
		test('dot rejects empty string', () => { expect(match('.', '').matched).toBe(false); });
	});

	// ═══ 33. Step Limit & Truncation ═════════════════════════════════════
	describe('Step Limit & Truncation', () => {
		test('step limit 0 truncates immediately', () => {
			const r = match('abc', 'abc', {}, 0);
			expect(r.truncated).toBe(true);
		});

		test('step limit 2 allows some steps', () => {
			const r = match('abc', 'abc', {}, 2);
			expect(r.steps.length).toBeLessThanOrEqual(2);
		});

		test('step limit 100 enough for simple match', () => {
			const r = match('abc', 'abc', {}, 100);
			expect(r.matched).toBe(true);
			expect(r.truncated).toBe(false);
		});

		test('default step limit handles typical patterns', () => {
			const r = match('(\\w+)(\\s+)(\\w+)', 'hello world');
			expect(r.truncated).toBe(false);
			expect(r.matched).toBe(true);
		});

		test('step limit exceeded sets truncated=true matched=false', () => {
			const r = match('(a+)+b', 'a'.repeat(25) + 'c', {}, 100);
			expect(r.truncated).toBe(true);
		});

		test('steps array length never exceeds limit', () => {
			const limit = 50;
			const r = match('(a+)+b', 'a'.repeat(15) + 'c', {}, limit);
			expect(r.steps.length).toBeLessThanOrEqual(limit);
		});

		test('very large step limit for safe pattern', () => {
			const r = match('\\d+', '12345', {}, 100000);
			expect(r.matched).toBe(true);
			expect(r.truncated).toBe(false);
		});
	});

	// ═══ 34. Adversarial & Tricky Inputs ═════════════════════════════════
	describe('Adversarial Inputs', () => {
		test('input with all special regex chars', () => {
			const r = match('\\w+', 'abc.^$*+?{}[]|()');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('input with only whitespace', () => {
			const r = match('\\s+', '   \t\n');
			expect(r.matched).toBe(true);
		});

		test('input with only digits', () => {
			const r = match('\\d+', '9876543210');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 10 });
		});

		test('input with only newlines', () => {
			expect(match('.', '\n\n\n').matched).toBe(false);
			expect(match('.', '\n\n\n', { dotAll: true }).matched).toBe(true);
		});

		test('single char input with complex pattern', () => {
			const r = match('(a|b|c|d|e|f|g|h|i|j)', 'e');
			expect(r.matched).toBe(true);
		});

		test('very short input with greedy quantifier', () => {
			const r = match('.+', 'x');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('pattern longer than input fails', () => {
			expect(match('^abcdef$', 'abc').matched).toBe(false);
		});

		test('input with consecutive special whitespace chars', () => {
			const r = match('\\s{5}', '\t\n\r\f\v');
			expect(r.matched).toBe(true);
		});

		test('alternation with 10 branches', () => {
			const r = match('a|b|c|d|e|f|g|h|i|j', 'j');
			expect(r.matched).toBe(true);
		});

		test('alternation with 10 branches — no match', () => {
			expect(match('^(a|b|c|d|e|f|g|h|i|j)$', 'k').matched).toBe(false);
		});

		test('quantifier on dot at string boundary', () => {
			const r = match('.{3}', 'ab');
			expect(r.matched).toBe(false);
		});

		test('anchored empty pattern ^$', () => {
			expect(match('^$', '').matched).toBe(true);
			expect(match('^$', ' ').matched).toBe(false);
		});

		test('null-byte-like character in input', () => {
			const r = match('.', '\0');
			expect(r.matched).toBe(true);
		});

		test('repeated pattern at multiple positions', () => {
			const r = match('ab', 'ababab');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 2 });
		});
	});

	// ═══ 35. Mixed Pattern Combinations ══════════════════════════════════
	describe('Mixed Pattern Combinations', () => {
		test('anchor + class + quantifier: ^[a-z]+$', () => {
			expect(match('^[a-z]+$', 'hello').matched).toBe(true);
			expect(match('^[a-z]+$', 'Hello').matched).toBe(false);
		});

		test('group + quantifier + alternation: (a|b){3}', () => {
			expect(match('^(a|b){3}$', 'aba').matched).toBe(true);
			expect(match('^(a|b){3}$', 'abc').matched).toBe(false);
		});

		test('lookahead + group + quantifier', () => {
			const r = match('(?=.{6,})(\\w+)', 'short');
			expect(r.matched).toBe(false);
			const r2 = match('(?=.{6,})(\\w+)', 'longword');
			expect(r2.matched).toBe(true);
		});

		test('char class + quantifier + backreference', () => {
			const r = match('([aeiou])\\1', 'oo');
			expect(r.matched).toBe(true);
		});

		test('word boundary + special class + quantifier', () => {
			const r = match('\\b\\d+\\b', 'abc 42 def');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 4, end: 6 });
		});

		test('nested groups with quantifiers', () => {
			const r = match('((\\w+)\\s*)+', 'hello world foo');
			expect(r.matched).toBe(true);
		});

		test('alternation + anchor + lookahead', () => {
			const r = match('^(cat|dog)(?=s)', 'cats');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('cat');
		});

		test('negated class + quantifier + anchor', () => {
			const r = match('^[^\\s]+$', 'no-spaces');
			expect(r.matched).toBe(true);
			expect(match('^[^\\s]+$', 'has space').matched).toBe(false);
		});

		test('dot + lazy quantifier + group', () => {
			const r = match('(.+?)(\\d+)', 'abc123');
			expect(r.matched).toBe(true);
		});

		test('special class + char class + literal', () => {
			const r = match('\\d[a-z]!', '5x!');
			expect(r.matched).toBe(true);
		});

		test('multiple groups then backrefs', () => {
			const r = match('(a)(b)(c)\\3\\2\\1', 'abccba');
			expect(r.matched).toBe(true);
		});

		test('optional group followed by required', () => {
			const r = match('(ab)?(cd)', 'cd');
			expect(r.matched).toBe(true);
			expect(r.groups.get(2)?.value).toBe('cd');
		});

		test('optional group present', () => {
			const r = match('(ab)?(cd)', 'abcd');
			expect(r.matched).toBe(true);
			expect(r.groups.get(1)?.value).toBe('ab');
			expect(r.groups.get(2)?.value).toBe('cd');
		});
	});

	// ═══ 36. SimulationResult Shape Validation ═══════════════════════════
	describe('Result Shape Validation', () => {
		test('matched result has all required fields', () => {
			const r = match('a', 'a');
			expect('matched' in r).toBe(true);
			expect('matchSpan' in r).toBe(true);
			expect('groups' in r).toBe(true);
			expect('steps' in r).toBe(true);
			expect('truncated' in r).toBe(true);
		});

		test('unmatched result has correct shape', () => {
			const r = match('x', 'y');
			expect(r.matched).toBe(false);
			expect(r.matchSpan).toBeNull();
			expect(r.groups).toBeInstanceOf(Map);
			expect(r.groups.size).toBe(0);
			expect(Array.isArray(r.steps)).toBe(true);
			expect(r.truncated).toBe(false);
		});

		test('matchSpan start <= end', () => {
			const r = match('abc', 'xabcx');
			expect(r.matchSpan!.start).toBeLessThanOrEqual(r.matchSpan!.end);
		});

		test('group values are substrings of input', () => {
			const input = 'hello world';
			const r = match('(\\w+)\\s(\\w+)', input);
			for (const [, g] of r.groups) {
				expect(input.includes(g.value)).toBe(true);
			}
		});

		test('group span matches value length', () => {
			const r = match('(\\w+)', 'hello');
			const g = r.groups.get(1)!;
			expect(g.end - g.start).toBe(g.value.length);
		});

		test('matchSpan values within input bounds', () => {
			const input = 'hello';
			const r = match('ll', input);
			expect(r.matchSpan!.start).toBeGreaterThanOrEqual(0);
			expect(r.matchSpan!.end).toBeLessThanOrEqual(input.length);
		});
	});

	// ═══ 37. parseFlags Tests ════════════════════════════════════════════
	describe('parseFlags', () => {
		test('empty string produces no flags', () => {
			const f = parseFlags('');
			expect(f.global).toBe(false);
			expect(f.ignoreCase).toBe(false);
			expect(f.multiline).toBe(false);
			expect(f.dotAll).toBe(false);
		});

		test('g flag sets global', () => {
			expect(parseFlags('g').global).toBe(true);
		});

		test('i flag sets ignoreCase', () => {
			expect(parseFlags('i').ignoreCase).toBe(true);
		});

		test('m flag sets multiline', () => {
			expect(parseFlags('m').multiline).toBe(true);
		});

		test('s flag sets dotAll', () => {
			expect(parseFlags('s').dotAll).toBe(true);
		});

		test('gims sets all flags', () => {
			const f = parseFlags('gims');
			expect(f.global).toBe(true);
			expect(f.ignoreCase).toBe(true);
			expect(f.multiline).toBe(true);
			expect(f.dotAll).toBe(true);
		});
	});

	// ═══ 38. Special Class Sequences & Combos ════════════════════════════
	describe('Special Class Sequences', () => {
		test('\\d\\d\\d matches 3 digits', () => {
			const r = match('^\\d\\d\\d$', '123');
			expect(r.matched).toBe(true);
		});

		test('\\d\\d\\d fails on 2 digits', () => {
			expect(match('^\\d\\d\\d$', '12').matched).toBe(false);
		});

		test('\\w\\d\\s sequence', () => {
			const r = match('\\w\\d\\s', 'a1 ');
			expect(r.matched).toBe(true);
		});

		test('\\D\\W\\S sequence', () => {
			const r = match('\\D\\W\\S', '! a');
			expect(r.matched).toBe(true);
		});

		test('\\d followed by \\D', () => {
			const r = match('\\d\\D', '1a');
			expect(r.matched).toBe(true);
		});

		test('\\w followed by \\W', () => {
			const r = match('\\w\\W', 'a!');
			expect(r.matched).toBe(true);
		});

		test('\\s followed by \\S', () => {
			const r = match('\\s\\S', ' a');
			expect(r.matched).toBe(true);
		});

		test('alternation of special classes: \\d|\\s', () => {
			expect(match('\\d|\\s', '5').matched).toBe(true);
			expect(match('\\d|\\s', ' ').matched).toBe(true);
			expect(match('\\d|\\s', 'a').matched).toBe(false);
		});

		test('special class in group (\\d+)', () => {
			const r = match('(\\d+)', '42');
			expect(r.groups.get(1)?.value).toBe('42');
		});

		test('special class in quantifier \\w{5}', () => {
			expect(match('^\\w{5}$', 'hello').matched).toBe(true);
			expect(match('^\\w{5}$', 'hell').matched).toBe(false);
		});

		test('\\d+ surrounded by anchors', () => {
			expect(match('^\\d+$', '12345').matched).toBe(true);
			expect(match('^\\d+$', '123a5').matched).toBe(false);
		});

		test('\\s between words', () => {
			const r = match('\\w+\\s\\w+', 'hello world');
			expect(r.matched).toBe(true);
		});
	});

	// ═══ 39. Alternation Edge Cases ══════════════════════════════════════
	describe('Alternation Edge Cases', () => {
		test('single branch alternation (no pipe)', () => {
			const r = match('abc', 'abc');
			expect(r.matched).toBe(true);
		});

		test('two identical branches: a|a', () => {
			const r = match('a|a', 'a');
			expect(r.matched).toBe(true);
		});

		test('first branch empty: |b', () => {
			const r = match('|b', 'b');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('last branch empty: a|', () => {
			const r = match('a|', 'x');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('long vs short branch: abcdef|x', () => {
			const r = match('abcdef|x', 'x');
			expect(r.matched).toBe(true);
			expect(r.matchSpan).toEqual({ start: 0, end: 1 });
		});

		test('alternation with special classes: \\d+|\\w+', () => {
			const r = match('\\d+|\\w+', 'hello');
			expect(r.matched).toBe(true);
		});

		test('5-branch alternation', () => {
			expect(match('one|two|three|four|five', 'four').matched).toBe(true);
		});

		test('5-branch alternation no match', () => {
			expect(match('^(one|two|three|four|five)$', 'six').matched).toBe(false);
		});

		test('nested alternation ((a|b)|(c|d)|(e|f))', () => {
			expect(match('((a|b)|(c|d)|(e|f))', 'e').matched).toBe(true);
		});

		test('alternation preserves group captures', () => {
			const r = match('(\\d+)|(\\w+)', 'abc');
			expect(r.groups.get(2)?.value).toBe('abc');
		});
	});

	// ═══ 40. Debug Step Action Coverage ══════════════════════════════════
	describe('Debug Step Action Coverage', () => {
		test('match action present for literal match', () => {
			const r = match('a', 'a');
			expect(r.steps.some(s => s.action === 'match')).toBe(true);
		});

		test('fail action present when no match', () => {
			const r = match('x', 'y');
			expect(r.steps.some(s => s.action === 'fail')).toBe(true);
		});

		test('branch action present for alternation', () => {
			const r = match('a|b', 'b');
			expect(r.steps.some(s => s.action === 'branch')).toBe(true);
		});

		test('backtrack action for failed greedy', () => {
			const r = match('a+ab', 'aaab');
			expect(r.steps.some(s => s.action === 'backtrack')).toBe(true);
		});

		test('anchor-check action for ^', () => {
			const r = match('^a', 'a');
			expect(r.steps.some(s => s.action === 'anchor-check')).toBe(true);
		});

		test('anchor-check action for $', () => {
			const r = match('a$', 'a');
			expect(r.steps.some(s => s.action === 'anchor-check')).toBe(true);
		});

		test('anchor-check action for \\b', () => {
			const r = match('\\bx', 'x');
			expect(r.steps.some(s => s.action === 'anchor-check')).toBe(true);
		});

		test('lookaround-enter for lookahead', () => {
			const r = match('(?=a)a', 'a');
			expect(r.steps.some(s => s.action === 'lookaround-enter')).toBe(true);
		});

		test('lookaround-exit for lookahead', () => {
			const r = match('(?=a)a', 'a');
			expect(r.steps.some(s => s.action === 'lookaround-exit')).toBe(true);
		});

		test('lookaround-enter for lookbehind', () => {
			const r = match('(?<=a)b', 'ab');
			expect(r.steps.some(s => s.action === 'lookaround-enter')).toBe(true);
		});

		test('all step actions are valid enum values', () => {
			const validActions = new Set(['match', 'fail', 'backtrack', 'branch', 'anchor-check', 'lookaround-enter', 'lookaround-exit']);
			const r = match('(?=\\d)(\\d+|\\w+)', '42');
			for (const step of r.steps) {
				expect(validActions.has(step.action)).toBe(true);
			}
		});

		test('step descriptions contain position info for match', () => {
			const r = match('a', 'a');
			const matchStep = r.steps.find(s => s.action === 'match');
			expect(matchStep?.description).toContain('position');
		});

		test('step descriptions contain class name for special class', () => {
			const r = match('\\d', '5');
			const matchStep = r.steps.find(s => s.action === 'match');
			expect(matchStep?.description).toContain('\\d');
		});

		test('step descriptions contain anchor type', () => {
			const r = match('^', 'a');
			const anchorStep = r.steps.find(s => s.action === 'anchor-check');
			expect(anchorStep?.description).toContain('Anchor');
		});
	});

	// ═══ 41. Quantifier on Various Node Types ════════════════════════════
	describe('Quantifier on Various Node Types', () => {
		test('literal+ matches repeated literal', () => {
			const r = match('x+', 'xxxx');
			expect(r.matchSpan).toEqual({ start: 0, end: 4 });
		});

		test('dot+ matches any chars', () => {
			const r = match('.+', 'abc');
			expect(r.matchSpan).toEqual({ start: 0, end: 3 });
		});

		test('\\d+ matches digit sequence', () => {
			const r = match('\\d+', 'abc123def');
			expect(r.matchSpan).toEqual({ start: 3, end: 6 });
		});

		test('\\w* matches from start of word', () => {
			const r = match('\\w*', 'hello');
			expect(r.matchSpan).toEqual({ start: 0, end: 5 });
		});

		test('[a-z]+ matches lowercase run', () => {
			const r = match('[a-z]+', 'ABCabc');
			expect(r.matchSpan).toEqual({ start: 3, end: 6 });
		});

		test('group with quantifier (xy){3}', () => {
			const r = match('^(xy){3}$', 'xyxyxy');
			expect(r.matched).toBe(true);
		});

		test('group with lazy quantifier (xy){1,3}?', () => {
			const r = match('(xy){1,3}?', 'xyxyxy');
			expect(r.matchSpan).toEqual({ start: 0, end: 2 });
		});

		test('alternation + star (a|b)*', () => {
			const r = match('^(a|b)*$', 'aabba');
			expect(r.matched).toBe(true);
		});

		test('quantifier {0} matches empty', () => {
			const r = match('^x{0}$', '');
			expect(r.matched).toBe(true);
		});

		test('quantifier {0} with content after', () => {
			const r = match('^x{0}y$', 'y');
			expect(r.matched).toBe(true);
		});

		test('\\s? optional whitespace', () => {
			expect(match('^a\\s?b$', 'ab').matched).toBe(true);
			expect(match('^a\\s?b$', 'a b').matched).toBe(true);
			expect(match('^a\\s?b$', 'a  b').matched).toBe(false);
		});
	});

	// ═══ 42. Multi-Position Match Testing ════════════════════════════════
	describe('Multi-Position Matching', () => {
		test('finds match at position 0', () => {
			const r = match('abc', 'abcxxx');
			expect(r.matchSpan?.start).toBe(0);
		});

		test('finds match at position 1', () => {
			const r = match('abc', 'xabcxx');
			expect(r.matchSpan?.start).toBe(1);
		});

		test('finds match at position 5', () => {
			const r = match('abc', '12345abc');
			expect(r.matchSpan?.start).toBe(5);
		});

		test('finds first occurrence when multiple exist', () => {
			const r = match('ab', 'xxabyyab');
			expect(r.matchSpan?.start).toBe(2);
		});

		test('match at very end', () => {
			const r = match('z', 'abcdefz');
			expect(r.matchSpan).toEqual({ start: 6, end: 7 });
		});

		test('match entire string', () => {
			const r = match('^hello$', 'hello');
			expect(r.matchSpan).toEqual({ start: 0, end: 5 });
		});

		test('zero-width match at position 0', () => {
			const r = match('^', 'abc');
			expect(r.matchSpan).toEqual({ start: 0, end: 0 });
		});

		test('zero-width match at end', () => {
			const r = match('$', 'abc');
			expect(r.matchSpan).toEqual({ start: 3, end: 3 });
		});
	});
});
