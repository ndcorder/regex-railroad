# Contributing to Regex Railroad

Thanks for your interest in contributing! Here's how to get started.

## Setup

1. Fork and clone the repo
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Start the dev server:
   ```bash
   pnpm dev
   ```

## Making Changes

1. Create a feature branch from `main`:
   ```bash
   git checkout -b feat/your-feature main
   ```
2. Make your changes and add tests
3. Verify everything passes:
   ```bash
   pnpm test && pnpm check && pnpm lint
   ```
4. Commit with a descriptive message following [Conventional Commits](https://www.conventionalcommits.org/):
   ```
   feat(parser): add support for \X grapheme cluster
   fix(simulator): handle empty alternation branches
   ```
5. Push and open a pull request against `main`

## Code Style

- **TypeScript** in strict mode — no `any` unless absolutely necessary
- **Svelte 5** runes (`$state`, `$derived`, `$effect`) — not legacy reactive syntax
- **Tailwind CSS 4** for styling
- **Vitest** for unit tests — match existing test patterns in `tests/unit/`
- **Prettier + ESLint** for formatting — run `pnpm format` before committing

## Project Structure

| Directory | Purpose |
|---|---|
| `src/lib/parser/` | Lexer, parser, AST types, flavor configs |
| `src/lib/diagram/` | Layout engine and SVG rendering |
| `src/lib/engine/` | NFA simulator and step recording |
| `src/lib/explain/` | Plain English explainer |
| `src/lib/copy/` | Language-specific regex escaping |
| `src/lib/library/` | Built-in pattern library |
| `src/lib/sharing/` | URL hash encoding |
| `src/routes/` | SvelteKit pages and components |
| `tests/` | Unit and e2e tests |

## Adding a New Pattern

Add entries to `src/lib/library/patterns.ts`. Each pattern needs an `id`, `name`, `category`, `pattern`, `flags`, `flavor`, `description`, and at least one example.

## Adding a New Regex Flavor

Flavors are defined in `src/lib/parser/flavors.ts`. You'll need to:
1. Add the flavor to the `Flavor` type union
2. Create a `FlavorConfig` object
3. Handle flavor-specific syntax in the lexer and parser
4. Add tests covering the new syntax

## Questions?

Open an issue — we're happy to help.
