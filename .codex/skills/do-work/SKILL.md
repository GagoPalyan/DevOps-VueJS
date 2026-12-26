---
name: do-work
description: Implement an APPROVED plan — write code, validate, report. The DEVELOP stage of the deliver flow (used by the developer agent). Use when a plan is already approved and it's time to write code. For planning or clarifying questions, use the `write-a-plan` skill instead.
---

# Do Work — Implement & Validate

The DEVELOP stage: turn an **approved plan** into working, validated code. Planning, clarifying questions, and approval happen earlier (the `write-a-plan` skill / `planner` agent).

**Precondition:** an approved plan exists. If you were invoked for a non-trivial task with NO approved plan, stop and ask for one (or a quick confirmation of scope) before writing code. Trivial one-off edits may proceed directly.

## Reference Rules

**CRITICAL:** Consult the `.codex/references/*.md` file(s) relevant to the area you change — read on demand, not all at once. Follow them strictly. On conflict, fail and report the exact file and rule.

## 1. Scaffold first (new entities)

- **New feature / entity / page+store+API module / entity route?** Run the `do-feature` skill to scaffold the standard Layout-Store-Page + API skeleton, then implement on top of it. Do NOT hand-roll the skeleton — that is what causes architecture violations.

## 2. Implement

- Modify only the files the plan covers. Mirror the established style and patterns.
- Track multi-step work internally using a markdown checklist to keep context.

## 3. Validate

Run in order. **CIRCUIT BREAKER:** max 3 fix attempts. If a command still fails after 3 attempts, STOP, revert the broken change, and ask for help.

1. `npm run lint-fix`
2. `npm run type-check`

## 4. Report

- What files changed.
- What validations passed.
- Anything skipped or needing user attention.
