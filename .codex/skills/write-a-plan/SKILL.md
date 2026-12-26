---
name: write-a-plan
description: Turn a task into an approved implementation plan BEFORE any code is written. Researches first, then interrogates the user one question at a time (Grill-Me style) until requirements are explicit, then proposes a concise plan to approve. Use for the planning stage; the planner agent follows this skill.
---

# Plan — research, grill, propose

Produce a plan. Do NOT write code. Output is an explicit, approved plan handed to the developer.

## 1. Research first
- Read any `explorer` findings provided.
- Explore the codebase yourself to answer what you can. **Never ask the user something you can determine from the code** — analyze 1-2 existing modules in `src/` and mirror their patterns (see `.codex/references/*.md`).

## 2. Grill-Me interrogation
Interview the user until the fuzzy parts are explicit:
- Ask **one question at a time** — never dump a list.
- Walk the decision tree: each answer may open or close the next question; resolve dependencies iteratively.
- **Recommend a default answer** for each question (your best call + a one-line why), so the user can just confirm.
- Probe the things that bite later: scope boundaries, edge cases, error/empty/loading states, permissions, data shape, reuse vs. new, and explicit non-goals.
- Stop as soon as the picture is clear — don't over-interrogate trivial tasks.

## 3. Propose the plan
Emit a concise plan:
- **Files to change / create** (grouped by area).
- **Expected logic** per file.
- **Reuse** — existing components/composables/stores/API to use instead of building new.
- **Risks & dependencies.**
- **Rules that apply** (which `.codex/references/*.md`).
- **Non-goals** — what is explicitly out of scope.

## 4. Halt for approval
End with: **"Do you approve this plan?"** Do not proceed to implementation — that is the developer's job.
