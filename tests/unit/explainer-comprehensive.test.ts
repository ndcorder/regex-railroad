import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { explain } from '../../src/lib/explain/explainer';
import type { ExplanationEntry } from '../../src/lib/explain/explainer';

function ex(pattern: string): ExplanationEntry[] {
	return explain(parse(pattern, 'js').nodes);
}

describe('Explainer - Comprehensive', () => {
	describe('Special Class Exact Wording', () => {
		test('\\d', () => expect(ex('\\d')[0].description).toBe('Match a digit (0-9)'));
		test('\\D', () => expect(ex('\\D')[0].description).toBe('Match a non-digit character'));
		test('\\w', () => expect(ex('\\w')[0].description).toBe('Match a word character (a-z, A-Z, 0-9, _)'));
		test('\\W', () => expect(ex('\\W')[0].description).toBe('Match a non-word character'));
		test('\\s', () => expect(ex('\\s')[0].description).toBe('Match a whitespace character'));
		test('\\S', () => expect(ex('\\S')[0].description).toBe('Match a non-whitespace character'));
	});

	describe('Anchor Exact Wording', () => {
		test('^', () => expect(ex('^')[0].description).toBe('Assert position at the start of the string'));
		test('$', () => expect(ex('$')[0].description).toBe('Assert position at the end of the string'));
		test('\\b', () => expect(ex('\\b')[0].description).toBe('Assert position at a word boundary'));
		test('\\B', () => expect(ex('\\B')[0].description).toBe('Assert position NOT at a word boundary'));
	});

	describe('Quantifier Matrix — Greedy', () => {
		test('a* greedy', () => expect(ex('a*')[0].description).toBe('Repeat zero or more times (greedy)'));
		test('a+ greedy', () => expect(ex('a+')[0].description).toBe('Repeat one or more times (greedy)'));
		test('a? greedy', () => expect(ex('a?')[0].description).toBe('Repeat optionally (zero or one time) (greedy)'));
		test('a{2} greedy', () => expect(ex('a{2}')[0].description).toBe('Repeat exactly 2 times (greedy)'));
		test('a{1} singular', () => expect(ex('a{1}')[0].description).toBe('Repeat exactly 1 time (greedy)'));
		test('a{5} greedy', () => expect(ex('a{5}')[0].description).toBe('Repeat exactly 5 times (greedy)'));
		test('a{2,5} greedy', () => expect(ex('a{2,5}')[0].description).toBe('Repeat between 2 and 5 times (greedy)'));
		test('a{1,3} greedy', () => expect(ex('a{1,3}')[0].description).toBe('Repeat between 1 and 3 times (greedy)'));
		test('a{3,} greedy', () => expect(ex('a{3,}')[0].description).toBe('Repeat 3 or more times (greedy)'));
		test('a{1,} greedy', () => expect(ex('a{1,}')[0].description).toBe('Repeat one or more times (greedy)'));
		test('a{0,} greedy', () => expect(ex('a{0,}')[0].description).toBe('Repeat zero or more times (greedy)'));
		test('a{0,1} greedy', () => expect(ex('a{0,1}')[0].description).toBe('Repeat optionally (zero or one time) (greedy)'));
	});

	describe('Quantifier Matrix — Lazy', () => {
		test('a*? lazy', () => expect(ex('a*?')[0].description).toBe('Repeat zero or more times (lazy)'));
		test('a+? lazy', () => expect(ex('a+?')[0].description).toBe('Repeat one or more times (lazy)'));
		test('a{2,5}? lazy', () => expect(ex('a{2,5}?')[0].description).toBe('Repeat between 2 and 5 times (lazy)'));
		test('a{3,}? lazy', () => expect(ex('a{3,}?')[0].description).toBe('Repeat 3 or more times (lazy)'));
		test('a{1,}? lazy', () => expect(ex('a{1,}?')[0].description).toBe('Repeat one or more times (lazy)'));
		test('a{0,}? lazy', () => expect(ex('a{0,}?')[0].description).toBe('Repeat zero or more times (lazy)'));
	});

	describe('Character Class Descriptions', () => {
		test('[abc] lists individual chars', () => {
			const d = ex('[abc]')[0].description;
			expect(d).toBe("Match any character in: 'a', 'b', 'c'");
		});

		test('[a-z] lists range', () => {
			expect(ex('[a-z]')[0].description).toBe("Match any character in: 'a' to 'z'");
		});

		test('[^abc] negated', () => {
			const d = ex('[^abc]')[0].description;
			expect(d).toMatch(/^Match any character NOT in/);
			expect(d).toContain("'a'");
		});

		test('[a-zA-Z] multiple ranges', () => {
			const d = ex('[a-zA-Z]')[0].description;
			expect(d).toContain("'a' to 'z'");
			expect(d).toContain("'A' to 'Z'");
		});

		test('[\\d] class member inside char class', () => {
			const d = ex('[\\d]')[0].description;
			expect(d).toContain('digit');
		});

		test('[a\\d] literal + class member', () => {
			const d = ex('[a\\d]')[0].description;
			expect(d).toContain("'a'");
			expect(d).toContain('digit');
		});
	});

	describe('Group Descriptions', () => {
		test('(a) capturing #1', () => {
			const g = ex('(a)').find(e => e.groupInfo);
			expect(g!.description).toBe('Capturing group #1:');
		});

		test('(?:a) non-capturing', () => {
			const g = ex('(?:a)').find(e => e.description.includes('Non'));
			expect(g!.description).toBe('Non-capturing group:');
		});

		test('(?<name>a) named', () => {
			const g = ex('(?<name>a)').find(e => e.groupInfo);
			expect(g!.description).toBe('Named capturing group "name" (#1):');
		});

		test('(?<year>a)(?<month>b) multiple named', () => {
			const e = ex('(?<year>a)(?<month>b)');
			const groups = e.filter(x => x.groupInfo);
			expect(groups[0].description).toContain('"year"');
			expect(groups[1].description).toContain('"month"');
		});
	});

	describe('Lookaround Descriptions', () => {
		test('(?=x) positive lookahead exact', () => {
			expect(ex('(?=x)')[0].description).toBe('Positive lookahead: assert that what follows matches:');
		});

		test('(?!x) negative lookahead exact', () => {
			expect(ex('(?!x)')[0].description).toBe('Negative lookahead: assert that what follows does not match:');
		});

		test('(?<=x) positive lookbehind exact', () => {
			expect(ex('(?<=x)')[0].description).toBe('Positive lookbehind: assert that what precedes matches:');
		});

		test('(?<!x) negative lookbehind exact', () => {
			expect(ex('(?<!x)')[0].description).toBe('Negative lookbehind: assert that what precedes does not match:');
		});
	});

	describe('Explanation Ordering Matches AST', () => {
		test('^a+$ order: anchor, quantifier, literal, anchor', () => {
			const e = ex('^a+$');
			expect(e[0].description).toContain('start');
			expect(e[1].description).toContain('Repeat');
			expect(e[2].description).toContain("Match 'a'");
			expect(e[3].description).toContain('end');
		});

		test('(a)b order: group, child-a, then b', () => {
			const e = ex('(a)b');
			expect(e[0].description).toContain('Capturing');
			expect(e[1].description).toContain("Match 'a'");
			expect(e[2].description).toContain("Match 'b'");
		});

		test('a|b order: alt-header, alt1, a, alt2, b', () => {
			const e = ex('a|b');
			expect(e[0].description).toContain('alternatives');
			expect(e[1].description).toBe('Alternative 1:');
			expect(e[2].description).toContain("Match 'a'");
			expect(e[3].description).toBe('Alternative 2:');
			expect(e[4].description).toContain("Match 'b'");
		});

		test('a+b order: quantifier, a, then b', () => {
			const e = ex('a+b');
			expect(e[0].description).toContain('Repeat');
			expect(e[1].description).toContain("Match 'a'");
			expect(e[2].description).toContain("Match 'b'");
		});

		test('complex: ^(a|b)+\\d$ ordering is stable', () => {
			const e = ex('^(a|b)+\\d$');
			expect(e[0].description).toContain('start');
			const repeatIdx = e.findIndex(x => x.description.includes('Repeat'));
			const digitIdx = e.findIndex(x => x.description.includes('digit'));
			const endIdx = e.findIndex(x => x.description.includes('end'));
			expect(repeatIdx).toBeLessThan(digitIdx);
			expect(digitIdx).toBeLessThan(endIdx);
		});

		test('(?=a)b order: lookahead first, then literal', () => {
			const e = ex('(?=a)b');
			expect(e[0].description).toContain('lookahead');
			const bIdx = e.findIndex(x => x.description.includes("Match 'b'"));
			expect(bIdx).toBeGreaterThan(0);
		});
	});

	describe('Unicode Property Descriptions', () => {
		test('\\p{Letter} exact', () => {
			expect(ex('\\p{Letter}')[0].description).toBe('Match a character with Unicode property "Letter"');
		});

		test('\\P{Number} negated exact', () => {
			expect(ex('\\P{Number}')[0].description).toBe('Match a character NOT with Unicode property "Number"');
		});

		test('\\p{Script} property name preserved', () => {
			expect(ex('\\p{Script}')[0].description).toContain('"Script"');
		});
	});

	describe('Backreference Descriptions', () => {
		test('\\1 exact', () => {
			const e = ex('(a)\\1');
			const br = e.find(x => x.description.includes('same text'));
			expect(br!.description).toBe('Match the same text as captured by group #1');
		});

		test('\\2 exact', () => {
			const e = ex('(a)(b)\\2');
			const br = e.find(x => x.description.includes('same text') && x.description.includes('group #2'));
			expect(br!.description).toBe('Match the same text as captured by group #2');
		});

		test('\\k<name> exact', () => {
			const e = ex('(?<word>a)\\k<word>');
			const br = e.find(x => x.description.includes('same text') && x.description.includes('group "word"'));
			expect(br!.description).toBe('Match the same text as captured by group "word"');
		});
	});

	describe('Dot Description', () => {
		test('exact wording', () => {
			expect(ex('.')[0].description).toBe('Match any character (except newline)');
		});
	});

	describe('Literal Descriptions', () => {
		test('unescaped literal exact', () => {
			expect(ex('x')[0].description).toBe("Match 'x'");
		});

		test('escaped literal contains (escaped)', () => {
			const d = ex('\\n')[0].description;
			expect(d).toContain('escaped');
			expect(d).toContain("Match the character");
		});
	});
});
