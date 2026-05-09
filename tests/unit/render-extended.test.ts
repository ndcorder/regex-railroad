import { describe, test, expect } from 'vitest';
import { parse } from '../../src/lib/parser/parser';
import { computeLayout } from '../../src/lib/diagram/layout';
import { renderToSVG } from '../../src/lib/diagram/render';
import { lightTheme, darkTheme } from '../../src/lib/diagram/themes';

function render(pattern: string, theme = lightTheme): string {
	const ast = parse(pattern, 'js');
	const layout = computeLayout(ast.nodes);
	return renderToSVG(layout, theme);
}

describe('SVG Render - Extended', () => {
	// ══════════════════════════════════════════════
	// SVG Structure
	// ══════════════════════════════════════════════

	describe('SVG Structure', () => {
		test('starts with <svg', () => {
			expect(render('a')).toMatch(/^<svg/);
		});

		test('ends with </svg>', () => {
			expect(render('a')).toMatch(/<\/svg>$/);
		});

		test('has viewBox attribute', () => {
			expect(render('a')).toContain('viewBox=');
		});

		test('viewBox starts at 0 0', () => {
			expect(render('a')).toMatch(/viewBox="0 0 \d+ \d+"/);
		});

		test('has width attribute', () => {
			expect(render('a')).toMatch(/width="\d+"/);
		});

		test('has height attribute', () => {
			expect(render('a')).toMatch(/height="\d+"/);
		});

		test('width and height are positive', () => {
			const svg = render('abc');
			const w = parseInt(svg.match(/width="(\d+)"/)![1]);
			const h = parseInt(svg.match(/height="(\d+)"/)![1]);
			expect(w).toBeGreaterThan(0);
			expect(h).toBeGreaterThan(0);
		});

		test('xmlns is set', () => {
			expect(render('a')).toContain('xmlns="http://www.w3.org/2000/svg"');
		});

		test('contains <defs>', () => {
			const svg = render('a');
			expect(svg).toContain('<defs>');
			expect(svg).toContain('</defs>');
		});

		test('has glow filter', () => {
			const svg = render('a');
			expect(svg).toContain('id="active-glow"');
			expect(svg).toContain('feGaussianBlur');
			expect(svg).toContain('feFlood');
			expect(svg).toContain('feComposite');
			expect(svg).toContain('feMerge');
		});

		test('has arrowhead marker', () => {
			const svg = render('a');
			expect(svg).toContain('id="arrowhead"');
			expect(svg).toContain('markerWidth');
			expect(svg).toContain('markerHeight');
			expect(svg).toContain('orient="auto"');
		});

		test('has entry line starting at x=0', () => {
			expect(render('a')).toMatch(/<line x1="0"/);
		});

		test('has at least 2 lines (entry + exit)', () => {
			const lines = render('a').match(/<line /g);
			expect(lines!.length).toBeGreaterThanOrEqual(2);
		});

		test('longer pattern produces wider SVG', () => {
			const shortW = parseInt(render('a').match(/width="(\d+)"/)![1]);
			const longW = parseInt(render('abcdef').match(/width="(\d+)"/)![1]);
			expect(longW).toBeGreaterThan(shortW);
		});
	});

	// ══════════════════════════════════════════════
	// Node Rendering
	// ══════════════════════════════════════════════

	describe('Node Rendering — Box', () => {
		test('literal has <rect>', () => {
			expect(render('a')).toContain('<rect');
		});

		test('literal has <text>', () => {
			expect(render('a')).toContain('<text');
		});

		test('text content matches label', () => {
			expect(render('a')).toContain('>a</text>');
		});

		test('rect has rounded corners', () => {
			const svg = render('a');
			expect(svg).toMatch(/rx="\d+"/);
			expect(svg).toMatch(/ry="\d+"/);
		});

		test('text is centered', () => {
			expect(render('a')).toContain('text-anchor="middle"');
		});

		test('box uses monospace font', () => {
			expect(render('a')).toContain('font-family="monospace"');
		});

		test('dot label renders as "any char"', () => {
			expect(render('.')).toContain('any char');
		});

		test('special class renders label', () => {
			expect(render('\\d')).toContain('digit');
		});
	});

	describe('Node Rendering — Diamond', () => {
		test('anchor has <polygon>', () => {
			expect(render('^')).toContain('<polygon');
		});

		test('$ anchor text shows $', () => {
			expect(render('$')).toContain('$</text>');
		});

		test('^ anchor text shows ^', () => {
			expect(render('^')).toContain('^</text>');
		});

		test('\\b anchor text', () => {
			expect(render('\\b')).toContain('\\b</text>');
		});
	});

	describe('Node Rendering — Container', () => {
		test('group has labeled rect', () => {
			const svg = render('(a)');
			expect(svg).toContain('Group #1');
		});

		test('named group has name in label', () => {
			expect(render('(?<foo>a)')).toContain('foo');
		});

		test('non-capturing group label', () => {
			expect(render('(?:a)')).toContain('Non-capturing');
		});

		test('container uses sans-serif font', () => {
			expect(render('(a)')).toContain('font-family="sans-serif"');
		});

		test('lookaround has stroke-dasharray', () => {
			expect(render('(?=a)')).toContain('stroke-dasharray=');
		});

		test('lookahead label in SVG', () => {
			expect(render('(?=a)')).toContain('Positive lookahead');
		});

		test('negative lookahead label', () => {
			expect(render('(?!a)')).toContain('Negative lookahead');
		});

		test('lookbehind label', () => {
			expect(render('(?<=a)')).toContain('Positive lookbehind');
		});

		test('container has role="group"', () => {
			expect(render('(a)')).toContain('role="group"');
		});
	});

	describe('Node Rendering — Branch', () => {
		test('alternation has <path> curves', () => {
			expect(render('a|b')).toContain('<path');
		});

		test('branch has multiple path elements', () => {
			const paths = render('a|b').match(/<path /g);
			expect(paths!.length).toBeGreaterThanOrEqual(2);
		});

		test('3-way branch has more paths than 2-way', () => {
			const two = (render('a|b').match(/<path /g) || []).length;
			const three = (render('a|b|c').match(/<path /g) || []).length;
			expect(three).toBeGreaterThan(two);
		});

		test('branch paths use cubic bezier (C)', () => {
			expect(render('a|b')).toMatch(/d="M[^"]*C/);
		});
	});

	describe('Node Rendering — Loop', () => {
		test('loop has back-arrow with marker', () => {
			expect(render('a+')).toContain('marker-end="url(#arrowhead)"');
		});

		test('loop label text in SVG', () => {
			expect(render('a+')).toContain('1+ times');
		});

		test('star loop label', () => {
			expect(render('a*')).toContain('0+ times');
		});

		test('optional loop label', () => {
			expect(render('a?')).toContain('optional');
		});

		test('lazy loop label', () => {
			expect(render('a+?')).toContain('lazy');
		});

		test('bounded loop label', () => {
			expect(render('a{2,5}')).toContain('2 to 5 times');
		});

		test('loop has Q path (quadratic curve)', () => {
			expect(render('a+')).toMatch(/d="M[^"]*Q/);
		});

		test('loop label uses sans-serif font', () => {
			const svg = render('a+');
			const loopLabels = svg.match(/font-family="sans-serif"/g);
			expect(loopLabels!.length).toBeGreaterThan(0);
		});
	});

	describe('Node Rendering — Connector', () => {
		test('connector renders track lines between children', () => {
			const lines = (render('ab').match(/<line /g) || []).length;
			expect(lines).toBeGreaterThanOrEqual(3);
		});

		test('more children means more connector lines', () => {
			const two = (render('ab').match(/<line /g) || []).length;
			const four = (render('abcd').match(/<line /g) || []).length;
			expect(four).toBeGreaterThan(two);
		});
	});

	// ══════════════════════════════════════════════
	// Theme Application
	// ══════════════════════════════════════════════

	describe('Theme — Light', () => {
		test('track color', () => {
			expect(render('a')).toContain(lightTheme.track);
		});

		test('node background', () => {
			expect(render('a')).toContain(lightTheme.nodeBackground);
		});

		test('node border', () => {
			expect(render('a')).toContain(lightTheme.nodeBorder);
		});

		test('node text color', () => {
			expect(render('a')).toContain(lightTheme.nodeText);
		});

		test('active glow color in filter', () => {
			expect(render('a')).toContain(lightTheme.activeGlow);
		});

		test('arrowhead fill uses track color', () => {
			expect(render('a')).toContain(`fill="${lightTheme.track}"`);
		});

		test('group uses first groupColor', () => {
			expect(render('(a)')).toContain(lightTheme.groupColors[0]);
		});

		test('second group uses second groupColor', () => {
			expect(render('(a)(b)')).toContain(lightTheme.groupColors[1]);
		});

		test('container fill', () => {
			expect(render('(a)')).toContain(lightTheme.containerFill);
		});

		test('non-capturing group uses containerBorder', () => {
			expect(render('(?:a)')).toContain(lightTheme.containerBorder);
		});
	});

	describe('Theme — Dark', () => {
		test('track color', () => {
			expect(render('a', darkTheme)).toContain(darkTheme.track);
		});

		test('node background', () => {
			expect(render('a', darkTheme)).toContain(darkTheme.nodeBackground);
		});

		test('node text color', () => {
			expect(render('a', darkTheme)).toContain(darkTheme.nodeText);
		});

		test('node border', () => {
			expect(render('a', darkTheme)).toContain(darkTheme.nodeBorder);
		});

		test('arrowhead fill uses dark track color', () => {
			expect(render('a', darkTheme)).toContain(`fill="${darkTheme.track}"`);
		});

		test('dark group color', () => {
			expect(render('(a)', darkTheme)).toContain(darkTheme.groupColors[0]);
		});

		test('dark container fill', () => {
			expect(render('(a)', darkTheme)).toContain(darkTheme.containerFill);
		});

		test('dark active glow', () => {
			expect(render('a', darkTheme)).toContain(darkTheme.activeGlow);
		});
	});

	// ══════════════════════════════════════════════
	// Accessibility
	// ══════════════════════════════════════════════

	describe('Accessibility', () => {
		test('data-ast-id on box elements', () => {
			expect(render('a')).toContain('data-ast-id=');
		});

		test('role="img" on box', () => {
			expect(render('a')).toContain('role="img"');
		});

		test('aria-label on box', () => {
			expect(render('a')).toContain('aria-label=');
		});

		test('role="group" on container', () => {
			expect(render('(a)')).toContain('role="group"');
		});

		test('aria-label on container', () => {
			expect(render('(a)')).toContain('aria-label="Group #1"');
		});

		test('diamond has role and aria-label', () => {
			const svg = render('^');
			expect(svg).toContain('role="img"');
			expect(svg).toContain('aria-label=');
		});

		test('data-ast-id on loop group', () => {
			const ids = render('a+').match(/data-ast-id="[^"]+"/g);
			expect(ids!.length).toBeGreaterThanOrEqual(2);
		});

		test('data-ast-id on branch group', () => {
			const ids = render('a|b').match(/data-ast-id="[^"]+"/g);
			expect(ids!.length).toBeGreaterThanOrEqual(3);
		});

		test('distinct ast-ids on different elements', () => {
			const matches = render('(a)b').match(/data-ast-id="([^"]+)"/g);
			const ids = matches!.map(m => m.match(/"([^"]+)"/)![1]).filter(id => id !== '');
			expect(ids.length).toBeGreaterThan(0);
		});

		test('aria-label is XML-safe', () => {
			expect(render('[a-z]')).not.toMatch(/aria-label="[^"]*[<>&][^"]*"/);
		});

		test('lookaround aria-label', () => {
			expect(render('(?=x)')).toContain('aria-label="Positive lookahead"');
		});

		test('named group aria-label', () => {
			const svg = render('(?<name>a)');
			expect(svg).toMatch(/aria-label="[^"]*name[^"]*"/);
		});
	});

	// ══════════════════════════════════════════════
	// XML Safety
	// ══════════════════════════════════════════════

	describe('XML Safety', () => {
		test('< escaped as &lt;', () => {
			const ast = parse('a', 'js');
			const l = computeLayout(ast.nodes);
			if (l.children?.[0]) l.children[0].label = 'a<b';
			const svg = renderToSVG(l, lightTheme);
			expect(svg).toContain('&lt;');
		});

		test('> escaped as &gt;', () => {
			const ast = parse('a', 'js');
			const l = computeLayout(ast.nodes);
			if (l.children?.[0]) l.children[0].label = 'a>b';
			const svg = renderToSVG(l, lightTheme);
			expect(svg).toContain('&gt;');
		});

		test('& escaped as &amp;', () => {
			const ast = parse('a', 'js');
			const l = computeLayout(ast.nodes);
			if (l.children?.[0]) l.children[0].label = 'a&b';
			const svg = renderToSVG(l, lightTheme);
			expect(svg).toContain('&amp;');
		});

		test('" escaped as &quot;', () => {
			const ast = parse('a', 'js');
			const l = computeLayout(ast.nodes);
			if (l.children?.[0]) l.children[0].label = 'a"b';
			const svg = renderToSVG(l, lightTheme);
			expect(svg).toContain('&quot;');
		});

		test('unicode chars preserved', () => {
			const ast = parse('a', 'js');
			const l = computeLayout(ast.nodes);
			if (l.children?.[0]) l.children[0].label = 'éèê';
			const svg = renderToSVG(l, lightTheme);
			expect(svg).toContain('éèê');
		});

		test('special regex chars in labels are safe', () => {
			const svg = render('\\d');
			expect(svg).toContain('</text>');
			expect(svg).toContain('</svg>');
		});

		test('anchor chars are safe', () => {
			const svg = render('^$');
			expect(svg).toMatch(/<\/svg>$/);
		});

		test('char class label is safe', () => {
			const svg = render('[a-z]');
			expect(svg).toContain('</svg>');
		});

		test('backslash-b is safe', () => {
			const svg = render('\\b');
			expect(svg).toContain('\\b');
			expect(svg).toContain('</svg>');
		});

		test('negated char class label is safe', () => {
			const svg = render('[^abc]');
			expect(svg).toContain('</svg>');
		});

		test('multiple special chars in one label', () => {
			const ast = parse('a', 'js');
			const l = computeLayout(ast.nodes);
			if (l.children?.[0]) l.children[0].label = '<a>&"b"';
			const svg = renderToSVG(l, lightTheme);
			expect(svg).toContain('&lt;');
			expect(svg).toContain('&gt;');
			expect(svg).toContain('&amp;');
			expect(svg).toContain('&quot;');
		});
	});

	// ══════════════════════════════════════════════
	// Complex Pattern Rendering
	// ══════════════════════════════════════════════

	describe('Complex Patterns', () => {
		test('email pattern renders', () => {
			expect(() => render('[a-z]+@[a-z]+\\.[a-z]+')).not.toThrow();
		});

		test('password pattern renders', () => {
			expect(() => render('(?=.*[A-Z])(?=.*\\d).{8,}')).not.toThrow();
		});

		test('URL pattern renders', () => {
			expect(() => render('https?://[a-z]+\\.[a-z]{2,}')).not.toThrow();
		});

		test('deeply nested pattern renders', () => {
			expect(() => render('(((a|b)+(c|d)*))')).not.toThrow();
		});

		test('complex pattern produces valid SVG', () => {
			const svg = render('^(a|b)+[c-f]\\d{2,4}$');
			expect(svg).toMatch(/^<svg/);
			expect(svg).toMatch(/<\/svg>$/);
		});

		test('complex SVG contains rect, text, path', () => {
			const svg = render('^(a|b)+[c-f]\\d{2,4}$');
			expect(svg).toContain('<rect');
			expect(svg).toContain('<text');
			expect(svg).toContain('<path');
		});

		test('complex SVG contains polygon for anchors', () => {
			const svg = render('^abc$');
			expect(svg).toContain('<polygon');
		});

		test('IP address pattern renders', () => {
			expect(() => render('\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}')).not.toThrow();
		});

		test('backreference pattern renders', () => {
			const svg = render('(a)\\1');
			expect(svg).toContain('</svg>');
		});

		test('multiple lookaheads render', () => {
			const svg = render('(?=a)(?!b)(?<=c)');
			expect(svg).toContain('</svg>');
		});
	});

	// ══════════════════════════════════════════════
	// Node Combinations
	// ══════════════════════════════════════════════

	describe('Node Combinations', () => {
		test('loop inside branch', () => {
			const svg = render('a+|b*');
			expect(svg).toContain('<path');
			expect(svg).toContain('marker-end');
		});

		test('branch inside group', () => {
			const svg = render('(a|b)');
			expect(svg).toContain('Group #1');
			expect(svg).toContain('<path');
		});

		test('loop inside group', () => {
			const svg = render('(a+)');
			expect(svg).toContain('Group #1');
			expect(svg).toContain('marker-end');
		});

		test('diamond with box sequence', () => {
			const svg = render('^abc$');
			expect(svg).toContain('<polygon');
			expect(svg).toContain('<rect');
		});

		test('group with loop and branch', () => {
			const svg = render('(a+|b)');
			expect(svg).toContain('Group #1');
			expect(svg).toContain('<path');
			expect(svg).toContain('marker-end');
		});

		test('nested groups', () => {
			const svg = render('((a))');
			const groupLabels = svg.match(/Group #\d/g);
			expect(groupLabels!.length).toBeGreaterThanOrEqual(2);
		});

		test('lookaround with quantifier inside', () => {
			const svg = render('(?=a+)');
			expect(svg).toContain('Positive lookahead');
			expect(svg).toContain('marker-end');
		});

		test('multiple different node types in one render', () => {
			const svg = render('^(a|b)+\\d[c-f]?$');
			expect(svg).toContain('<polygon');
			expect(svg).toContain('<path');
			expect(svg).toContain('marker-end');
			expect(svg).toContain('Group #1');
			expect(svg).toContain('digit');
		});
	});
});
