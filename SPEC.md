# regex-railroad - Technical Specification

## Overview

A Svelte web application that visualizes regular expressions as interactive railroad diagrams with an integrated step-through debugger. Entirely client-side, deployable as a static site.

## Core Functionality

### 1. Regex Input & Parsing

- Single input field accepting raw regex patterns (with optional delimiters and flags)
- Supported flavors: JavaScript, Python, PCRE
- Flavor selector dropdown; default auto-detected from pattern features
- Real-time parsing as the user types (debounced at 150ms)
- Syntax error highlighting with cursor position and descriptive message
- Flag toggles: `g`, `i`, `m`, `s`, `u`, `x`, `d` (flavor-dependent availability)

### 2. Railroad / Syntax Diagram

#### Rendering

- SVG-based railroad diagram generated from the regex AST
- Each AST node type maps to a visual element:

| Node Type               | Visual Representation                       |
| ----------------------- | ------------------------------------------- |
| Literal                 | Rounded rectangle with character(s)         |
| Character class `[...]` | Rounded rectangle listing members/ranges    |
| Dot `.`                 | Rounded rectangle labeled "any character"   |
| Alternation `\|`        | Parallel branching paths                    |
| Group `(...)`           | Labeled container box around sub-diagram    |
| Quantifier `*+?{n,m}`   | Loop-back arrow with count annotation       |
| Anchor `^ $ \b`         | Diamond shape with label                    |
| Lookahead/Lookbehind    | Dashed container box with directional arrow |
| Backreference `\1`      | Arrow pointing back to referenced group     |

#### Interactivity

- Hover over a diagram node: highlights corresponding part of the regex text
- Click a node: scrolls the explanation panel to that element's description
- Zoom and pan via mouse wheel / drag (bounded to diagram extents)
- Minimap for large diagrams (shown when diagram exceeds 2x viewport)

### 3. Step-Through Debugger

#### Inputs

- Test string input field (multi-line supported)
- "Run" button and keyboard shortcut (Ctrl/Cmd + Enter)

#### Engine Behavior

- Implements an NFA-based regex simulation engine in JavaScript/TypeScript
- Records every step: current position in pattern, current position in test string, action taken (match, fail, backtrack, branch)
- Step record schema:

```typescript
interface DebugStep {
	stepIndex: number;
	patternPosition: { start: number; end: number }; // index into regex string
	stringPosition: { start: number; end: number }; // index into test string
	action:
		| 'match'
		| 'fail'
		| 'backtrack'
		| 'branch'
		| 'anchor-check'
		| 'lookaround-enter'
		| 'lookaround-exit';
	astNodeId: string; // links to railroad diagram node
	captureState: Map<number, { start: number; end: number; value: string } | null>;
	description: string; // human-readable, e.g. "Character 'a' matches at position 3"
}
```

#### UI Controls

- Play / Pause / Step Forward / Step Backward / Reset buttons
- Playback speed slider (1x to 20x, default 5x)
- Step counter: "Step 42 of 318"
- Current step's `description` shown in a status bar

#### Visual Feedback

- **Regex text**: currently executing portion highlighted (yellow background)
- **Test string**: current character position marked with a cursor; matched portion highlighted green, failed attempt highlighted red (fades)
- **Railroad diagram**: active node glows / pulses; path taken so far shown with a colored trace line
- **Backtracking**: when engine backtracks, trace line retracts and path turns orange momentarily

### 4. Match Groups Display

- Color-coded group indicators (up to 12 distinct colors, then cycling)
- Nested groups use lighter shades of parent color
- Table view:

| Group | Name         | Span | Value     |
| ----- | ------------ | ---- | --------- |
| 0     | (full match) | 3-10 | `example` |
| 1     | `year`       | 3-7  | `2024`    |
| 2     | -            | 8-10 | `01`      |

- Colors are consistent across: test string highlights, railroad diagram group boxes, and this table
- Named groups shown by name; unnamed by index

### 5. Explanation Panel

- One entry per AST node, in document order
- Each entry contains:
  - The regex fragment (monospaced)
  - Plain English description (e.g., "`\d{2,4}` - Match a digit, between 2 and 4 times (greedy)")
  - Quantifier greediness noted
  - Group number/name if applicable
- Collapsible sections for groups and alternations
- Linked to diagram: clicking an explanation entry highlights the corresponding diagram node and vice versa

### 6. Regex Flavor Handling

#### JavaScript (default)

- Uses native `RegExp` for actual matching (validation / ground truth)
- Step-through engine simulates independently but cross-checks final result
- Supports: Unicode property escapes `\p{...}`, named groups `(?<name>...)`, lookbehind

#### Python

- Differences surfaced: `re.VERBOSE` flag, `(?P<name>...)` named group syntax, `(?P=name)` backreference syntax
- No native execution; simulation engine only
- Conversion hints shown (e.g., "In Python, use `re.compile(r'...')` with raw string")

#### PCRE

- Differences surfaced: possessive quantifiers `a++`, atomic groups `(?>...)`, recursive patterns `(?R)`, conditional patterns `(?(id)yes|no)`
- No native execution; simulation engine only
- Features unsupported by the simulation engine display a warning badge but still render in the diagram

### 7. Shareable URLs

- Encode state in URL hash fragment: `#regex=<base64>&test=<base64>&flavor=<js|py|pcre>&flags=<flags>`
- Use `encodeURIComponent` + base64 to handle special characters
- "Share" button copies URL to clipboard with toast confirmation
- URL updates live as user edits (using `replaceState`, not `pushState`, to avoid polluting history)
- Maximum URL length guard: if encoded state exceeds 2000 chars, offer a shortened alternative via a paste service or show a warning

### 8. Dark / Light Mode

- Toggle button in header (sun/moon icon)
- Respects `prefers-color-scheme` on first visit
- Persists choice in `localStorage`
- All SVG diagram colors adapt (railroad tracks, node fills, text)
- Syntax highlighting colors adapt
- CSS custom properties for all theme-dependent values

### 9. Copy with Escaping

- Dropdown button: "Copy for JavaScript", "Copy for Python", "Copy for Java", "Copy for Go", "Copy for Rust", "Copy for C#", "Copy for PHP"
- Each option applies language-specific escaping rules:
  - JS: `/pattern/flags`
  - Python: `r'pattern'` or `r"pattern"` (choosing based on quote presence)
  - Java: `"pattern"` with doubled backslashes
  - Go: `` `pattern` `` (raw string) or `"pattern"` with escaping
  - Rust: `r"pattern"` or `r#"pattern"#` as needed
  - C#: `@"pattern"` (verbatim string)
  - PHP: `'/pattern/flags'`
- Copies to clipboard with toast notification

### 10. Common Regex Library

- Sidebar panel (collapsible) with categorized patterns:
  - **Email**: RFC 5322 simplified, common practical
  - **URL**: HTTP/HTTPS, with/without protocol
  - **IP**: IPv4, IPv6, CIDR notation
  - **Date**: ISO 8601, US format, EU format
  - **Phone**: US, international E.164
  - **Numbers**: integer, decimal, scientific notation, currency
  - **Web**: HTML tag, hex color, slug
  - **Security**: password strength (various policies)
- Each entry has: name, pattern, description, example matches, example non-matches
- Click to load into the editor
- Search/filter within the library

### 11. Catastrophic Backtracking Detection

- Static analysis on the AST to detect patterns known to cause exponential backtracking:
  - Nested quantifiers: `(a+)+`, `(a*)*`, `(a+)*`
  - Overlapping alternations with quantifiers: `(a|a)+`
  - Quantified groups with optional/repeated overlapping elements
- Warning levels:

| Level   | Trigger                                   | UI                                 |
| ------- | ----------------------------------------- | ---------------------------------- |
| Info    | Pattern could be slow on long inputs      | Blue info icon                     |
| Warning | Pattern exhibits polynomial backtracking  | Yellow warning banner              |
| Danger  | Pattern exhibits exponential backtracking | Red danger banner with explanation |

- Danger-level patterns: debugger enforces a step limit (default 10,000) with option to increase
- Link to explanation of catastrophic backtracking and how to fix it

## Non-Functional Requirements

### Performance

- Initial page load: < 200 KB gzipped (excluding optional library data loaded lazily)
- Regex parse + diagram render: < 50ms for patterns under 200 characters
- Step-through engine: generate all steps in < 500ms for test strings under 1000 characters (with step limit for pathological cases)
- SVG rendering: maintain 60fps during pan/zoom for diagrams with < 500 nodes
- Debounced re-render: 150ms after last keystroke

### Accessibility

- Keyboard navigation for all controls
- ARIA labels on SVG diagram nodes
- Screen reader: explanation panel serves as text alternative to the visual diagram
- Focus management: after loading a library pattern, focus moves to the regex input
- Color choices meet WCAG 2.1 AA contrast ratios in both themes
- Group colors distinguishable for common color vision deficiencies (tested with deuteranopia/protanopia simulation)

### Browser Support

- Chrome/Edge 90+, Firefox 90+, Safari 15+
- Responsive layout: usable on tablets (768px+), degraded but functional on phones (360px+)
- No server-side dependencies; works offline once cached (service worker for PWA optional, not in v1)

### Security

- No user data leaves the browser
- CSP headers: `default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:`
- Input sanitization: regex and test string rendered as text nodes, never `innerHTML`
- URL hash parsing: validated and length-limited before decoding

## Data Flow

```
User Input (regex + flags + test string)
        |
        v
  Regex Lexer/Tokenizer
        |
        v
   Regex Parser --> AST
        |            |
        |            +--> Railroad Diagram Generator --> SVG DOM
        |            |
        |            +--> Explanation Generator --> Explanation Panel
        |            |
        |            +--> Backtracking Analyzer --> Warnings
        |
        v
  Step-Through Engine (AST + test string)
        |
        v
  DebugStep[] array
        |
        v
  Debugger UI Controller (play/pause/step)
        |
        v
  Synchronized Highlights (regex text, test string, diagram, groups table)
```

## UI Layout

```
+---------------------------------------------------------------+
| Header: Logo | Flavor Selector | Flags | Theme Toggle | Share |
+---------------------------------------------------------------+
| Regex Input (full width, monospaced, syntax-highlighted)      |
+---------------------------------------------------------------+
| Test String Input (full width)                                |
+----------------------------+----------------------------------+
|                            |                                  |
|   Railroad Diagram (SVG)   |   Explanation Panel (scrollable) |
|   with zoom/pan controls   |   linked to diagram nodes        |
|                            |                                  |
+----------------------------+----------------------------------+
| Debugger Controls: |<< < Play > >>| Speed | Step N of M       |
+---------------------------------------------------------------+
| Match Groups Table (color-coded)                              |
+---------------------------------------------------------------+
| [Collapsible] Regex Library Sidebar                           |
+---------------------------------------------------------------+
```

- On narrow screens (< 1024px): explanation panel moves below diagram; library becomes a modal
- On tablet (768px-1024px): two-column layout maintained but narrower
- On phone (< 768px): single column, all panels stacked

## Error Handling

| Scenario                               | Behavior                                                                                              |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Invalid regex syntax                   | Red underline at error position, error message below input, diagram shows last valid state (grayed)   |
| Empty regex                            | Show placeholder diagram with instructions                                                            |
| Empty test string                      | Diagram renders normally; debugger disabled with message "Enter a test string to debug"               |
| Regex with unsupported flavor features | Diagram renders with warning badges on unsupported nodes; debugger skips those nodes with explanation |
| Step limit exceeded                    | Debugger pauses with warning; user can increase limit or abort                                        |
| Very long regex (> 500 chars)          | Performance warning; render proceeds but minimap auto-enabled                                         |
| Very long test string (> 10,000 chars) | Warning; debugger limited to first match only                                                         |

## Versioning & Future Scope (Out of v1)

- Export diagram as PNG/SVG file
- Regex diff: compare two patterns visually
- Collaborative editing (WebRTC)
- VS Code extension
- Regex quiz / learning mode
- WASM-based engine for Python/PCRE native execution
