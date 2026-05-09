import { describe, test, expect } from 'vitest';
import { escapeForLanguage } from '../../src/lib/copy/escape';

describe('Escape - Extended', () => {
	describe('JavaScript', () => {
		test('simple pattern no flags', () => { expect(escapeForLanguage('abc', '', 'javascript')).toBe('/abc/'); });
		test('single flag g', () => { expect(escapeForLanguage('abc', 'g', 'javascript')).toBe('/abc/g'); });
		test('multiple flags gi', () => { expect(escapeForLanguage('abc', 'gi', 'javascript')).toBe('/abc/gi'); });
		test('all flags gims', () => { expect(escapeForLanguage('abc', 'gims', 'javascript')).toBe('/abc/gims'); });
		test('forward slash in pattern', () => { expect(escapeForLanguage('a/b', '', 'javascript')).toBe('/a/b/'); });
		test('special regex chars', () => { expect(escapeForLanguage('^(a|b)+$', 'g', 'javascript')).toBe('/^(a|b)+$/g'); });
		test('empty pattern', () => { expect(escapeForLanguage('', '', 'javascript')).toBe('//'); });
		test('backslashes', () => { expect(escapeForLanguage('\\d+\\.\\w+', '', 'javascript')).toBe('/\\d+\\.\\w+/'); });
		test('unicode', () => { expect(escapeForLanguage('café', '', 'javascript')).toBe('/café/'); });
		test('very long pattern', () => { const l = 'a'.repeat(200); expect(escapeForLanguage(l, '', 'javascript')).toBe(`/${l}/`); });
		test('newlines', () => { expect(escapeForLanguage('a\nb', '', 'javascript')).toBe('/a\nb/'); });
		test('square brackets', () => { expect(escapeForLanguage('[a-z]', '', 'javascript')).toBe('/[a-z]/'); });
		test('curly braces', () => { expect(escapeForLanguage('a{2,4}', '', 'javascript')).toBe('/a{2,4}/'); });
		test('dot star', () => { expect(escapeForLanguage('.*', 'g', 'javascript')).toBe('/.*/g'); });
		test('flags in different order', () => { expect(escapeForLanguage('x', 'mig', 'javascript')).toBe('/x/mig'); });
		test('u flag', () => { expect(escapeForLanguage('.', 'u', 'javascript')).toBe('/./u'); });
		test('y flag', () => { expect(escapeForLanguage('.', 'y', 'javascript')).toBe('/./y'); });
		test('gu flags', () => { expect(escapeForLanguage('.', 'gu', 'javascript')).toBe('/./gu'); });
		test('gimsy flags', () => { expect(escapeForLanguage('.', 'gimsy', 'javascript')).toBe('/./gimsy'); });
		test('single char with all flags', () => { expect(escapeForLanguage('x', 'gimsuy', 'javascript')).toBe('/x/gimsuy'); });
	});

	describe('Python', () => {
		test('simple single quotes', () => { expect(escapeForLanguage('abc', '', 'python')).toBe("r'abc'"); });
		test('single quote switches to double', () => { expect(escapeForLanguage("it's", '', 'python')).toBe('r"it\'s"'); });
		test('double quote uses single', () => { expect(escapeForLanguage('say "hi"', '', 'python')).toBe("r'say \"hi\"'"); });
		test('both quotes use triple', () => { expect(escapeForLanguage('it\'s a "test"', '', 'python')).toBe("r'''it's a \"test\"'''"); });
		test('backslashes preserved', () => { expect(escapeForLanguage('\\d+', '', 'python')).toBe("r'\\d+'"); });
		test('empty pattern', () => { expect(escapeForLanguage('', '', 'python')).toBe("r''"); });
		test('unicode', () => { expect(escapeForLanguage('é+', '', 'python')).toBe("r'é+'"); });
		test('newlines', () => { expect(escapeForLanguage('a\nb', '', 'python')).toBe("r'a\nb'"); });
		test('only single quote', () => { expect(escapeForLanguage("'", '', 'python')).toBe('r"\'"'); });
		test('only double quote', () => { expect(escapeForLanguage('"', '', 'python')).toBe("r'\"'"); });
		test('complex regex', () => { expect(escapeForLanguage('^[a-z]+$', '', 'python')).toBe("r'^[a-z]+$'"); });
		test('numbers', () => { expect(escapeForLanguage('\\d{3}', '', 'python')).toBe("r'\\d{3}'"); });
		test('very long pattern', () => { const l = 'x'.repeat(200); expect(escapeForLanguage(l, '', 'python')).toBe(`r'${l}'`); });
		test('flags ignored', () => { expect(escapeForLanguage('abc', 'gi', 'python')).toBe("r'abc'"); });
		test('pipe and groups', () => { expect(escapeForLanguage('(a|b|c)', '', 'python')).toBe("r'(a|b|c)'"); });
		test('triple single quotes in pattern', () => { expect(escapeForLanguage("a'''b", '', 'python')).toBe('r"a\'\'\'b"'); });
		test('only double quotes', () => { expect(escapeForLanguage('"""', '', 'python')).toBe("r'\"\"\"'"); });
	});

	describe('Java', () => {
		test('no special chars', () => { expect(escapeForLanguage('abc', '', 'java')).toBe('"abc"'); });
		test('backslashes doubled', () => { expect(escapeForLanguage('\\d+', '', 'java')).toBe('"\\\\d+"'); });
		test('quotes escaped', () => { expect(escapeForLanguage('say "hi"', '', 'java')).toBe('"say \\"hi\\""'); });
		test('empty pattern', () => { expect(escapeForLanguage('', '', 'java')).toBe('""'); });
		test('complex backslashes', () => { expect(escapeForLanguage('\\d+\\.\\w+', '', 'java')).toBe('"\\\\d+\\\\.\\\\w+"'); });
		test('both quotes and backslashes', () => { expect(escapeForLanguage('\\d+"x"', '', 'java')).toBe('"\\\\d+\\"x\\""'); });
		test('unicode passthrough', () => { expect(escapeForLanguage('café', '', 'java')).toBe('"café"'); });
		test('square brackets', () => { expect(escapeForLanguage('[a-z]', '', 'java')).toBe('"[a-z]"'); });
		test('curly braces', () => { expect(escapeForLanguage('a{2,}', '', 'java')).toBe('"a{2,}"'); });
		test('parens', () => { expect(escapeForLanguage('(a)(b)', '', 'java')).toBe('"(a)(b)"'); });
		test('pipe', () => { expect(escapeForLanguage('a|b|c', '', 'java')).toBe('"a|b|c"'); });
		test('caret and dollar', () => { expect(escapeForLanguage('^abc$', '', 'java')).toBe('"^abc$"'); });
		test('dot and star', () => { expect(escapeForLanguage('.*', '', 'java')).toBe('".*"'); });
		test('very long', () => { const l = 'y'.repeat(200); expect(escapeForLanguage(l, '', 'java')).toBe(`"${l}"`); });
		test('flags ignored', () => { expect(escapeForLanguage('abc', 'gi', 'java')).toBe('"abc"'); });
		test('consecutive backslashes', () => { expect(escapeForLanguage('\\\\', '', 'java')).toBe('"\\\\\\\\"'); });
		test('quote at start', () => { expect(escapeForLanguage('"abc', '', 'java')).toBe('"\\"abc"'); });
		test('quote at end', () => { expect(escapeForLanguage('abc"', '', 'java')).toBe('"abc\\""'); });
		test('only backslashes', () => { expect(escapeForLanguage('\\', '', 'java')).toBe('"\\\\"'); });
		test('only quotes', () => { expect(escapeForLanguage('""', '', 'java')).toBe('"\\"\\""'); });
	});

	describe('Go', () => {
		test('raw string simple', () => { expect(escapeForLanguage('abc', '', 'go')).toBe('`abc`'); });
		test('raw string preserves backslashes', () => { expect(escapeForLanguage('\\d+\\.\\w+', '', 'go')).toBe('`\\d+\\.\\w+`'); });
		test('fallback with backtick', () => { expect(escapeForLanguage('a`b', '', 'go')).toBe('"a`b"'); });
		test('empty pattern', () => { expect(escapeForLanguage('', '', 'go')).toBe('``'); });
		test('newlines in raw string', () => { expect(escapeForLanguage('a\nb', '', 'go')).toBe('`a\nb`'); });
		test('special regex chars', () => { expect(escapeForLanguage('^(a|b)+$', '', 'go')).toBe('`^(a|b)+$`'); });
		test('double quotes no backtick', () => { expect(escapeForLanguage('say "hi"', '', 'go')).toBe('`say "hi"`'); });
		test('backtick escapes backslashes', () => { expect(escapeForLanguage('a`\\d', '', 'go')).toBe('"a`\\\\d"'); });
		test('backtick escapes quotes', () => { expect(escapeForLanguage('a`"b', '', 'go')).toBe('"a`\\"b"'); });
		test('very long', () => { const l = 'z'.repeat(200); expect(escapeForLanguage(l, '', 'go')).toBe(`\`${l}\``); });
		test('unicode', () => { expect(escapeForLanguage('café', '', 'go')).toBe('`café`'); });
		test('only backtick', () => { expect(escapeForLanguage('`', '', 'go')).toBe('"`"'); });
		test('multiple backticks', () => { expect(escapeForLanguage('a``b', '', 'go')).toBe('"a``b"'); });
		test('tab in raw string', () => { expect(escapeForLanguage('a\tb', '', 'go')).toBe('`a\tb`'); });
		test('flags ignored', () => { expect(escapeForLanguage('abc', 'gi', 'go')).toBe('`abc`'); });
		test('backtick at start', () => { expect(escapeForLanguage('`abc', '', 'go')).toBe('"`abc"'); });
		test('backtick at end', () => { expect(escapeForLanguage('abc`', '', 'go')).toBe('"abc`"'); });
		test('only backticks', () => { expect(escapeForLanguage('```', '', 'go')).toBe('"```"'); });
		test('quotes in raw string', () => { expect(escapeForLanguage('a"b"c', '', 'go')).toBe('`a"b"c`'); });
	});

	describe('Rust', () => {
		test('simple no quotes', () => { expect(escapeForLanguage('\\d+', '', 'rust')).toBe('r"\\d+"'); });
		test('double quote uses single hash', () => { expect(escapeForLanguage('say "hello"', '', 'rust')).toBe('r#"say "hello""#'); });
		test('quote-hash uses two hashes', () => { expect(escapeForLanguage('test"#value', '', 'rust')).toBe('r##"test"#value"##'); });
		test('quote-double-hash uses three hashes', () => { expect(escapeForLanguage('test"##value', '', 'rust')).toBe('r###"test"##value"###'); });
		test('empty pattern', () => { expect(escapeForLanguage('', '', 'rust')).toBe('r""'); });
		test('complex regex', () => { expect(escapeForLanguage('^[a-z]+$', '', 'rust')).toBe('r"^[a-z]+$"'); });
		test('backslashes preserved', () => { expect(escapeForLanguage('\\d+\\.\\w+', '', 'rust')).toBe('r"\\d+\\.\\w+"'); });
		test('only a double quote', () => { expect(escapeForLanguage('"', '', 'rust')).toBe('r#"""#'); });
		test('hash without quote uses simple raw', () => { expect(escapeForLanguage('hello # world', '', 'rust')).toBe('r"hello # world"'); });
		test('unicode', () => { expect(escapeForLanguage('café', '', 'rust')).toBe('r"café"'); });
		test('very long', () => { const l = 'r'.repeat(200); expect(escapeForLanguage(l, '', 'rust')).toBe(`r"${l}"`); });
		test('newlines', () => { expect(escapeForLanguage('a\nb', '', 'rust')).toBe('r"a\nb"'); });
		test('multiple quote-hash uses max', () => { expect(escapeForLanguage('a"#b"##c', '', 'rust')).toBe('r###"a"#b"##c"###'); });
		test('special regex chars', () => { expect(escapeForLanguage('(a|b){2,}', '', 'rust')).toBe('r"(a|b){2,}"'); });
		test('flags ignored', () => { expect(escapeForLanguage('abc', 'gi', 'rust')).toBe('r"abc"'); });
		test('"# needs 2 hashes', () => { expect(escapeForLanguage('"#', '', 'rust')).toBe('r##""#"##'); });
		test('"## needs 3 hashes', () => { expect(escapeForLanguage('"##', '', 'rust')).toBe('r###""##"###'); });
		test('"### needs 4 hashes', () => { expect(escapeForLanguage('"###', '', 'rust')).toBe('r####""###"####'); });
		test('multiple "# at different lengths uses max', () => { expect(escapeForLanguage('"# and "###', '', 'rust')).toBe('r####""# and "###"####'); });
		test('hash without preceding quote stays simple', () => { expect(escapeForLanguage('a#b#c', '', 'rust')).toBe('r"a#b#c"'); });
	});

	describe('C#', () => {
		test('simple pattern', () => { expect(escapeForLanguage('\\d+', '', 'csharp')).toBe('@"\\d+"'); });
		test('double quotes doubled', () => { expect(escapeForLanguage('he said "hi"', '', 'csharp')).toBe('@"he said ""hi"""'); });
		test('backslashes preserved', () => { expect(escapeForLanguage('\\d+\\.\\w+', '', 'csharp')).toBe('@"\\d+\\.\\w+"'); });
		test('empty pattern', () => { expect(escapeForLanguage('', '', 'csharp')).toBe('@""'); });
		test('complex regex', () => { expect(escapeForLanguage('^[a-z]+@[a-z]+\\.[a-z]{2,}$', '', 'csharp')).toBe('@"^[a-z]+@[a-z]+\\.[a-z]{2,}$"'); });
		test('only a double quote', () => { expect(escapeForLanguage('"', '', 'csharp')).toBe('@""""'); });
		test('multiple quotes', () => { expect(escapeForLanguage('a"b"c', '', 'csharp')).toBe('@"a""b""c"'); });
		test('consecutive quotes', () => { expect(escapeForLanguage('""', '', 'csharp')).toBe('@""""""'); });
		test('unicode', () => { expect(escapeForLanguage('café', '', 'csharp')).toBe('@"café"'); });
		test('very long', () => { const l = 'q'.repeat(200); expect(escapeForLanguage(l, '', 'csharp')).toBe(`@"${l}"`); });
		test('regex meta chars', () => { expect(escapeForLanguage('(a|b)+.*', '', 'csharp')).toBe('@"(a|b)+.*"'); });
		test('flags ignored', () => { expect(escapeForLanguage('abc', 'gi', 'csharp')).toBe('@"abc"'); });
		test('quote at start', () => { expect(escapeForLanguage('"abc', '', 'csharp')).toBe('@"""abc"'); });
		test('quote at end', () => { expect(escapeForLanguage('abc"', '', 'csharp')).toBe('@"abc"""'); });
		test('three consecutive quotes', () => { expect(escapeForLanguage('"""', '', 'csharp')).toBe('@""""""""'); });
		test('alternating quotes and text', () => { expect(escapeForLanguage('a"b"c"d', '', 'csharp')).toBe('@"a""b""c""d"'); });
	});

	describe('PHP', () => {
		test('with flags', () => { expect(escapeForLanguage('\\d+', 'g', 'php')).toBe("'/\\d+/g'"); });
		test('single quotes escaped', () => { expect(escapeForLanguage("it's", 'g', 'php')).toBe("'/it\\'s/g'"); });
		test('empty pattern', () => { expect(escapeForLanguage('', '', 'php')).toBe("'//'"); });
		test('no flags', () => { expect(escapeForLanguage('abc', '', 'php')).toBe("'/abc/'"); });
		test('multiple flags', () => { expect(escapeForLanguage('abc', 'gims', 'php')).toBe("'/abc/gims'"); });
		test('complex pattern', () => { expect(escapeForLanguage('^[a-z]+$', 'i', 'php')).toBe("'/^[a-z]+$/i'"); });
		test('double quotes not escaped', () => { expect(escapeForLanguage('say "hi"', '', 'php')).toBe("'/say \"hi\"/'"); });
		test('unicode', () => { expect(escapeForLanguage('café', 'u', 'php')).toBe("'/café/u'"); });
		test('very long', () => { const l = 'p'.repeat(200); expect(escapeForLanguage(l, '', 'php')).toBe(`'/${l}/'`); });
		test('backslashes preserved', () => { expect(escapeForLanguage('\\d+\\.\\w+', '', 'php')).toBe("'/\\d+\\.\\w+/'"); });
		test('newlines', () => { expect(escapeForLanguage('a\nb', '', 'php')).toBe("'/a\nb/'"); });
		test('multiple single quotes', () => { expect(escapeForLanguage("a'b'c", '', 'php')).toBe("'/a\\'b\\'c/'"); });
		test('forward slash not escaped', () => { expect(escapeForLanguage('a/b', '', 'php')).toBe("'/a/b/'"); });
		test('i flag', () => { expect(escapeForLanguage('abc', 'i', 'php')).toBe("'/abc/i'"); });
		test('m flag', () => { expect(escapeForLanguage('abc', 'm', 'php')).toBe("'/abc/m'"); });
		test('s flag', () => { expect(escapeForLanguage('abc', 's', 'php')).toBe("'/abc/s'"); });
		test('u flag', () => { expect(escapeForLanguage('abc', 'u', 'php')).toBe("'/abc/u'"); });
		test('x flag', () => { expect(escapeForLanguage('abc', 'x', 'php')).toBe("'/abc/x'"); });
		test('imsu flags', () => { expect(escapeForLanguage('abc', 'imsu', 'php')).toBe("'/abc/imsu'"); });
		test('single quote at start', () => { expect(escapeForLanguage("'abc", '', 'php')).toBe("'/\\'abc/'"); });
		test('single quote at end', () => { expect(escapeForLanguage("abc'", '', 'php')).toBe("'/abc\\'/'"); });
	});

	describe('Cross-Language: Tab Character', () => {
		test('JavaScript', () => { expect(escapeForLanguage('\t', '', 'javascript')).toBe('/\t/'); });
		test('Python', () => { expect(escapeForLanguage('\t', '', 'python')).toBe("r'\t'"); });
		test('Java', () => { expect(escapeForLanguage('\t', '', 'java')).toBe('"\t"'); });
		test('Go', () => { expect(escapeForLanguage('\t', '', 'go')).toBe('`\t`'); });
		test('Rust', () => { expect(escapeForLanguage('\t', '', 'rust')).toBe('r"\t"'); });
		test('C#', () => { expect(escapeForLanguage('\t', '', 'csharp')).toBe('@"\t"'); });
		test('PHP', () => { expect(escapeForLanguage('\t', '', 'php')).toBe("'/\t/'"); });
	});

	describe('Cross-Language: Emoji', () => {
		test('JavaScript', () => { expect(escapeForLanguage('🎉', '', 'javascript')).toBe('/🎉/'); });
		test('Python', () => { expect(escapeForLanguage('🎉', '', 'python')).toBe("r'🎉'"); });
		test('Java', () => { expect(escapeForLanguage('🎉', '', 'java')).toBe('"🎉"'); });
		test('Go', () => { expect(escapeForLanguage('🎉', '', 'go')).toBe('`🎉`'); });
		test('Rust', () => { expect(escapeForLanguage('🎉', '', 'rust')).toBe('r"🎉"'); });
		test('C#', () => { expect(escapeForLanguage('🎉', '', 'csharp')).toBe('@"🎉"'); });
		test('PHP', () => { expect(escapeForLanguage('🎉', '', 'php')).toBe("'/🎉/'"); });
	});

	describe('Cross-Language: Metacharacters', () => {
		const m = '.*+?^${}()|[]';
		test('JavaScript', () => { expect(escapeForLanguage(m, '', 'javascript')).toBe(`/${m}/`); });
		test('Python', () => { expect(escapeForLanguage(m, '', 'python')).toBe(`r'${m}'`); });
		test('Java', () => { expect(escapeForLanguage(m, '', 'java')).toBe(`"${m}"`); });
		test('Go', () => { expect(escapeForLanguage(m, '', 'go')).toBe('`' + m + '`'); });
		test('Rust', () => { expect(escapeForLanguage(m, '', 'rust')).toBe(`r"${m}"`); });
		test('C#', () => { expect(escapeForLanguage(m, '', 'csharp')).toBe(`@"${m}"`); });
		test('PHP', () => { expect(escapeForLanguage(m, '', 'php')).toBe(`'/${m}/'`); });
	});

	describe('Cross-Language: Whitespace Only', () => {
		test('JavaScript', () => { expect(escapeForLanguage('   ', '', 'javascript')).toBe('/   /'); });
		test('Python', () => { expect(escapeForLanguage('   ', '', 'python')).toBe("r'   '"); });
		test('Java', () => { expect(escapeForLanguage('   ', '', 'java')).toBe('"   "'); });
		test('Go', () => { expect(escapeForLanguage('   ', '', 'go')).toBe('`   `'); });
		test('Rust', () => { expect(escapeForLanguage('   ', '', 'rust')).toBe('r"   "'); });
		test('C#', () => { expect(escapeForLanguage('   ', '', 'csharp')).toBe('@"   "'); });
		test('PHP', () => { expect(escapeForLanguage('   ', '', 'php')).toBe("'/   /'"); });
	});

	describe('Cross-Language: Newline', () => {
		test('JavaScript', () => { expect(escapeForLanguage('a\nb', '', 'javascript')).toBe('/a\nb/'); });
		test('Python', () => { expect(escapeForLanguage('a\nb', '', 'python')).toBe("r'a\nb'"); });
		test('Java', () => { expect(escapeForLanguage('a\nb', '', 'java')).toBe('"a\nb"'); });
		test('Go', () => { expect(escapeForLanguage('a\nb', '', 'go')).toBe('`a\nb`'); });
		test('Rust', () => { expect(escapeForLanguage('a\nb', '', 'rust')).toBe('r"a\nb"'); });
		test('C#', () => { expect(escapeForLanguage('a\nb', '', 'csharp')).toBe('@"a\nb"'); });
		test('PHP', () => { expect(escapeForLanguage('a\nb', '', 'php')).toBe("'/a\nb/'"); });
	});

	describe('Cross-Language: Digits Only', () => {
		test('JavaScript', () => { expect(escapeForLanguage('12345', '', 'javascript')).toBe('/12345/'); });
		test('Python', () => { expect(escapeForLanguage('12345', '', 'python')).toBe("r'12345'"); });
		test('Java', () => { expect(escapeForLanguage('12345', '', 'java')).toBe('"12345"'); });
		test('Go', () => { expect(escapeForLanguage('12345', '', 'go')).toBe('`12345`'); });
		test('Rust', () => { expect(escapeForLanguage('12345', '', 'rust')).toBe('r"12345"'); });
		test('C#', () => { expect(escapeForLanguage('12345', '', 'csharp')).toBe('@"12345"'); });
		test('PHP', () => { expect(escapeForLanguage('12345', '', 'php')).toBe("'/12345/'"); });
	});

	describe('Cross-Language: Single Char', () => {
		test('JavaScript', () => { expect(escapeForLanguage('x', '', 'javascript')).toBe('/x/'); });
		test('Python', () => { expect(escapeForLanguage('x', '', 'python')).toBe("r'x'"); });
		test('Java', () => { expect(escapeForLanguage('x', '', 'java')).toBe('"x"'); });
		test('Go', () => { expect(escapeForLanguage('x', '', 'go')).toBe('`x`'); });
		test('Rust', () => { expect(escapeForLanguage('x', '', 'rust')).toBe('r"x"'); });
		test('C#', () => { expect(escapeForLanguage('x', '', 'csharp')).toBe('@"x"'); });
		test('PHP', () => { expect(escapeForLanguage('x', '', 'php')).toBe("'/x/'"); });
	});
});
