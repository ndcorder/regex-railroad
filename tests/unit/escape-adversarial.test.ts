import { describe, test, expect } from 'vitest';
import { escapeForLanguage, type Language } from '../../src/lib/copy/escape';
import { patterns } from '../../src/lib/library/patterns';

const languages: Language[] = ['javascript', 'python', 'java', 'go', 'rust', 'csharp', 'php'];

function escapeAll(regex: string, flags: string): Record<Language, string> {
	const r: Partial<Record<Language, string>> = {};
	for (const lang of languages) r[lang] = escapeForLanguage(regex, flags, lang);
	return r as Record<Language, string>;
}

describe('Escape - Adversarial', () => {
	describe('Special Chars Only', () => {
		const special = '^$.*+?()[]{}|';
		test('JavaScript', () => { expect(escapeForLanguage(special, '', 'javascript')).toBe(`/${special}/`); });
		test('Python', () => { expect(escapeForLanguage(special, '', 'python')).toBe(`r'${special}'`); });
		test('Java', () => { expect(escapeForLanguage(special, '', 'java')).toBe(`"${special}"`); });
		test('Go', () => { expect(escapeForLanguage(special, '', 'go')).toBe('`' + special + '`'); });
		test('Rust', () => { expect(escapeForLanguage(special, '', 'rust')).toBe(`r"${special}"`); });
		test('C#', () => { expect(escapeForLanguage(special, '', 'csharp')).toBe(`@"${special}"`); });
		test('PHP', () => { expect(escapeForLanguage(special, '', 'php')).toBe(`'/${special}/'`); });
	});

	describe('Escape Sequences', () => {
		const esc = '\\d\\w\\s\\b\\n\\r\\t';
		test('JavaScript preserves', () => { expect(escapeForLanguage(esc, '', 'javascript')).toBe(`/${esc}/`); });
		test('Python preserves', () => { expect(escapeForLanguage(esc, '', 'python')).toBe(`r'${esc}'`); });
		test('Java doubles backslashes', () => {
			const result = escapeForLanguage(esc, '', 'java');
			expect(result).toContain('\\\\d');
			expect(result.startsWith('"')).toBe(true);
			expect(result.endsWith('"')).toBe(true);
		});
		test('Go raw preserves', () => { expect(escapeForLanguage(esc, '', 'go')).toBe('`' + esc + '`'); });
		test('Rust raw preserves', () => { expect(escapeForLanguage(esc, '', 'rust')).toBe(`r"${esc}"`); });
		test('C# verbatim preserves', () => { expect(escapeForLanguage(esc, '', 'csharp')).toBe(`@"${esc}"`); });
		test('PHP preserves', () => { expect(escapeForLanguage(esc, '', 'php')).toBe(`'/${esc}/'`); });
	});

	describe('Nested Quotes', () => {
		test('Python: single inside', () => { expect(escapeForLanguage("x'y", '', 'python')).toBe('r"x\'y"'); });
		test('Python: double inside', () => { expect(escapeForLanguage('x"y', '', 'python')).toBe("r'x\"y'"); });
		test('Python: both inside', () => { expect(escapeForLanguage('x\'"y', '', 'python')).toBe("r'''x'\"y'''"); });
		test('Java: double inside', () => { expect(escapeForLanguage('say "yes"', '', 'java')).toBe('"say \\"yes\\""'); });
		test('Go: backtick forces fallback', () => { expect(escapeForLanguage('a`b', '', 'go')).toBe('"a`b"'); });
		test('Go: double quotes in raw', () => { expect(escapeForLanguage('a"b', '', 'go')).toBe('`a"b`'); });
		test('Go: backtick + double quote escaped', () => {
			const r = escapeForLanguage('`"', '', 'go');
			expect(r).toContain('`');
			expect(r.startsWith('"')).toBe(true);
		});
		test('Rust: double quote uses hash', () => {
			const r = escapeForLanguage('x"y', '', 'rust');
			expect(r).toBe('r#"x"y"#');
		});
		test('Rust: quote-hash combo', () => {
			expect(escapeForLanguage('x"#y', '', 'rust')).toBe('r##"x"#y"##');
		});
		test('C#: double quotes doubled', () => {
			expect(escapeForLanguage('x"y"z', '', 'csharp')).toBe('@"x""y""z"');
		});
		test('PHP: single quotes escaped', () => {
			expect(escapeForLanguage("x'y'z", '', 'php')).toBe("'/x\\'y\\'z/'");
		});
	});

	describe('Unicode', () => {
		test('emoji all languages return non-empty', () => {
			const results = escapeAll('🚀🌟💥', '');
			for (const lang of languages) expect(results[lang].length).toBeGreaterThan(3);
		});
		test('CJK all languages return non-empty', () => {
			const results = escapeAll('你好世界', '');
			for (const lang of languages) expect(results[lang]).toContain('你好');
		});
		test('accented chars all languages', () => {
			const results = escapeAll('éèêëüñ', '');
			for (const lang of languages) expect(results[lang]).toContain('é');
		});
		test('RTL Arabic all languages', () => {
			const results = escapeAll('مرحبا', '');
			for (const lang of languages) expect(results[lang]).toContain('مرحبا');
		});
		test('mixed scripts', () => {
			const mixed = 'hello世界🎉é';
			const results = escapeAll(mixed, '');
			for (const lang of languages) expect(results[lang]).toContain(mixed);
		});
	});

	describe('Very Long Patterns', () => {
		test('500 char pattern all languages', () => {
			const long = 'a'.repeat(500);
			const results = escapeAll(long, '');
			for (const lang of languages) expect(results[lang]).toContain(long);
		});
		test('1000 char pattern all languages', () => {
			const long = '[a-z]'.repeat(200);
			const results = escapeAll(long, '');
			for (const lang of languages) expect(results[lang]).toContain(long);
		});
		test('long pattern with backslashes in Java', () => {
			const long = '\\d'.repeat(250);
			const result = escapeForLanguage(long, '', 'java');
			expect(result.length).toBeGreaterThan(500);
		});
	});

	describe('Control Characters', () => {
		test('null byte all languages', () => {
			const results = escapeAll('\x00', '');
			for (const lang of languages) expect(typeof results[lang]).toBe('string');
		});
		test('bell character', () => {
			const results = escapeAll('\x07', '');
			for (const lang of languages) expect(results[lang].length).toBeGreaterThan(0);
		});
		test('carriage return', () => {
			const results = escapeAll('\r', '');
			for (const lang of languages) expect(results[lang]).toContain('\r');
		});
		test('form feed', () => {
			const results = escapeAll('\f', '');
			for (const lang of languages) expect(typeof results[lang]).toBe('string');
		});
	});

	describe('Code Injection Patterns', () => {
		test('JavaScript: pattern with eval', () => {
			const result = escapeForLanguage('eval("alert(1)")', '', 'javascript');
			expect(result).toBe('/eval("alert(1)")/');
		});
		test('Python: pattern with import', () => {
			const result = escapeForLanguage('__import__("os")', '', 'python');
			expect(result).toBe('r\'__import__("os")\'');
		});
		test('Java: pattern with class', () => {
			const result = escapeForLanguage('Runtime.exec("cmd")', '', 'java');
			expect(result).toBe('"Runtime.exec(\\"cmd\\")"');
		});
		test('PHP: pattern with system call', () => {
			const result = escapeForLanguage('system("ls")', '', 'php');
			expect(result).toBe("'/system(\"ls\")/' ".trim());
		});
		test('Go: pattern with exec', () => {
			const result = escapeForLanguage('os.Exec("rm")', '', 'go');
			expect(result).toBe('`os.Exec("rm")`');
		});
	});

	describe('Flags Combinations', () => {
		test('JavaScript with empty flags', () => { expect(escapeForLanguage('x', '', 'javascript')).toBe('/x/'); });
		test('JavaScript with g flag', () => { expect(escapeForLanguage('x', 'g', 'javascript')).toBe('/x/g'); });
		test('JavaScript with gims flags', () => { expect(escapeForLanguage('x', 'gims', 'javascript')).toBe('/x/gims'); });
		test('PHP with empty flags', () => { expect(escapeForLanguage('x', '', 'php')).toBe("'/x/'"); });
		test('PHP with gi flags', () => { expect(escapeForLanguage('x', 'gi', 'php')).toBe("'/x/gi'"); });
		test('PHP with gimsux flags', () => { expect(escapeForLanguage('x', 'gimsux', 'php')).toBe("'/x/gimsux'"); });
		test('Python ignores flags', () => { expect(escapeForLanguage('x', 'gims', 'python')).toBe("r'x'"); });
		test('Java ignores flags', () => { expect(escapeForLanguage('x', 'gims', 'java')).toBe('"x"'); });
		test('Go ignores flags', () => { expect(escapeForLanguage('x', 'gims', 'go')).toBe('`x`'); });
		test('Rust ignores flags', () => { expect(escapeForLanguage('x', 'gims', 'rust')).toBe('r"x"'); });
		test('C# ignores flags', () => { expect(escapeForLanguage('x', 'gims', 'csharp')).toBe('@"x"'); });
	});

	describe('Library Patterns Escaped for Every Language', () => {
		for (const p of patterns.slice(0, 10)) {
			for (const lang of languages) {
				test(`${p.id} in ${lang} produces non-empty string`, () => {
					const result = escapeForLanguage(p.pattern, p.flags, lang);
					expect(result.length).toBeGreaterThan(0);
					expect(result).toContain(lang === 'java' ? p.pattern.replace(/\\/g, '\\\\').slice(0, 5) : p.pattern.slice(0, 5));
				});
			}
		}
	});
});
