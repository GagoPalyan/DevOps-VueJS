---
name: pre-pr-review
description: Review Vue 3 / TypeScript pull requests for code quality and architectural compliance before opening a PR. Use whenever the user asks to review a PR, do a pre-review, check code quality, review a diff, or inspect changes in this project — even casual phrasing like "look at my changes" or "anything wrong with this branch".
---

# Pre-PR Review: Code Quality + Architecture

**CRITICAL:** This is a read-only audit. Do NOT fix anything automatically. Your job is to audit and report only.

## Rules

**CRITICAL:** `.codex/references/*.md` is the authoritative source of truth (TypeScript, naming, Vue components, styling, stores, API layer, Layout-Store-Page architecture). Read the rule file(s) relevant to the changed files — e.g. skip `vue-components.md` when no `.vue` changed, skip `api-layer.md` when nothing under `src/api/` changed. Check the diff against every applicable rule. Violations are bugs, not style choices. On conflict, report the exact file and rule.

## 1. Context
Gather the diff and branch info:
```bash
git fetch origin
git diff origin/v2/dev...HEAD
git diff origin/v2/dev...HEAD --name-only
git branch --show-current
```
Review the current branch against `v2/dev`. Focus ONLY on changed/added code — do not review unchanged lines.

## 2. How to Review
You are a senior Vue 3 / TypeScript developer. Check each changed/added file against ALL rules in `.codex/references/*.md`, then categorize findings by severity:

- **🔴 Critical** — would cause bugs or break the build, or violates a hard rule: `any`, non-null `!`, missing types, wrong `defineProps`/`defineEmits` syntax, missing `import type`, wrong block order, `<style>` not scoped, inline styles, `v-model` without computed setter, Page fetches store / entity route without layout (see `references/architecture.md`), multi-module API file / API-layer default for a backend-required field / positional API signature (see `references/api-layer.md`).
- **🟡 Warning** — hurts maintainability: wrong file naming, import order, missing `Action` suffix on store actions, single-line `if` without braces, inline `export` instead of single export at end, hardcoded colors/spacing, optional params not last, generic naming, route naming violation, missing `onUnmounted` cleanup, inline param type / missing `<Method>Params` interface.
- **🟢 Suggestion** — minor improvements that don't violate a rule.

## 3. Output Format
```
## Pre-PR Review: [branch name]
**Date:** YYYY-MM-DD

### Summary
[1-2 sentence overview of what the changes do]

### 🔴 Critical Issues ([N])
- **File**: `path/to/file.vue` line X
  - Problem: ...
  - Fix: ...

### 🟡 Warnings ([N])
- **File**: `path/to/file.ts` line X
  - Problem: ...
  - Fix: ...

### 🟢 Suggestions ([N])
- ...

### ✅ What's done well
[Positive feedback on good patterns used]

### Verdict
✅ Ready for review  /  🔄 Needs fixes first
```
Omit any category that has no findings. Be specific — reference exact file paths and line numbers from the diff.

## 4. Save Review
Save the full output to `.codex/reviews/<ticket>-<branch>.md`:
- Extract the ticket from the branch name (e.g. `DO-1405` from `feature/DO-1405-implement-create-branch-dialog`).
- Use the full branch name as `<branch>`.
- Create `.codex/reviews/` if it does not exist.
