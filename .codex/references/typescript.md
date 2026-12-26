# TypeScript & Code Style

Most TS/style rules are **ESLint-enforced** — the linter catches them, so don't act as a linter. The only two things below the linter does NOT cover are Single Export and Function Design.

## Linter-enforced (don't re-check by hand)
No `any`; no non-null `!` (use `?.` / `??`); explicit types incl. return types; `import type` for type-only imports; import order; curly braces on every `if`; single quotes; optional params last; Prettier (width 100, trailing commas, `arrowParens: avoid`).

## Single export at end of file
Declare, then a single `export { ... }` at the end — no inline `export const` per declaration.

## Function design (not lintable)
- **One responsibility** — if you need "and" to describe it, split.
- **Small** (~under 20 lines); extract sub-steps into named helpers.
- **One level of abstraction** — don't mix high-level logic with low-level details (regex, DOM) in one function.
- **0-2 args** ideal; 3+ needs justification.
- **No hidden side effects** — no secret mutation of stores/globals.
