import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { explain } from '../../src/lib/explain/explainer';
import type { ExplanationEntry } from '../../src/lib/explain/explainer';

function explainPattern(pattern: string): ExplanationEntry[] {
	const ast = parse(pattern, 'js');
	return explain(ast.nodes);
}

describe('Explainer - Extended', () => {
	// ══════════════════════════════════════════════
	// Literals
	// ══════════════════════════════════════════════

	describe('Literals', () => {
		test('single char a', () => {
			const e = explainPattern('a');
			expect(e).toHaveLength(1);
			expect(e[0].description).toBe("Match 'a'");
		});

		test('single char z', () => {
			const e = explainPattern('z');
			expect(e[0].description).toBe("Match 'z'");
		});

		test('digit literal 5', () => {
			const e = explainPattern('5');
			expect(e[0].description).toBe("Match '5'");
		});

		test('multiple literals abc', () => {
			const e = explainPattern('abc');
			expect(e).toHaveLength(3);
			expect(e[0].description).toBe("Match 'a'");
			expect(e[1].description).toBe("Match 'b'");
			expect(e[2].description).toBe("Match 'c'");
		});

		test('escaped literal \\n is marked escaped', () => {
			const e = explainPattern('\\n');
			expect(e[0].description).toContain('escaped');
		});

		test('escaped literal \\t', () => {
			const e = explainPattern('\\t');
			expect(e[0].description).toContain('escaped');
		});

		test('literal fragment matches raw text', () => {
			const e = explainPattern('x');
			expect(e[0].fragment).toBe('x');
		});
	});

	// ══════════════════════════════════════════════
	// Dot
	// ══════════════════════════════════════════════

	describe('Dot', () => {
		test('dot description exact text', () => {
			const e = explainPattern('.');
			expect(e[0].description).toBe('Match any character (except newline)');
		});

		test('dot fragment is "."', () => {
			expect(explainPattern('.')[0].fragment).toBe('.');
		});

		test('dot produces single entry', () => {
			expect(explainPattern('.')).toHaveLength(1);
		});
	});

	// ══════════════════════════════════════════════
	// Special Classes
	// ══════════════════════════════════════════════

	describe('Special Classes', () => {
		test('\\d exact description', () => {
			expect(explainPattern('\\d')[0].description).toBe('Match a digit (0-9)');
		});

		test('\\D exact description', () => {
			expect(explainPattern('\\D')[0].description).toBe('Match a non-digit character');
		});

		test('\\w exact description', () => {
			expect(explainPattern('\\w')[0].description).toBe('Match a word character (a-z, A-Z, 0-9, _)');
		});

		test('\\W exact description', () => {
			expect(explainPattern('\\W')[0].description).toBe('Match a non-word character');
		});

		test('\\s exact description', () => {
			expect(explainPattern('\\s')[0].description).toBe('Match a whitespace character');
		});

		test('\\S exact description', () => {
			expect(explainPattern('\\S')[0].description).toBe('Match a non-whitespace character');
		});

		test('\\d fragment is \\d', () => {
			expect(explainPattern('\\d')[0].fragment).toBe('\\d');
		});

		test('\\w fragment is \\w', () => {
			expect(explainPattern('\\w')[0].fragment).toBe('\\w');
		});

		test('\\s fragment is \\s', () => {
			expect(explainPattern('\\s')[0].fragment).toBe('\\s');
		});
	});

	// ══════════════════════════════════════════════
	// Anchors
	// ══════════════════════════════════════════════

	describe('Anchors', () => {
		test('^ exact description', () => {
			expect(explainPattern('^')[0].description).toBe('Assert position at the start of the string');
		});

		test('$ exact description', () => {
			expect(explainPattern('$')[0].description).toBe('Assert position at the end of the string');
		});

		test('\\b exact description', () => {
			expect(explainPattern('\\b')[0].description).toBe('Assert position at a word boundary');
		});

		test('\\B exact description', () => {
			expect(explainPattern('\\B')[0].description).toBe('Assert position NOT at a word boundary');
		});

		test('^ fragment', () => {
			expect(explainPattern('^')[0].fragment).toBe('^');
		});

		test('$ fragment', () => {
			expect(explainPattern('$')[0].fragment).toBe('$');
		});

		test('\\b fragment', () => {
			expect(explainPattern('\\b')[0].fragment).toBe('\\b');
		});

		test('\\B fragment', () => {
			expect(explainPattern('\\B')[0].fragment).toBe('\\B');
		});
	});

	// ══════════════════════════════════════════════
	// Character Classes
	// ══════════════════════════════════════════════

	describe('Character Classes', () => {
		test('[a-z] description contains range', () => {
			const e = explainPattern('[a-z]');
			expect(e[0].description).toContain("'a' to 'z'");
		});

		test('[a-z] description starts with "Match any character in"', () => {
			const e = explainPattern('[a-z]');
			expect(e[0].description).toMatch(/^Match any character in/);
		});

		test('[^abc] description contains NOT', () => {
			const e = explainPattern('[^abc]');
			expect(e[0].description).toContain('NOT');
		});

		test('[^abc] lists individual chars', () => {
			const e = explainPattern('[^abc]');
			expect(e[0].description).toContain("'a'");
			expect(e[0].description).toContain("'b'");
			expect(e[0].description).toContain("'c'");
		});

		test('[\\d\\w] description includes digit and word', () => {
			const e = explainPattern('[\\d\\w]');
			expect(e[0].description).toContain('digit');
			expect(e[0].description).toContain('word');
		});

		test('[abc] fragment includes brackets', () => {
			expect(explainPattern('[abc]')[0].fragment).toBe('[abc]');
		});

		test('[0-9] range description', () => {
			const e = explainPattern('[0-9]');
			expect(e[0].description).toContain("'0' to '9'");
		});

		test('[a-zA-Z] multiple ranges', () => {
			const e = explainPattern('[a-zA-Z]');
			expect(e[0].description).toContain("'a' to 'z'");
			expect(e[0].description).toContain("'A' to 'Z'");
		});
	});

	// ══════════════════════════════════════════════
	// Groups
	// ══════════════════════════════════════════════

	describe('Groups', () => {
		test('capturing group #1 exact description', () => {
			const e = explainPattern('(a)');
			const g = e.find(x => x.description.includes('Capturing'));
			expect(g!.description).toBe('Capturing group #1:');
		});

		test('capturing group has groupInfo with number', () => {
			const e = explainPattern('(a)');
			const g = e.find(x => x.groupInfo);
			expect(g!.groupInfo!.number).toBe(1);
		});

		test('second capturing group is #2', () => {
			const e = explainPattern('(a)(b)');
			const groups = e.filter(x => x.groupInfo);
			expect(groups[1].groupInfo!.number).toBe(2);
		});

		test('three groups numbered 1, 2, 3', () => {
			const e = explainPattern('(a)(b)(c)');
			const nums = e.filter(x => x.groupInfo).map(x => x.groupInfo!.number);
			expect(nums).toEqual([1, 2, 3]);
		});

		test('non-capturing group exact description', () => {
			const e = explainPattern('(?:a)');
			const g = e.find(x => x.description.includes('Non-capturing'));
			expect(g!.description).toBe('Non-capturing group:');
		});

		test('non-capturing group has no groupInfo', () => {
			const e = explainPattern('(?:a)');
			const g = e.find(x => x.description.includes('Non-capturing'));
			expect(g!.groupInfo).toBeUndefined();
		});

		test('named group description includes name and number', () => {
			const e = explainPattern('(?<name>a)');
			const g = e.find(x => x.description.includes('Named'));
			expect(g!.description).toContain('"name"');
			expect(g!.description).toContain('#1');
		});

		test('named group groupInfo has name', () => {
			const e = explainPattern('(?<year>\\d{4})');
			const g = e.find(x => x.groupInfo);
			expect(g!.groupInfo!.name).toBe('year');
		});

		test('group fragment includes parens', () => {
			const e = explainPattern('(a)');
			const g = e.find(x => x.description.includes('Capturing'));
			expect(g!.fragment).toBe('(a)');
		});

		test('group children appear after group entry', () => {
			const e = explainPattern('(a)');
			expect(e[0].description).toContain('Capturing');
			expect(e[1].description).toContain("Match 'a'");
		});
	});

	// ══════════════════════════════════════════════
	// Alternation
	// ══════════════════════════════════════════════

	describe('Alternation', () => {
		test('a|b has alternatives header', () => {
			const e = explainPattern('a|b');
			const alt = e.find(x => x.description.includes('alternatives'));
			expect(alt).toBeDefined();
		});

		test('a|b has Alternative 1 and Alternative 2', () => {
			const e = explainPattern('a|b');
			expect(e.find(x => x.description === 'Alternative 1:')).toBeDefined();
			expect(e.find(x => x.description === 'Alternative 2:')).toBeDefined();
		});

		test('a|b|c has three Alternative labels', () => {
			const e = explainPattern('a|b|c');
			const altLabels = e.filter(x => x.description.startsWith('Alternative'));
			expect(altLabels).toHaveLength(3);
		});

		test('a|b|c|d has four Alternative labels', () => {
			const e = explainPattern('a|b|c|d');
			const altLabels = e.filter(x => x.description.startsWith('Alternative'));
			expect(altLabels).toHaveLength(4);
		});

		test('alternation fragment includes pipe', () => {
			const e = explainPattern('a|b');
			const alt = e.find(x => x.description.includes('alternatives'));
			expect(alt!.fragment).toBe('a|b');
		});

		test('alternation content appears under alternatives', () => {
			const e = explainPattern('a|b');
			const matchA = e.find(x => x.description.includes("Match 'a'"));
			const matchB = e.find(x => x.description.includes("Match 'b'"));
			expect(matchA).toBeDefined();
			expect(matchB).toBeDefined();
		});
	});

	// ══════════════════════════════════════════════
	// Quantifier Descriptions (exact text)
	// ══════════════════════════════════════════════

	describe('Quantifier Descriptions — Exact', () => {
		test('a* exact', () => {
			expect(explainPattern('a*')[0].description).toBe('Repeat zero or more times (greedy)');
		});

		test('a+ exact', () => {
			expect(explainPattern('a+')[0].description).toBe('Repeat one or more times (greedy)');
		});

		test('a? exact', () => {
			expect(explainPattern('a?')[0].description).toBe('Repeat optionally (zero or one time) (greedy)');
		});

		test('a{3} exact', () => {
			expect(explainPattern('a{3}')[0].description).toBe('Repeat exactly 3 times (greedy)');
		});

		test('a{1} singular', () => {
			const desc = explainPattern('a{1}')[0].description;
			expect(desc).toBe('Repeat exactly 1 time (greedy)');
		});

		test('a{2,5} exact', () => {
			expect(explainPattern('a{2,5}')[0].description).toBe('Repeat between 2 and 5 times (greedy)');
		});

		test('a{3,} exact', () => {
			expect(explainPattern('a{3,}')[0].description).toBe('Repeat 3 or more times (greedy)');
		});

		test('a*? lazy star', () => {
			expect(explainPattern('a*?')[0].description).toBe('Repeat zero or more times (lazy)');
		});

		test('a+? lazy plus', () => {
			expect(explainPattern('a+?')[0].description).toBe('Repeat one or more times (lazy)');
		});

		test('a{2,5}? lazy range', () => {
			expect(explainPattern('a{2,5}?')[0].description).toBe('Repeat between 2 and 5 times (lazy)');
		});

		test('a{3,}? lazy unbounded', () => {
			expect(explainPattern('a{3,}?')[0].description).toBe('Repeat 3 or more times (lazy)');
		});
	});

	describe('Quantifier Descriptions — Properties', () => {
		test('greedy quantifier does not contain lazy', () => {
			expect(explainPattern('a+')[0].description).not.toContain('lazy');
		});

		test('lazy quantifier does not contain greedy', () => {
			expect(explainPattern('a+?')[0].description).not.toContain('greedy');
		});

		test('description starts with Repeat', () => {
			expect(explainPattern('a+')[0].description).toMatch(/^Repeat/);
		});

		test('quantifier fragment includes quantifier symbol', () => {
			expect(explainPattern('a+')[0].fragment).toBe('a+');
		});

		test('lazy quantifier fragment includes ?', () => {
			expect(explainPattern('a+?')[0].fragment).toBe('a+?');
		});

		test('quantifier child appears after quantifier entry', () => {
			const e = explainPattern('a+');
			expect(e[0].description).toContain('Repeat');
			expect(e[1].description).toContain("Match 'a'");
		});

		test('quantifier on group: (abc)+', () => {
			const e = explainPattern('(abc)+');
			expect(e[0].description).toContain('one or more');
		});

		test('quantifier on char class: [a-z]*', () => {
			const e = explainPattern('[a-z]*');
			expect(e[0].description).toContain('zero or more');
		});

		test('quantifier on dot: .+', () => {
			const e = explainPattern('.+');
			expect(e[0].description).toContain('one or more');
		});

		test('quantifier on special class: \\d{4}', () => {
			const e = explainPattern('\\d{4}');
			expect(e[0].description).toContain('exactly 4');
		});

		test('{0,1} same as ?', () => {
			const e = explainPattern('a{0,1}');
			expect(e[0].description).toContain('optionally');
		});

		test('{0,} same as *', () => {
			const e = explainPattern('a{0,}');
			expect(e[0].description).toContain('zero or more');
		});

		test('{1,} same as +', () => {
			const e = explainPattern('a{1,}');
			expect(e[0].description).toContain('one or more');
		});
	});

	// ══════════════════════════════════════════════
	// Lookarounds
	// ══════════════════════════════════════════════

	describe('Lookarounds', () => {
		test('positive lookahead contains "Positive lookahead"', () => {
			const e = explainPattern('(?=a)');
			expect(e[0].description).toContain('Positive lookahead');
		});

		test('positive lookahead contains "follows" and "matches"', () => {
			const e = explainPattern('(?=a)');
			expect(e[0].description).toContain('follows');
			expect(e[0].description).toContain('matches');
		});

		test('negative lookahead contains "does not match"', () => {
			const e = explainPattern('(?!a)');
			expect(e[0].description).toContain('does not match');
		});

		test('positive lookbehind contains "precedes"', () => {
			const e = explainPattern('(?<=a)');
			expect(e[0].description).toContain('precedes');
		});

		test('negative lookbehind contains "Negative lookbehind"', () => {
			const e = explainPattern('(?<!a)');
			expect(e[0].description).toContain('Negative lookbehind');
		});

		test('lookahead fragment includes syntax', () => {
			expect(explainPattern('(?=x)')[0].fragment).toBe('(?=x)');
		});

		test('negative lookahead fragment', () => {
			expect(explainPattern('(?!x)')[0].fragment).toBe('(?!x)');
		});

		test('lookbehind fragment', () => {
			expect(explainPattern('(?<=x)')[0].fragment).toBe('(?<=x)');
		});

		test('lookaround children appear after header', () => {
			const e = explainPattern('(?=a)');
			expect(e[1].description).toContain("Match 'a'");
		});
	});

	// ══════════════════════════════════════════════
	// Backreferences
	// ══════════════════════════════════════════════

	describe('Backreferences', () => {
		test('\\1 references group #1', () => {
			const e = explainPattern('(a)\\1');
			const br = e.find(x => x.description.includes('group #1'));
			expect(br).toBeDefined();
		});

		test('\\1 description contains "same text"', () => {
			const e = explainPattern('(a)\\1');
			const br = e.find(x => x.description.includes('same text'));
			expect(br).toBeDefined();
		});

		test('named backreference \\k<x> references group "x"', () => {
			const e = explainPattern('(?<x>a)\\k<x>');
			const br = e.find(x => x.description.includes('group "x"'));
			expect(br).toBeDefined();
		});

		test('\\2 references group #2', () => {
			const e = explainPattern('(a)(b)\\2');
			const br = e.find(x => x.description.includes('group #2'));
			expect(br).toBeDefined();
		});
	});

	// ══════════════════════════════════════════════
	// Unicode Properties
	// ══════════════════════════════════════════════

	describe('Unicode Properties', () => {
		test('\\p{Letter} description', () => {
			const e = explainPattern('\\p{Letter}');
			expect(e[0].description).toContain('Unicode property');
			expect(e[0].description).toContain('"Letter"');
		});

		test('\\p{Letter} does not contain NOT', () => {
			const e = explainPattern('\\p{Letter}');
			expect(e[0].description).not.toContain('NOT');
		});

		test('\\P{Number} description contains NOT', () => {
			const e = explainPattern('\\P{Number}');
			expect(e[0].description).toContain('NOT');
			expect(e[0].description).toContain('"Number"');
		});
	});

	// ══════════════════════════════════════════════
	// Depth Tracking
	// ══════════════════════════════════════════════

	describe('Depth Tracking', () => {
		test('top-level nodes at depth 0', () => {
			for (const e of explainPattern('abc')) {
				expect(e.depth).toBe(0);
			}
		});

		test('children of group at depth 1', () => {
			const e = explainPattern('(a)');
			const child = e.find(x => x.description.includes("Match 'a'"));
			expect(child!.depth).toBe(1);
		});

		test('nested groups at depth 2', () => {
			const e = explainPattern('((a))');
			const child = e.find(x => x.description.includes("Match 'a'"));
			expect(child!.depth).toBe(2);
		});

		test('triple nesting at depth 3', () => {
			const e = explainPattern('(((a)))');
			const child = e.find(x => x.description.includes("Match 'a'"));
			expect(child!.depth).toBe(3);
		});

		test('alternation alternatives at depth 1', () => {
			const e = explainPattern('a|b');
			const alts = e.filter(x => x.description.startsWith('Alternative'));
			for (const a of alts) expect(a.depth).toBe(1);
		});

		test('alternation content at depth 2', () => {
			const e = explainPattern('a|b');
			const matchA = e.find(x => x.description.includes("Match 'a'"));
			expect(matchA!.depth).toBe(2);
		});

		test('quantifier children at depth 1', () => {
			const e = explainPattern('a+');
			expect(e[0].depth).toBe(0);
			expect(e[1].depth).toBe(1);
		});

		test('lookaround children at depth 1', () => {
			const e = explainPattern('(?=a)');
			const child = e.find(x => x.description.includes("Match 'a'"));
			expect(child!.depth).toBe(1);
		});

		test('group inside quantifier: (a)+ depths', () => {
			const e = explainPattern('(a)+');
			const group = e.find(x => x.description.includes('Capturing'));
			expect(group!.depth).toBe(1);
			const child = e.find(x => x.description.includes("Match 'a'"));
			expect(child!.depth).toBe(2);
		});

		test('siblings at same depth', () => {
			const e = explainPattern('(ab)');
			const a = e.find(x => x.description.includes("Match 'a'"));
			const b = e.find(x => x.description.includes("Match 'b'"));
			expect(a!.depth).toBe(b!.depth);
		});

		test('complex pattern: a(b(c))', () => {
			const e = explainPattern('a(b(c))');
			const a = e.find(x => x.description.includes("Match 'a'"));
			const c = e.find(x => x.description.includes("Match 'c'"));
			expect(a!.depth).toBe(0);
			expect(c!.depth).toBe(2);
		});

		test('alternation inside group: (a|b) depths', () => {
			const e = explainPattern('(a|b)');
			const group = e.find(x => x.description.includes('Capturing'));
			expect(group!.depth).toBe(0);
			const altHeader = e.find(x => x.description.includes('alternatives'));
			expect(altHeader!.depth).toBe(1);
			const matchA = e.find(x => x.description.includes("Match 'a'"));
			expect(matchA!.depth).toBe(3);
		});
	});

	// ══════════════════════════════════════════════
	// Edge Cases
	// ══════════════════════════════════════════════

	describe('Edge Cases', () => {
		test('empty pattern produces no entries', () => {
			expect(explainPattern('')).toHaveLength(0);
		});

		test('complex pattern does not throw', () => {
			expect(() => explainPattern('^(?=.*[A-Z])(?=.*\\d)[A-Za-z\\d]{8,}$')).not.toThrow();
		});

		test('every entry has non-empty description', () => {
			const e = explainPattern('^(a|b)+[c-f]\\d{2,4}$');
			for (const entry of e) {
				expect(entry.description.length).toBeGreaterThan(0);
			}
		});

		test('every entry has an astNodeId', () => {
			for (const entry of explainPattern('(a+|b)\\d')) {
				expect(entry.astNodeId).toBeTruthy();
			}
		});

		test('deeply nested pattern does not throw', () => {
			expect(() => explainPattern('((((((a))))))')).not.toThrow();
		});

		test('deeply nested produces correct depth', () => {
			const e = explainPattern('((((((a))))))');
			const child = e.find(x => x.description.includes("Match 'a'"));
			expect(child!.depth).toBe(6);
		});

		test('entry count grows with pattern complexity', () => {
			const simple = explainPattern('a');
			const complex = explainPattern('(a+|b)\\d');
			expect(complex.length).toBeGreaterThan(simple.length);
		});

		test('password pattern produces many entries', () => {
			const e = explainPattern('^(?=.*[A-Z])(?=.*\\d).{8,}$');
			expect(e.length).toBeGreaterThan(5);
		});

		test('all depth values are non-negative', () => {
			for (const entry of explainPattern('(a|b)+c')) {
				expect(entry.depth).toBeGreaterThanOrEqual(0);
			}
		});
	});
});
