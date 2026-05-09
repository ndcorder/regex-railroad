import { describe, test, expect } from 'vitest';
import { patterns, type RegexPattern } from '../../src/lib/library/patterns';
import { parse } from '../../src/lib/parser/parser';
import { simulate } from '../../src/lib/engine/simulator';
import { parseFlags } from '../../src/lib/engine/steps';

function simMatch(p: RegexPattern, input: string): boolean {
	const ast = parse(p.pattern, p.flavor);
	expect(ast.errors).toHaveLength(0);
	return simulate(ast.nodes, input, parseFlags(p.flags)).matched;
}
function fullMatch(pattern: string, flags: string, input: string): boolean {
	return new RegExp(`^(?:${pattern})$`, flags).test(input);
}

describe('Patterns - Extended', () => {
	describe('Structural Validation', () => {
		test('all pattern IDs are unique', () => { expect(new Set(patterns.map((p) => p.id)).size).toBe(patterns.length); });
		test('every pattern has at least 1 example', () => { for (const p of patterns) expect(p.examples.length).toBeGreaterThanOrEqual(1); });
		test('all patterns parse without errors', () => { for (const p of patterns) expect(parse(p.pattern, p.flavor).errors).toHaveLength(0); });
		test('no duplicate names', () => { expect(new Set(patterns.map((p) => p.name)).size).toBe(patterns.length); });
		test('all descriptions non-empty', () => { for (const p of patterns) expect(p.description.length).toBeGreaterThan(0); });
		test('all pattern strings non-empty', () => { for (const p of patterns) expect(p.pattern.length).toBeGreaterThan(0); });
		test('all flavors valid', () => { for (const p of patterns) expect(['js', 'python', 'pcre']).toContain(p.flavor); });
		test('all categories non-empty', () => { for (const p of patterns) expect(p.category.length).toBeGreaterThan(0); });
		test('all IDs non-empty', () => { for (const p of patterns) expect(p.id.length).toBeGreaterThan(0); });
		test('all names non-empty', () => { for (const p of patterns) expect(p.name.length).toBeGreaterThan(0); });
		test('all examples have input and matches', () => { for (const p of patterns) for (const e of p.examples) { expect(typeof e.input).toBe('string'); expect(typeof e.matches).toBe('boolean'); } });
		test('flags always a string', () => { for (const p of patterns) expect(typeof p.flags).toBe('string'); });
		test('at least 8 categories', () => { expect(new Set(patterns.map((p) => p.category)).size).toBeGreaterThanOrEqual(8); });
		test('at least 20 patterns', () => { expect(patterns.length).toBeGreaterThanOrEqual(20); });
		test('IDs contain only lowercase, digits, hyphens', () => { for (const p of patterns) expect(p.id).toMatch(/^[a-z0-9-]+$/); });
		test('every pattern produces non-empty AST', () => { for (const p of patterns) expect(parse(p.pattern, p.flavor).nodes.length).toBeGreaterThan(0); });
		test('every positive example matches via simulator', () => { for (const p of patterns) for (const e of p.examples) if (e.matches) expect(simMatch(p, e.input)).toBe(true); });
		test('every negative example fails via fullMatch', () => { for (const p of patterns) for (const e of p.examples) if (!e.matches) expect(fullMatch(p.pattern, p.flags, e.input)).toBe(false); });
	});

	describe('Simulator Example Validation', () => {
		test('email-simple matches user@example.com', () => { expect(simMatch(patterns.find((p) => p.id === 'email-simple')!, 'user@example.com')).toBe(true); });
		test('email-simple rejects not-an-email', () => { expect(simMatch(patterns.find((p) => p.id === 'email-simple')!, 'not-an-email')).toBe(false); });
		test('email-rfc5322 matches test+tag@sub.example.co.uk', () => { expect(simMatch(patterns.find((p) => p.id === 'email-rfc5322')!, 'test+tag@sub.example.co.uk')).toBe(true); });
		test('url-http matches https://example.com/path?q=1', () => { expect(simMatch(patterns.find((p) => p.id === 'url-http')!, 'https://example.com/path?q=1')).toBe(true); });
		test('url-http rejects ftp://files.example.com', () => { expect(simMatch(patterns.find((p) => p.id === 'url-http')!, 'ftp://files.example.com')).toBe(false); });
		test('url-slug matches my-blog-post', () => { expect(simMatch(patterns.find((p) => p.id === 'url-slug')!, 'my-blog-post')).toBe(true); });
		test('url-slug rejects Not A Slug', () => { expect(simMatch(patterns.find((p) => p.id === 'url-slug')!, 'Not A Slug')).toBe(false); });
		test('ipv4 matches 192.168.1.1', () => { expect(simMatch(patterns.find((p) => p.id === 'ipv4')!, '192.168.1.1')).toBe(true); });
		test('ipv6 matches full address', () => { expect(simMatch(patterns.find((p) => p.id === 'ipv6')!, '2001:0db8:85a3:0000:0000:8a2e:0370:7334')).toBe(true); });
		test('date-iso matches 2024-01-15', () => { expect(simMatch(patterns.find((p) => p.id === 'date-iso')!, '2024-01-15')).toBe(true); });
		test('date-us matches 01/15/2024', () => { expect(simMatch(patterns.find((p) => p.id === 'date-us')!, '01/15/2024')).toBe(true); });
		test('time-24h matches 14:30:00', () => { expect(simMatch(patterns.find((p) => p.id === 'time-24h')!, '14:30:00')).toBe(true); });
		test('phone-us matches (555) 123-4567', () => { expect(simMatch(patterns.find((p) => p.id === 'phone-us')!, '(555) 123-4567')).toBe(true); });
		test('phone-us matches +1-555-123-4567', () => { expect(simMatch(patterns.find((p) => p.id === 'phone-us')!, '+1-555-123-4567')).toBe(true); });
		test('phone-international matches +44 20 7946 0958', () => { expect(simMatch(patterns.find((p) => p.id === 'phone-international')!, '+44 20 7946 0958')).toBe(true); });
		test('integer matches 42', () => { expect(simMatch(patterns.find((p) => p.id === 'integer')!, '42')).toBe(true); });
		test('integer matches -7', () => { expect(simMatch(patterns.find((p) => p.id === 'integer')!, '-7')).toBe(true); });
		test('decimal matches 3.14', () => { expect(simMatch(patterns.find((p) => p.id === 'decimal')!, '3.14')).toBe(true); });
		test('hex-color matches #fff', () => { expect(simMatch(patterns.find((p) => p.id === 'hex-color')!, '#fff')).toBe(true); });
		test('hex-color matches #1a2b3c', () => { expect(simMatch(patterns.find((p) => p.id === 'hex-color')!, '#1a2b3c')).toBe(true); });
		test('html-tag matches <div class="test">', () => { expect(simMatch(patterns.find((p) => p.id === 'html-tag')!, '<div class="test">')).toBe(true); });
		test('css-class matches .my-class', () => { expect(simMatch(patterns.find((p) => p.id === 'css-hex')!, '.my-class')).toBe(true); });
		test('password-strong rejects weak', () => { expect(simMatch(patterns.find((p) => p.id === 'password-strong')!, 'weak')).toBe(false); });
		test('ssn matches 123-45-6789', () => { expect(simMatch(patterns.find((p) => p.id === 'ssn')!, '123-45-6789')).toBe(true); });
	});

	describe('Additional Email Examples', () => {
		const p = patterns.find((p) => p.id === 'email-simple')!;
		test('matches a@b.co', () => { expect(fullMatch(p.pattern, p.flags, 'a@b.co')).toBe(true); });
		test('matches user@example.com', () => { expect(fullMatch(p.pattern, p.flags, 'user@example.com')).toBe(true); });
		test('matches user.name@domain.org', () => { expect(fullMatch(p.pattern, p.flags, 'user.name@domain.org')).toBe(true); });
		test('matches user+tag@example.com', () => { expect(fullMatch(p.pattern, p.flags, 'user+tag@example.com')).toBe(true); });
		test('matches dash in local', () => { expect(fullMatch(p.pattern, p.flags, 'first-last@example.com')).toBe(true); });
		test('matches numbers in local', () => { expect(fullMatch(p.pattern, p.flags, 'user123@example.com')).toBe(true); });
		test('matches underscore in local', () => { expect(fullMatch(p.pattern, p.flags, 'user_name@example.com')).toBe(true); });
		test('matches hyphen in domain', () => { expect(fullMatch(p.pattern, p.flags, 'user@my-domain.com')).toBe(true); });
		test('matches long TLD', () => { expect(fullMatch(p.pattern, p.flags, 'user@example.museum')).toBe(true); });
		test('rejects @example.com', () => { expect(fullMatch(p.pattern, p.flags, '@example.com')).toBe(false); });
		test('rejects user@', () => { expect(fullMatch(p.pattern, p.flags, 'user@')).toBe(false); });
		test('rejects user@@example.com', () => { expect(fullMatch(p.pattern, p.flags, 'user@@example.com')).toBe(false); });
		test('rejects user@.com', () => { expect(fullMatch(p.pattern, p.flags, 'user@.com')).toBe(false); });
		test('rejects no TLD', () => { expect(fullMatch(p.pattern, p.flags, 'user@localhost')).toBe(false); });
		test('rejects single char TLD', () => { expect(fullMatch(p.pattern, p.flags, 'user@example.c')).toBe(false); });
		test('rejects space in email', () => { expect(fullMatch(p.pattern, p.flags, 'user @example.com')).toBe(false); });
	});

	describe('Additional URL Examples', () => {
		const p = patterns.find((p) => p.id === 'url-http')!;
		test('matches https://example.com', () => { expect(fullMatch(p.pattern, p.flags, 'https://example.com')).toBe(true); });
		test('matches http://example.com/path', () => { expect(fullMatch(p.pattern, p.flags, 'http://example.com/path')).toBe(true); });
		test('rejects ftp://files.com', () => { expect(fullMatch(p.pattern, p.flags, 'ftp://files.com')).toBe(false); });
		test('rejects plain text', () => { expect(fullMatch(p.pattern, p.flags, 'not a url')).toBe(false); });
	});

	describe('Additional IPv4 Examples', () => {
		const p = patterns.find((p) => p.id === 'ipv4')!;
		test('matches 0.0.0.0', () => { expect(fullMatch(p.pattern, p.flags, '0.0.0.0')).toBe(true); });
		test('matches 255.255.255.255', () => { expect(fullMatch(p.pattern, p.flags, '255.255.255.255')).toBe(true); });
		test('matches 192.168.1.1', () => { expect(fullMatch(p.pattern, p.flags, '192.168.1.1')).toBe(true); });
		test('matches 10.0.0.1', () => { expect(fullMatch(p.pattern, p.flags, '10.0.0.1')).toBe(true); });
		test('matches 172.16.0.1', () => { expect(fullMatch(p.pattern, p.flags, '172.16.0.1')).toBe(true); });
		test('matches 127.0.0.1', () => { expect(fullMatch(p.pattern, p.flags, '127.0.0.1')).toBe(true); });
		test('matches 1.1.1.1', () => { expect(fullMatch(p.pattern, p.flags, '1.1.1.1')).toBe(true); });
		test('matches 249.249.249.249', () => { expect(fullMatch(p.pattern, p.flags, '249.249.249.249')).toBe(true); });
		test('matches 250.250.250.250', () => { expect(fullMatch(p.pattern, p.flags, '250.250.250.250')).toBe(true); });
		test('rejects 256.1.1.1', () => { expect(fullMatch(p.pattern, p.flags, '256.1.1.1')).toBe(false); });
		test('rejects 1.2.3', () => { expect(fullMatch(p.pattern, p.flags, '1.2.3')).toBe(false); });
		test('rejects 1.2.3.4.5', () => { expect(fullMatch(p.pattern, p.flags, '1.2.3.4.5')).toBe(false); });
		test('rejects 300.1.1.1', () => { expect(fullMatch(p.pattern, p.flags, '300.1.1.1')).toBe(false); });
		test('rejects 1.2.3.999', () => { expect(fullMatch(p.pattern, p.flags, '1.2.3.999')).toBe(false); });
		test('rejects empty', () => { expect(fullMatch(p.pattern, p.flags, '')).toBe(false); });
		test('rejects letters', () => { expect(fullMatch(p.pattern, p.flags, 'a.b.c.d')).toBe(false); });
	});

	describe('Additional Date ISO Examples', () => {
		const p = patterns.find((p) => p.id === 'date-iso')!;
		test('matches 2024-01-01', () => { expect(fullMatch(p.pattern, p.flags, '2024-01-01')).toBe(true); });
		test('matches 2024-12-31', () => { expect(fullMatch(p.pattern, p.flags, '2024-12-31')).toBe(true); });
		test('matches 2000-01-01', () => { expect(fullMatch(p.pattern, p.flags, '2000-01-01')).toBe(true); });
		test('matches 1999-06-15', () => { expect(fullMatch(p.pattern, p.flags, '1999-06-15')).toBe(true); });
		test('matches 2024-02-29', () => { expect(fullMatch(p.pattern, p.flags, '2024-02-29')).toBe(true); });
		test('matches 9999-09-09', () => { expect(fullMatch(p.pattern, p.flags, '9999-09-09')).toBe(true); });
		test('rejects 2024-13-01', () => { expect(fullMatch(p.pattern, p.flags, '2024-13-01')).toBe(false); });
		test('rejects 2024-00-15', () => { expect(fullMatch(p.pattern, p.flags, '2024-00-15')).toBe(false); });
		test('rejects 2024-01-00', () => { expect(fullMatch(p.pattern, p.flags, '2024-01-00')).toBe(false); });
		test('rejects 2024-01-32', () => { expect(fullMatch(p.pattern, p.flags, '2024-01-32')).toBe(false); });
		test('rejects 24-01-01', () => { expect(fullMatch(p.pattern, p.flags, '24-01-01')).toBe(false); });
		test('rejects 2024/01/01', () => { expect(fullMatch(p.pattern, p.flags, '2024/01/01')).toBe(false); });
		test('rejects empty', () => { expect(fullMatch(p.pattern, p.flags, '')).toBe(false); });
	});

	describe('Additional Phone Examples', () => {
		const p = patterns.find((p) => p.id === 'phone-us')!;
		test('matches 555-123-4567', () => { expect(fullMatch(p.pattern, p.flags, '555-123-4567')).toBe(true); });
		test('matches (555) 123-4567', () => { expect(fullMatch(p.pattern, p.flags, '(555) 123-4567')).toBe(true); });
		test('matches +1-555-123-4567', () => { expect(fullMatch(p.pattern, p.flags, '+1-555-123-4567')).toBe(true); });
		test('matches 5551234567', () => { expect(fullMatch(p.pattern, p.flags, '5551234567')).toBe(true); });
		test('matches 555.123.4567', () => { expect(fullMatch(p.pattern, p.flags, '555.123.4567')).toBe(true); });
		test('matches +1 555 123 4567', () => { expect(fullMatch(p.pattern, p.flags, '+1 555 123 4567')).toBe(true); });
	});

	describe('Additional Hex Color Examples', () => {
		const p = patterns.find((p) => p.id === 'hex-color')!;
		test('matches #000', () => { expect(fullMatch(p.pattern, p.flags, '#000')).toBe(true); });
		test('matches #FFF', () => { expect(fullMatch(p.pattern, p.flags, '#FFF')).toBe(true); });
		test('matches #000000', () => { expect(fullMatch(p.pattern, p.flags, '#000000')).toBe(true); });
		test('matches #FFFFFF', () => { expect(fullMatch(p.pattern, p.flags, '#FFFFFF')).toBe(true); });
		test('matches #a1B2c3', () => { expect(fullMatch(p.pattern, p.flags, '#a1B2c3')).toBe(true); });
		test('matches #ABC', () => { expect(fullMatch(p.pattern, p.flags, '#ABC')).toBe(true); });
		test('rejects #GGG', () => { expect(fullMatch(p.pattern, p.flags, '#GGG')).toBe(false); });
		test('rejects #12', () => { expect(fullMatch(p.pattern, p.flags, '#12')).toBe(false); });
		test('rejects #1234', () => { expect(fullMatch(p.pattern, p.flags, '#1234')).toBe(false); });
		test('rejects #12345', () => { expect(fullMatch(p.pattern, p.flags, '#12345')).toBe(false); });
		test('rejects no hash', () => { expect(fullMatch(p.pattern, p.flags, 'fff')).toBe(false); });
	});

	describe('Additional Password Examples', () => {
		const p = patterns.find((p) => p.id === 'password-strong')!;
		test('matches 8 char minimum', () => { expect(fullMatch(p.pattern, p.flags, 'Aa1!xxxx')).toBe(true); });
		test('matches Str0ng!Pass', () => { expect(fullMatch(p.pattern, p.flags, 'Str0ng!Pass')).toBe(true); });
		test('matches very long', () => { expect(fullMatch(p.pattern, p.flags, 'Aa1!' + 'x'.repeat(100))).toBe(true); });
		test('rejects no lowercase', () => { expect(fullMatch(p.pattern, p.flags, 'ABCDEF1!')).toBe(false); });
		test('rejects no uppercase', () => { expect(fullMatch(p.pattern, p.flags, 'abcdef1!')).toBe(false); });
		test('rejects no digit', () => { expect(fullMatch(p.pattern, p.flags, 'Abcdefg!')).toBe(false); });
		test('rejects no special', () => { expect(fullMatch(p.pattern, p.flags, 'Abcdefg1')).toBe(false); });
		test('rejects 7 chars', () => { expect(fullMatch(p.pattern, p.flags, 'Aa1!xxx')).toBe(false); });
		test('rejects empty', () => { expect(fullMatch(p.pattern, p.flags, '')).toBe(false); });
	});

	describe('Additional UUID Examples', () => {
		const p = patterns.find((p) => p.id === 'uuid')!;
		test('matches standard v4', () => { expect(fullMatch(p.pattern, p.flags, '550e8400-e29b-41d4-a716-446655440000')).toBe(true); });
		test('matches uppercase', () => { expect(fullMatch(p.pattern, p.flags, '550E8400-E29B-41D4-A716-446655440000')).toBe(true); });
		test('matches lowercase v4', () => { expect(fullMatch(p.pattern, p.flags, '123e4567-e89b-42d3-a456-426614174000')).toBe(true); });
		test('rejects wrong version 5', () => { expect(fullMatch(p.pattern, p.flags, '550e8400-e29b-51d4-a716-446655440000')).toBe(false); });
		test('rejects wrong variant', () => { expect(fullMatch(p.pattern, p.flags, '550e8400-e29b-41d4-c716-446655440000')).toBe(false); });
		test('rejects too short', () => { expect(fullMatch(p.pattern, p.flags, '550e8400-e29b-41d4-a716')).toBe(false); });
		test('rejects no hyphens', () => { expect(fullMatch(p.pattern, p.flags, '550e8400e29b41d4a716446655440000')).toBe(false); });
		test('rejects non-hex', () => { expect(fullMatch(p.pattern, p.flags, '550g8400-e29b-41d4-a716-446655440000')).toBe(false); });
	});

	describe('Additional JWT Examples', () => {
		const p = patterns.find((p) => p.id === 'jwt')!;
		test('matches minimal a.b.c', () => { expect(fullMatch(p.pattern, p.flags, 'a.b.c')).toBe(true); });
		test('matches with underscores and hyphens', () => { expect(fullMatch(p.pattern, p.flags, 'a-b_c.d-e_f.g-h_i')).toBe(true); });
		test('rejects single part', () => { expect(fullMatch(p.pattern, p.flags, 'abcdef')).toBe(false); });
		test('rejects two parts', () => { expect(fullMatch(p.pattern, p.flags, 'abc.def')).toBe(false); });
		test('rejects empty parts', () => { expect(fullMatch(p.pattern, p.flags, '..')).toBe(false); });
	});

	describe('Additional SSN Examples', () => {
		const p = patterns.find((p) => p.id === 'ssn')!;
		test('matches 000-00-0000', () => { expect(fullMatch(p.pattern, p.flags, '000-00-0000')).toBe(true); });
		test('matches 999-99-9999', () => { expect(fullMatch(p.pattern, p.flags, '999-99-9999')).toBe(true); });
		test('rejects 12-345-6789', () => { expect(fullMatch(p.pattern, p.flags, '12-345-6789')).toBe(false); });
		test('rejects 12345-67-89', () => { expect(fullMatch(p.pattern, p.flags, '12345-67-89')).toBe(false); });
		test('rejects 123-456-789', () => { expect(fullMatch(p.pattern, p.flags, '123-456-789')).toBe(false); });
	});

	describe('Additional Slug Examples', () => {
		const p = patterns.find((p) => p.id === 'url-slug')!;
		test('matches single word', () => { expect(fullMatch(p.pattern, p.flags, 'hello')).toBe(true); });
		test('matches multi-segment', () => { expect(fullMatch(p.pattern, p.flags, 'my-great-blog-post')).toBe(true); });
		test('rejects trailing hyphen', () => { expect(fullMatch(p.pattern, p.flags, 'bad-slug-')).toBe(false); });
		test('rejects leading hyphen', () => { expect(fullMatch(p.pattern, p.flags, '-bad-slug')).toBe(false); });
		test('rejects uppercase', () => { expect(fullMatch(p.pattern, p.flags, 'Bad-Slug')).toBe(false); });
	});

	describe('Additional Time 24H Examples', () => {
		const p = patterns.find((p) => p.id === 'time-24h')!;
		test('matches 00:00', () => { expect(fullMatch(p.pattern, p.flags, '00:00')).toBe(true); });
		test('matches 23:59', () => { expect(fullMatch(p.pattern, p.flags, '23:59')).toBe(true); });
		test('matches 23:59:59', () => { expect(fullMatch(p.pattern, p.flags, '23:59:59')).toBe(true); });
		test('matches 12:00', () => { expect(fullMatch(p.pattern, p.flags, '12:00')).toBe(true); });
		test('rejects 24:00', () => { expect(fullMatch(p.pattern, p.flags, '24:00')).toBe(false); });
		test('rejects 12:60', () => { expect(fullMatch(p.pattern, p.flags, '12:60')).toBe(false); });
		test('rejects single digit hour', () => { expect(fullMatch(p.pattern, p.flags, '1:30')).toBe(false); });
	});

	describe('Additional HTML Tag Examples', () => {
		const p = patterns.find((p) => p.id === 'html-tag')!;
		test('matches <div>', () => { expect(fullMatch(p.pattern, p.flags, '<div>')).toBe(true); });
		test('matches <span>', () => { expect(fullMatch(p.pattern, p.flags, '<span>')).toBe(true); });
		test('matches <a href="url">', () => { expect(fullMatch(p.pattern, p.flags, '<a href="url">')).toBe(true); });
		test('matches <h1>', () => { expect(fullMatch(p.pattern, p.flags, '<h1>')).toBe(true); });
		test('matches <br>', () => { expect(fullMatch(p.pattern, p.flags, '<br>')).toBe(true); });
		test('rejects <1div>', () => { expect(fullMatch(p.pattern, p.flags, '<1div>')).toBe(false); });
		test('rejects <>', () => { expect(fullMatch(p.pattern, p.flags, '<>')).toBe(false); });
	});

	describe('Additional Integer Examples', () => {
		const p = patterns.find((p) => p.id === 'integer')!;
		test('matches 0', () => { expect(fullMatch(p.pattern, p.flags, '0')).toBe(true); });
		test('matches 1', () => { expect(fullMatch(p.pattern, p.flags, '1')).toBe(true); });
		test('matches -0', () => { expect(fullMatch(p.pattern, p.flags, '-0')).toBe(true); });
		test('matches large', () => { expect(fullMatch(p.pattern, p.flags, '99999999')).toBe(true); });
		test('matches -999', () => { expect(fullMatch(p.pattern, p.flags, '-999')).toBe(true); });
		test('rejects decimal', () => { expect(fullMatch(p.pattern, p.flags, '1.5')).toBe(false); });
		test('rejects letters', () => { expect(fullMatch(p.pattern, p.flags, 'abc')).toBe(false); });
		test('rejects empty', () => { expect(fullMatch(p.pattern, p.flags, '')).toBe(false); });
	});

	describe('Additional Decimal Examples', () => {
		const p = patterns.find((p) => p.id === 'decimal')!;
		test('matches 0.0', () => { expect(fullMatch(p.pattern, p.flags, '0.0')).toBe(true); });
		test('matches 99.99', () => { expect(fullMatch(p.pattern, p.flags, '99.99')).toBe(true); });
		test('matches -0.1', () => { expect(fullMatch(p.pattern, p.flags, '-0.1')).toBe(true); });
		test('matches 3.14159', () => { expect(fullMatch(p.pattern, p.flags, '3.14159')).toBe(true); });
		test('rejects 42', () => { expect(fullMatch(p.pattern, p.flags, '42')).toBe(false); });
		test('rejects .5', () => { expect(fullMatch(p.pattern, p.flags, '.5')).toBe(false); });
		test('rejects 1.', () => { expect(fullMatch(p.pattern, p.flags, '1.')).toBe(false); });
		test('rejects 12.34.56', () => { expect(fullMatch(p.pattern, p.flags, '12.34.56')).toBe(false); });
	});

	describe('Additional CSS Class Examples', () => {
		const p = patterns.find((p) => p.id === 'css-hex')!;
		test('matches .foo', () => { expect(fullMatch(p.pattern, p.flags, '.foo')).toBe(true); });
		test('matches ._private', () => { expect(fullMatch(p.pattern, p.flags, '._private')).toBe(true); });
		test('rejects .1invalid', () => { expect(fullMatch(p.pattern, p.flags, '.1invalid')).toBe(false); });
	});
});
