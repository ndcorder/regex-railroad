# regex-railroad - LLM Build Prompt

You are building **regex-railroad**, a Svelte web app that visualizes regular expressions as interactive railroad diagrams with a step-through debugger. This prompt contains everything needed to build the complete application.

---

## Tech Stack

| Layer           | Technology                                              |
| --------------- | ------------------------------------------------------- |
| Framework       | SvelteKit 2.x with Svelte 5 (runes)                     |
| Styling         | Tailwind CSS 4                                          |
| Language        | TypeScript (strict mode)                                |
| Diagram         | Custom SVG generation (no external diagramming library) |
| Build           | Vite (via SvelteKit)                                    |
| Adapter         | `@sveltejs/adapter-static` for static site deployment   |
| Testing         | Vitest (unit), Playwright (e2e)                         |
| Linting         | ESLint + Prettier + eslint-plugin-svelte                |
| Package Manager | pnpm                                                    |

No runtime server dependencies. No database. No authentication. Everything runs client-side.

---

## Project Structure

```
regex-railroad/
├── src/
│   ├── lib/
│   │   ├── parser/
│   │   │   ├── lexer.ts            # Regex tokenizer
│   │   │   ├── parser.ts           # Recursive descent parser → AST
│   │   │   ├── ast.ts              # AST node type definitions
│   │   │   └── flavors.ts          # Flavor-specific syntax tables (JS/Python/PCRE)
│   │   ├── diagram/
│   │   │   ├── layout.ts           # AST → positioned layout nodes
│   │   │   ├── render.ts           # Layout nodes → SVG elements
│   │   │   ├── themes.ts           # Color schemes for light/dark mode
│   │   │   └── interaction.ts      # Hover, click, zoom, pan handlers
│   │   ├── engine/
│   │   │   ├── simulator.ts        # NFA-based step-through engine
│   │   │   ├── steps.ts            # DebugStep type and step recorder
│   │   │   └── backtrack-detect.ts # Static analysis for catastrophic backtracking
│   │   ├── explain/
│   │   │   └── explainer.ts        # AST → plain English descriptions
│   │   ├── sharing/
│   │   │   └── url.ts              # Encode/decode state to/from URL hash
│   │   ├── library/
│   │   │   └── patterns.ts         # Common regex patterns collection
│   │   ├── copy/
│   │   │   └── escape.ts           # Language-specific escaping for copy
│   │   └── utils/
│   │       ├── colors.ts           # Group color palette generation
│   │       └── debounce.ts         # Debounce utility
│   ├── components/
│   │   ├── RegexInput.svelte       # Regex input with syntax highlighting
│   │   ├── TestStringInput.svelte  # Test string input
│   │   ├── RailroadDiagram.svelte  # SVG diagram with zoom/pan
│   │   ├── Debugger.svelte         # Step-through controls and playback
│   │   ├── ExplanationPanel.svelte # Plain English breakdown
│   │   ├── GroupsTable.svelte      # Match groups display
│   │   ├── LibrarySidebar.svelte   # Common patterns browser
│   │   ├── FlavorSelector.svelte   # JS/Python/PCRE dropdown
│   │   ├── FlagToggles.svelte      # Regex flag checkboxes
│   │   ├── CopyButton.svelte       # Copy-with-escaping dropdown
│   │   ├── ShareButton.svelte      # Share URL button
│   │   ├── ThemeToggle.svelte      # Dark/light mode switch
│   │   ├── BacktrackWarning.svelte # Warning banners
│   │   └── Header.svelte           # Top bar with logo and controls
│   ├── routes/
│   │   ├── +page.svelte            # Main (and only) page
│   │   └── +layout.svelte          # Root layout (theme provider)
│   ├── app.css                     # Tailwind imports + CSS custom properties
│   └── app.html                    # HTML shell
├── static/
│   └── favicon.svg
├── tests/
│   ├── unit/
│   │   ├── parser.test.ts
│   │   ├── simulator.test.ts
│   │   ├── explainer.test.ts
│   │   ├── backtrack-detect.test.ts
│   │   ├── escape.test.ts
│   │   └── url.test.ts
│   └── e2e/
│       ├── basic-flow.test.ts
│       └── debugger.test.ts
├── svelte.config.js
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

---

## Regex Parsing Approach

### AST Node Types

Define the following AST node types in `src/lib/parser/ast.ts`:

```typescript
type ASTNode =
	| LiteralNode // Single character or escaped character
	| DotNode // . (any character)
	| CharClassNode // [...] character class
	| AnchorNode // ^, $, \b, \B
	| GroupNode // (...) capturing, (?:...) non-capturing, (?<name>...) named
	| AlternationNode // a|b
	| QuantifierNode // *, +, ?, {n}, {n,}, {n,m} — wraps another node
	| LookaroundNode // (?=...), (?!...), (?<=...), (?<!...)
	| BackreferenceNode // \1, \k<name>
	| UnicodePropertyNode // \p{...}, \P{...}
	| SpecialClassNode; // \d, \w, \s and their negations

interface BaseNode {
	id: string; // Unique ID for linking diagram ↔ explanation ↔ debugger
	type: string;
	start: number; // Start index in regex string
	end: number; // End index in regex string
	raw: string; // Original regex fragment
}

interface LiteralNode extends BaseNode {
	type: 'literal';
	char: string;
	escaped: boolean; // Was this written as an escape sequence?
}

interface CharClassNode extends BaseNode {
	type: 'charClass';
	negated: boolean;
	members: Array<
		| { type: 'literal'; char: string }
		| { type: 'range'; from: string; to: string }
		| { type: 'class'; name: string } // \d, \w, etc. inside [...]
	>;
}

interface GroupNode extends BaseNode {
	type: 'group';
	kind: 'capturing' | 'nonCapturing' | 'named';
	name?: string; // For named groups
	number?: number; // Capture group number
	children: ASTNode[];
}

interface QuantifierNode extends BaseNode {
	type: 'quantifier';
	min: number;
	max: number | null; // null = unbounded
	greedy: boolean;
	possessive: boolean; // PCRE only
	child: ASTNode;
}

interface AlternationNode extends BaseNode {
	type: 'alternation';
	alternatives: ASTNode[][];
}

interface LookaroundNode extends BaseNode {
	type: 'lookaround';
	direction: 'ahead' | 'behind';
	positive: boolean;
	children: ASTNode[];
}

interface AnchorNode extends BaseNode {
	type: 'anchor';
	kind: 'start' | 'end' | 'wordBoundary' | 'nonWordBoundary';
}

interface BackreferenceNode extends BaseNode {
	type: 'backreference';
	ref: number | string; // Group number or name
}
```

### Parser Design

Implement a **recursive descent parser** in `src/lib/parser/parser.ts`:

1. **Lexer** (`lexer.ts`): Scans the regex string and emits tokens: `LITERAL`, `DOT`, `PIPE`, `LPAREN`, `RPAREN`, `LBRACKET`, `RBRACKET`, `QUANTIFIER`, `ANCHOR`, `ESCAPE_SEQUENCE`, `GROUP_MODIFIER` (for `?:`, `?=`, `?<name>`, etc.)
2. **Parser** (`parser.ts`): Consumes tokens and builds the AST using standard regex grammar precedence:
   - `parseAlternation()` — lowest precedence
   - `parseConcatenation()` — sequence of terms
   - `parseQuantified()` — term with optional quantifier
   - `parseAtom()` — literal, dot, group, character class, anchor, escape

Flavor differences (`flavors.ts`):

- JS: `(?<name>...)` named groups, `\p{Script=Latin}` unicode properties
- Python: `(?P<name>...)` named groups, `(?P=name)` backreferences, `(?aiLmsux)` inline flags
- PCRE: all of the above plus possessive quantifiers `++`, atomic groups `(?>...)`, recursive `(?R)`, conditionals `(?(id)yes|no)`, `\K` match reset

The parser accepts a `flavor` parameter and adjusts its grammar rules accordingly.

### Error Recovery

When a parse error is encountered:

- Record the error position and message
- Attempt to continue parsing the rest of the pattern (skip the problematic token)
- Return a partial AST + error list so the diagram can still render the valid portions

---

## Railroad Diagram Rendering

### Layout Algorithm (`src/lib/diagram/layout.ts`)

Convert AST to positioned layout nodes using a box model:

```typescript
interface LayoutNode {
	astNodeId: string;
	x: number;
	y: number;
	width: number;
	height: number;
	type: 'box' | 'branch' | 'loop' | 'container' | 'diamond' | 'connector';
	label?: string;
	children?: LayoutNode[];
	style?: Record<string, string>;
}
```

Layout rules:

- **Concatenation**: Lay out children left to right, connected by horizontal lines. Total width = sum of child widths + gaps. Height = max child height.
- **Alternation**: Stack alternatives vertically with branching lines from a common entry/exit point. Width = max alternative width + branch margin. Height = sum of alternative heights + gaps.
- **Quantifier (loop)**: Child box with a loop-back arrow underneath. For `?` (0 or 1): bypass path above, match path through the box. For `*`/`+`: loop arrow below the box. Annotate with `{min, max}`.
- **Group**: Container rectangle around the children's layout. Add label (group number/name) at top-left corner.
- **Lookaround**: Dashed container rectangle. Label with direction/polarity.
- **Anchor**: Diamond shape, smaller than regular boxes.

Padding and spacing constants:

- Node horizontal padding: 12px
- Node vertical padding: 8px
- Inter-node gap: 16px
- Branch vertical gap: 12px
- Container padding: 20px
- Track line thickness: 2px
- Corner radius: 8px

### SVG Rendering (`src/lib/diagram/render.ts`)

Convert `LayoutNode` tree into SVG elements:

```typescript
function renderToSVG(layout: LayoutNode, theme: Theme): SVGSVGElement;
```

SVG structure:

- `<svg>` root with computed `viewBox`
- Railroad tracks: `<path>` elements with rounded corners at turns
- Node boxes: `<rect>` with `rx`/`ry` for rounding + `<text>` label
- Containers (groups): `<rect>` with different stroke style + corner label
- Diamonds (anchors): `<polygon>` rotated 45deg
- Loop arrows: `<path>` with arrowhead marker
- Use `<g>` groups with `data-ast-id` attributes for interaction binding
- Entry/exit lines extend 20px beyond the first/last node for visual clarity (the "railroad tracks" leading in/out)

### Interaction (`src/lib/diagram/interaction.ts`)

- **Pan**: Track mouse drag on the SVG container; translate the viewBox
- **Zoom**: Mouse wheel adjusts viewBox dimensions (clamped to 25%-400%)
- **Hover**: `mouseenter`/`mouseleave` on `<g data-ast-id>` nodes → dispatch custom event with `astNodeId`
- **Click**: `click` on node groups → dispatch selection event
- Touch support: pinch-to-zoom via pointer events

### Theming (`src/lib/diagram/themes.ts`)

```typescript
interface Theme {
	track: string; // Railroad line color
	nodeBackground: string; // Default node fill
	nodeBorder: string; // Node stroke
	nodeText: string; // Text color
	containerBorder: string; // Group/lookaround stroke
	containerFill: string; // Group background (semi-transparent)
	activeGlow: string; // Debugger active node highlight
	tracePath: string; // Debugger trace line color
	errorHighlight: string; // Error state color
	groupColors: string[]; // 12 distinct colors for capture groups
}
```

Provide `lightTheme` and `darkTheme` objects.

---

## Step-Through Engine

### NFA Simulator (`src/lib/engine/simulator.ts`)

The simulator walks the AST and the test string simultaneously, recording every decision point.

```typescript
function simulate(ast: ASTNode[], input: string, flags: RegexFlags): SimulationResult;

interface SimulationResult {
	matched: boolean;
	matchSpan: { start: number; end: number } | null;
	groups: Map<number | string, { start: number; end: number; value: string }>;
	steps: DebugStep[];
	truncated: boolean; // true if step limit was hit
}

interface DebugStep {
	stepIndex: number;
	patternPosition: { start: number; end: number };
	stringPosition: { start: number; end: number };
	action:
		| 'match'
		| 'fail'
		| 'backtrack'
		| 'branch'
		| 'anchor-check'
		| 'lookaround-enter'
		| 'lookaround-exit';
	astNodeId: string;
	captureState: Map<number | string, { start: number; end: number; value: string } | null>;
	description: string;
}
```

Implementation approach:

1. Recursive walk of the AST with explicit backtracking stack
2. At each node, push a "checkpoint" onto the stack before trying a match
3. On failure, pop the stack and try the next alternative
4. Record a `DebugStep` for every match attempt, branch, and backtrack
5. For quantifiers, handle greedy vs lazy ordering of try-match vs skip
6. For lookaround, save and restore string position
7. Step limit: default 10,000 steps; configurable

### Backtracking Detector (`src/lib/engine/backtrack-detect.ts`)

Static analysis on the AST (no test string needed):

```typescript
function analyzeBacktracking(ast: ASTNode[]): BacktrackAnalysis;

interface BacktrackAnalysis {
	level: 'safe' | 'info' | 'warning' | 'danger';
	issues: Array<{
		astNodeId: string;
		description: string;
		severity: 'info' | 'warning' | 'danger';
	}>;
}
```

Detection heuristics:

- **Nested quantifiers**: A quantifier whose child contains another quantifier where both can match the same characters → danger
- **Overlapping alternation under quantifier**: `(a|ab)+` where alternatives share a prefix → warning
- **Star of optional**: `(a?)*` or `(a*)*` → danger
- **Unbounded quantifier on group with alternation containing empty match possibility** → warning

---

## Explanation Generator (`src/lib/explain/explainer.ts`)

```typescript
function explain(ast: ASTNode[]): ExplanationEntry[];

interface ExplanationEntry {
	astNodeId: string;
	fragment: string; // The regex text for this node
	description: string; // Plain English
	groupInfo?: { number: number; name?: string };
	depth: number; // Nesting level for indentation
}
```

Example outputs:

- `\d{2,4}` → "Match a digit (0-9), between 2 and 4 times (greedy)"
- `(?:https?://)` → "Non-capturing group containing:"
- `(?=.*\d)` → "Positive lookahead: assert that what follows matches..."
- `[^a-zA-Z]` → "Match any character NOT in: 'a' to 'z', 'A' to 'Z'"
- `\b` → "Assert position at a word boundary"

---

## URL Sharing (`src/lib/sharing/url.ts`)

```typescript
function encodeState(state: AppState): string; // Returns hash string
function decodeState(hash: string): AppState | null;

interface AppState {
	regex: string;
	testString: string;
	flavor: 'js' | 'python' | 'pcre';
	flags: string;
}
```

Format: `#r=<base64url(regex)>&t=<base64url(testString)>&f=<flavor>&fl=<flags>`

Use `btoa`/`atob` with URI-safe base64 (replace `+`→`-`, `/`→`_`, strip `=` padding).

Read the hash on page load in `+page.svelte`'s `onMount`. Update hash on every state change using `history.replaceState`.

---

## Copy with Escaping (`src/lib/copy/escape.ts`)

```typescript
function escapeForLanguage(regex: string, flags: string, language: Language): string;

type Language = 'javascript' | 'python' | 'java' | 'go' | 'rust' | 'csharp' | 'php';
```

Escaping rules per language:

- **JavaScript**: `/${pattern}/${flags}` — no extra escaping needed (it's the native format)
- **Python**: `r'${pattern}'` — if pattern contains `'`, use `r"${pattern}"`; if both, use `r'''${pattern}'''`
- **Java**: `"${pattern.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"` — double all backslashes, escape quotes
- **Go**: Prefer raw string `` `${pattern}` `` if no backticks; else `"${escaped}"` with doubled backslashes
- **Rust**: Determine needed `#` count, use `r${"#".repeat(n)}"${pattern}"${"#".repeat(n)}`
- **C#**: `@"${pattern.replace(/"/g, '""')}"` — verbatim string, double quotes only
- **PHP**: `'/${pattern}/${flags}'` — escape single quotes in pattern

---

## Common Patterns Library (`src/lib/library/patterns.ts`)

```typescript
interface RegexPattern {
	id: string;
	name: string;
	category: string;
	pattern: string;
	flags: string;
	flavor: 'js' | 'python' | 'pcre';
	description: string;
	examples: { input: string; matches: boolean }[];
}

const patterns: RegexPattern[] = [
	/* ... */
];
```

Include at minimum 20 patterns across these categories: Email, URL, IP Address, Date, Phone Number, Numbers, Web/HTML, Security/Passwords.

---

## Key Component Implementation Notes

### `RegexInput.svelte`

- Use a `<div contenteditable>` or `<textarea>` overlay approach for syntax highlighting within the input
- Simpler approach: `<textarea>` with a transparent foreground and a `<pre>` underneath that shows the highlighted version
- Highlight matched groups with background colors matching the group palette
- Show red squiggly underline for parse errors
- On input, debounce 150ms, then re-parse and propagate new AST via Svelte store

### `RailroadDiagram.svelte`

- Reactive: re-render SVG whenever the AST store changes
- Bind SVG to container div; handle pointer events for pan/zoom
- During debug playback, overlay a `<path>` element tracing the execution path through the diagram
- Active node: add CSS class `.active` that applies a glow filter via SVG `<filter>`

### `Debugger.svelte`

- Stores: `currentStepIndex` (writable), `steps` (derived from simulation), `isPlaying` (writable)
- Play: `setInterval` that increments `currentStepIndex` at the configured speed
- Step forward/back: increment/decrement `currentStepIndex` with bounds checking
- Expose `currentStep` as a derived store; other components subscribe to it for synchronized highlighting

### State Management

Use Svelte 5 runes (`$state`, `$derived`, `$effect`) for reactive state:

```typescript
// src/lib/stores.svelte.ts
let regex = $state('');
let testString = $state('');
let flavor = $state<'js' | 'python' | 'pcre'>('js');
let flags = $state('g');

let ast = $derived(parseRegex(regex, flavor));
let explanation = $derived(explain(ast.nodes));
let backtrackAnalysis = $derived(analyzeBacktracking(ast.nodes));
let simulation = $derived(testString ? simulate(ast.nodes, testString, parseFlags(flags)) : null);
let currentStepIndex = $state(0);
let currentStep = $derived(simulation?.steps[currentStepIndex] ?? null);
```

---

## Test Cases

### Parser Tests (`tests/unit/parser.test.ts`)

```typescript
// Literals
test('parses simple string', () => {
	const ast = parse('abc', 'js');
	expect(ast.nodes).toHaveLength(3);
	expect(ast.nodes[0]).toMatchObject({ type: 'literal', char: 'a' });
});

// Character classes
test('parses character class with range', () => {
	const ast = parse('[a-z0-9]', 'js');
	expect(ast.nodes[0]).toMatchObject({
		type: 'charClass',
		negated: false,
		members: [
			{ type: 'range', from: 'a', to: 'z' },
			{ type: 'range', from: '0', to: '9' }
		]
	});
});

// Negated character class
test('parses negated character class', () => {
	const ast = parse('[^abc]', 'js');
	expect(ast.nodes[0]).toMatchObject({ type: 'charClass', negated: true });
});

// Groups
test('parses capturing group', () => {
	const ast = parse('(abc)', 'js');
	expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'capturing', number: 1 });
});

test('parses named group (JS flavor)', () => {
	const ast = parse('(?<year>\\d{4})', 'js');
	expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'year' });
});

test('parses named group (Python flavor)', () => {
	const ast = parse('(?P<year>\\d{4})', 'python');
	expect(ast.nodes[0]).toMatchObject({ type: 'group', kind: 'named', name: 'year' });
});

// Quantifiers
test('parses greedy quantifier', () => {
	const ast = parse('a{2,5}', 'js');
	expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 2, max: 5, greedy: true });
});

test('parses lazy quantifier', () => {
	const ast = parse('a+?', 'js');
	expect(ast.nodes[0]).toMatchObject({ type: 'quantifier', min: 1, max: null, greedy: false });
});

// Alternation
test('parses alternation', () => {
	const ast = parse('cat|dog', 'js');
	expect(ast.nodes[0]).toMatchObject({ type: 'alternation', alternatives: expect.any(Array) });
	expect(ast.nodes[0].alternatives).toHaveLength(2);
});

// Lookaround
test('parses positive lookahead', () => {
	const ast = parse('(?=abc)', 'js');
	expect(ast.nodes[0]).toMatchObject({ type: 'lookaround', direction: 'ahead', positive: true });
});

// Anchors
test('parses anchors', () => {
	const ast = parse('^abc$', 'js');
	expect(ast.nodes[0]).toMatchObject({ type: 'anchor', kind: 'start' });
	expect(ast.nodes[ast.nodes.length - 1]).toMatchObject({ type: 'anchor', kind: 'end' });
});

// Error handling
test('reports error for unmatched parenthesis', () => {
	const ast = parse('(abc', 'js');
	expect(ast.errors).toHaveLength(1);
	expect(ast.errors[0].message).toContain('unmatched');
});

// Complex pattern
test('parses email-like pattern', () => {
	const ast = parse('[\\w.+-]+@[\\w-]+\\.[a-zA-Z]{2,}', 'js');
	expect(ast.errors).toHaveLength(0);
	// Verify structure: quantified charclass, literal @, quantified charclass, escaped dot, quantified charclass
});
```

### Simulator Tests (`tests/unit/simulator.test.ts`)

```typescript
test('matches simple literal', () => {
	const ast = parse('abc', 'js');
	const result = simulate(ast.nodes, 'xabcy', { global: false });
	expect(result.matched).toBe(true);
	expect(result.matchSpan).toEqual({ start: 1, end: 4 });
});

test('captures groups', () => {
	const ast = parse('(\\d{4})-(\\d{2})-(\\d{2})', 'js');
	const result = simulate(ast.nodes, '2024-01-15', {});
	expect(result.groups.get(1)?.value).toBe('2024');
	expect(result.groups.get(2)?.value).toBe('01');
	expect(result.groups.get(3)?.value).toBe('15');
});

test('handles alternation', () => {
	const ast = parse('cat|dog', 'js');
	const result = simulate(ast.nodes, 'I have a dog', {});
	expect(result.matched).toBe(true);
	expect(result.matchSpan).toEqual({ start: 9, end: 12 });
});

test('handles greedy vs lazy quantifier', () => {
	const astGreedy = parse('".*"', 'js');
	const astLazy = parse('".*?"', 'js');
	const input = '"hello" "world"';

	const greedyResult = simulate(astGreedy.nodes, input, {});
	expect(greedyResult.matchSpan).toEqual({ start: 0, end: 15 });

	const lazyResult = simulate(astLazy.nodes, input, {});
	expect(lazyResult.matchSpan).toEqual({ start: 0, end: 7 });
});

test('handles backtracking', () => {
	const ast = parse('a+ab', 'js');
	const result = simulate(ast.nodes, 'aaab', {});
	expect(result.matched).toBe(true);
	expect(result.steps.some((s) => s.action === 'backtrack')).toBe(true);
});

test('respects step limit', () => {
	const ast = parse('(a+)+b', 'js');
	const result = simulate(ast.nodes, 'aaaaaaaaaaaaaaaaac', {}, 1000);
	expect(result.truncated).toBe(true);
});

test('handles lookahead', () => {
	const ast = parse('\\d+(?= dollars)', 'js');
	const result = simulate(ast.nodes, 'I have 100 dollars', {});
	expect(result.matched).toBe(true);
	expect(result.matchSpan).toEqual({ start: 7, end: 10 });
});

test('handles word boundary', () => {
	const ast = parse('\\bcat\\b', 'js');
	const result1 = simulate(ast.nodes, 'the cat sat', {});
	expect(result1.matched).toBe(true);
	const result2 = simulate(ast.nodes, 'concatenate', {});
	expect(result2.matched).toBe(false);
});

test('records debug steps with descriptions', () => {
	const ast = parse('ab', 'js');
	const result = simulate(ast.nodes, 'ab', {});
	expect(result.steps.length).toBeGreaterThan(0);
	expect(result.steps[0].description).toBeTruthy();
	expect(result.steps[0].astNodeId).toBeTruthy();
});
```

### Backtracking Detector Tests (`tests/unit/backtrack-detect.test.ts`)

```typescript
test('detects nested quantifiers as danger', () => {
	const ast = parse('(a+)+', 'js');
	const analysis = analyzeBacktracking(ast.nodes);
	expect(analysis.level).toBe('danger');
});

test('detects star-of-star as danger', () => {
	const ast = parse('(a*)*', 'js');
	const analysis = analyzeBacktracking(ast.nodes);
	expect(analysis.level).toBe('danger');
});

test('safe pattern reports safe', () => {
	const ast = parse('[a-z]+@[a-z]+', 'js');
	const analysis = analyzeBacktracking(ast.nodes);
	expect(analysis.level).toBe('safe');
});

test('overlapping alternation under quantifier is warning', () => {
	const ast = parse('(a|ab)+', 'js');
	const analysis = analyzeBacktracking(ast.nodes);
	expect(['warning', 'danger']).toContain(analysis.level);
});
```

### Explainer Tests (`tests/unit/explainer.test.ts`)

```typescript
test('explains literal characters', () => {
	const ast = parse('abc', 'js');
	const entries = explain(ast.nodes);
	expect(entries[0].description).toContain('a');
});

test('explains quantifier with greediness', () => {
	const ast = parse('a+?', 'js');
	const entries = explain(ast.nodes);
	const qEntry = entries.find((e) => e.fragment.includes('+?'));
	expect(qEntry?.description).toContain('lazy');
});

test('explains character class', () => {
	const ast = parse('[a-z]', 'js');
	const entries = explain(ast.nodes);
	expect(entries[0].description).toContain("'a' to 'z'");
});

test('explains named group', () => {
	const ast = parse('(?<year>\\d{4})', 'js');
	const entries = explain(ast.nodes);
	const groupEntry = entries.find((e) => e.groupInfo);
	expect(groupEntry?.description).toContain('year');
});
```

### Escape Tests (`tests/unit/escape.test.ts`)

```typescript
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
```

### URL Encoding Tests (`tests/unit/url.test.ts`)

```typescript
test('round-trips state through URL encoding', () => {
	const state = { regex: '\\d{2,4}', testString: 'hello 2024', flavor: 'js' as const, flags: 'gi' };
	const hash = encodeState(state);
	const decoded = decodeState(hash);
	expect(decoded).toEqual(state);
});

test('handles special characters in regex', () => {
	const state = {
		regex: '[a-z]+@[a-z]+\\.com',
		testString: 'test@example.com',
		flavor: 'js' as const,
		flags: ''
	};
	const hash = encodeState(state);
	const decoded = decodeState(hash);
	expect(decoded).toEqual(state);
});

test('returns null for invalid hash', () => {
	expect(decodeState('#invalid=garbage')).toBeNull();
});
```

### E2E Tests (`tests/e2e/basic-flow.test.ts`)

```typescript
import { test, expect } from '@playwright/test';

test('renders railroad diagram for simple regex', async ({ page }) => {
	await page.goto('/');
	await page.fill('[data-testid="regex-input"]', 'abc');
	await expect(page.locator('svg [data-ast-id]')).toHaveCount(3);
});

test('shows explanation panel', async ({ page }) => {
	await page.goto('/');
	await page.fill('[data-testid="regex-input"]', '\\d+');
	await expect(page.locator('[data-testid="explanation-panel"]')).toContainText('digit');
});

test('highlights matches in test string', async ({ page }) => {
	await page.goto('/');
	await page.fill('[data-testid="regex-input"]', '\\d+');
	await page.fill('[data-testid="test-input"]', 'abc 123 def');
	await expect(page.locator('[data-testid="match-highlight"]')).toBeVisible();
});

test('loads state from URL hash', async ({ page }) => {
	// Pre-encode a known state
	const hash = '#r=XGQr&t=MTIz&f=js&fl=g';
	await page.goto('/' + hash);
	await expect(page.locator('[data-testid="regex-input"]')).toHaveValue('\\d+');
});

test('toggles dark mode', async ({ page }) => {
	await page.goto('/');
	await page.click('[data-testid="theme-toggle"]');
	await expect(page.locator('html')).toHaveClass(/dark/);
});

test('copies regex for Python', async ({ page }) => {
	await page.goto('/');
	await page.fill('[data-testid="regex-input"]', '\\d+');
	await page.click('[data-testid="copy-button"]');
	await page.click('text=Python');
	// Verify clipboard content (requires clipboard permissions in test config)
});
```

### E2E Debugger Tests (`tests/e2e/debugger.test.ts`)

```typescript
test('step-through debugger advances correctly', async ({ page }) => {
	await page.goto('/');
	await page.fill('[data-testid="regex-input"]', 'ab');
	await page.fill('[data-testid="test-input"]', 'ab');
	await page.click('[data-testid="step-forward"]');
	await expect(page.locator('[data-testid="step-counter"]')).toContainText('Step 1');
	await page.click('[data-testid="step-forward"]');
	await expect(page.locator('[data-testid="step-counter"]')).toContainText('Step 2');
});

test('debugger shows backtracking', async ({ page }) => {
	await page.goto('/');
	await page.fill('[data-testid="regex-input"]', 'a+ab');
	await page.fill('[data-testid="test-input"]', 'aaab');
	// Play through all steps
	await page.click('[data-testid="play-button"]');
	// Wait for completion
	await expect(page.locator('[data-testid="debugger-status"]')).toContainText('Match found');
});
```

---

## Deployment

### Static Build

```bash
pnpm build
```

This produces a `build/` directory with static HTML, CSS, and JS files.

### SvelteKit Config (`svelte.config.js`)

```javascript
import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/kit/vite';

export default {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapter({
			pages: 'build',
			assets: 'build',
			fallback: 'index.html',
			precompress: true
		}),
		paths: {
			base: ''
		}
	}
};
```

### Deploy Targets

- **Vercel**: Zero-config with SvelteKit adapter-static
- **Netlify**: Add `netlify.toml` with `[build] command = "pnpm build"` and `publish = "build"`
- **GitHub Pages**: Use GitHub Actions workflow to build and deploy to `gh-pages` branch
- **Cloudflare Pages**: Connect repo, set build command `pnpm build`, output directory `build`

### Performance Budget

- Total JS bundle: < 150 KB gzipped
- CSS: < 15 KB gzipped
- First contentful paint: < 1.5s on 3G
- Time to interactive: < 3s on 3G

---

## Acceptance Criteria

Before the project is considered complete, ALL of the following must pass:

### Functional

1. **Parse & Render**: Entering any valid JS regex produces a correct railroad diagram within 200ms
2. **Error Handling**: Invalid regex shows inline error at the correct position; partial diagram renders
3. **Debugger - Basic**: Stepping through `abc` against `"xabcy"` shows exactly: scan positions 0-1 (fail), position 1 matches 'a', position 2 matches 'b', position 3 matches 'c', match found at 1-4
4. **Debugger - Backtracking**: Stepping through `a+ab` against `"aaab"` visibly demonstrates backtracking (orange trace on diagram)
5. **Debugger - Groups**: Stepping through `(\d{4})-(\d{2})-(\d{2})` against `"2024-01-15"` shows colored group captures updating live
6. **Explanation**: Every node in the diagram has a corresponding plain English entry in the explanation panel
7. **Flavor Support**: Named groups render correctly for all three flavors: `(?<n>...)` (JS), `(?P<n>...)` (Python), `(?<n>...)` (PCRE)
8. **URL Sharing**: Encoding a state into URL, opening that URL in a new tab, produces identical view
9. **Copy Escaping**: Copy-for-Java of `\d+\.\w+` produces `"\\d+\\.\\w+"` (backslashes doubled)
10. **Library**: Clicking an email pattern from the library loads it into the editor and produces a valid diagram
11. **Backtracking Warning**: Entering `(a+)+$` shows a danger-level warning banner
12. **Dark Mode**: Toggling dark mode updates all colors including SVG diagram elements
13. **Responsive**: At 768px width, all features remain accessible (panels may stack)

### Non-Functional

14. **Performance**: Parsing + rendering `[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}` completes in < 100ms
15. **Bundle Size**: Production build JS < 150 KB gzipped
16. **Accessibility**: All interactive elements keyboard-navigable; diagram nodes have ARIA labels
17. **Zero Network**: No requests to external servers during normal operation (verify with network tab)
18. **Unit Tests**: All unit tests in `tests/unit/` pass
19. **E2E Tests**: All Playwright tests in `tests/e2e/` pass
20. **Lighthouse**: Score > 90 on Performance, Accessibility, Best Practices, SEO

---

## Implementation Order

Build in this sequence, verifying each phase before moving on:

1. **Phase 1 - Parser**: Implement lexer, parser, AST types. Verify with unit tests.
2. **Phase 2 - Diagram**: Implement layout + SVG rendering. Verify simple patterns render correctly.
3. **Phase 3 - Explanation**: Implement explainer. Verify descriptions are accurate.
4. **Phase 4 - Integration**: Wire up SvelteKit page with RegexInput, RailroadDiagram, ExplanationPanel. Real-time rendering works.
5. **Phase 5 - Debugger**: Implement simulator and Debugger component. Step-through works with synchronized highlights.
6. **Phase 6 - Features**: Add URL sharing, copy escaping, pattern library, backtracking detection.
7. **Phase 7 - Polish**: Dark mode, responsive layout, accessibility, performance optimization.
8. **Phase 8 - Testing**: Complete unit and E2E test suites. Fix any issues.
