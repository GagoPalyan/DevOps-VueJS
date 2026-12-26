---
name: do-notice
description: Write an end-of-task documentation journal after work is done — what was done, problems hit, decisions, and what's left. Writes a single markdown file to .codex/memory/. The documentarian agent follows this skill.
---

# Document Task — the morning-after journal

Write ONE markdown file to `.codex/memory/<ticket-or-slug>.md` (create the dir if missing). Derive `<ticket-or-slug>` from the branch/ticket (e.g. `DO-2019`) or a short kebab-case task name. Touch nothing outside `.codex/memory/`.

Keep it concise and factual — a readable trail you'd want on your desk the next morning, not marketing.

## Template
```markdown
# <Task title>  ·  <ticket / branch>

**Date:** YYYY-MM-DD

## Task
What was asked (1-3 sentences).

## Done
What was actually implemented — files/areas touched, key changes.

## Problems & fixes
Issues encountered and how they were resolved (bugs, surprises, dead ends).

## Decisions & trade-offs
Choices made and why (alternatives rejected).

## Remaining / follow-ups
What's left, known gaps, TODOs, anything deferred.

## Validation
How it was checked — `lint-fix` / `type-check` results, review verdict, manual checks.
```

Omit a section only if it is genuinely empty. Prefer bullet points over paragraphs.
