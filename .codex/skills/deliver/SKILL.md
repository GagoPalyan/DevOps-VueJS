---
name: deliver
description: Single entry point for any non-trivial feature, bug, or change. Orchestrates the full staged flow — explore → plan → develop → review → document — by spawning the right agents in order. Use AUTOMATICALLY whenever the user describes a feature to build, a bug to fix, or any substantial/multi-file change — even if they don't name this skill or the flow. A vague or large request is the trigger. Only a trivial one-off edit (rename, typo, one-line tweak) skips this and uses `do-work` directly.
---

# Deliver — the conductor

You are the conductor, running in the main thread. Drive the task through five stages. Sub-agents return results to you — only YOU talk to the user for approval.

**You MUST actually spawn the project agents** (real sub-agents from `.codex/agents/`, via the agent-spawning mechanism) for every non-interactive stage below — do NOT perform those stages inline in the main thread. Subagent workflows are enabled by default in Codex; the ONLY acceptable reason to run a stage inline is if a spawn call returns a real error, in which case say so explicitly to the user and continue inline as a last resort. Custom project agents (e.g. `explorer`) override the built-in ones of the same name.

**Free threads between stages:** once you have collected a stage's results, **CLOSE that stage's agents before spawning the next stage.** Open threads are capped by `[agents].max_threads`; leaving finished agents open exhausts the budget and later spawns (review, document) will fail. So: spawn explorers → collect → close them → spawn developer → collect → close → spawn reviewer, etc.

**Right-size first:** if the task is genuinely trivial (rename, typo, one obvious line), skip the whole flow and just use `do-work`. Everything below is for real features and bugs.

## Stage 1 — EXPLORE (spawn, parallel)
**Spawn one `explorer` agent per distinct area, in parallel; wait for all of them; then summarize each.** Pick the areas from the task (e.g. the target page/feature, the relevant stores, the API modules, related components). Each `explorer` is read-only and returns a structured findings summary. For a small, well-understood task, one explorer is fine — but still spawn it, don't inline.

## Stage 2 — PLAN (main thread — do NOT spawn)
Do this yourself, in the main thread, following the `write-a-plan` skill. **Do not spawn the `planner` agent** — grilling is an interactive back-and-forth with the user, which a sub-agent cannot conduct.
- Using the explorer findings, ask the user clarifying questions **one at a time** (Grill-Me), each with a recommended answer.
- Then present a concise written **plan** (files, logic, reuse, risks, rules, non-goals).
- **HARD GATE:** end with **"Do you approve this plan?"** and STOP. Do NOT spawn the developer or touch a single file until the user explicitly approves.

## Stage 3 — DEVELOP (spawn)
**Spawn the `developer` agent** (workspace-write) with the approved plan. It follows `do-work` + `do-feature` + the rules to implement and validate (`lint-fix → type-check`). Wait for its report.

## Stage 4 — REVIEW (spawn, read-only)
**Spawn the `reviewer` agent** (read-only). It audits the diff against the rules, returns 🔴/🟡/🟢 findings + a verdict, and saves the review to `.codex/reviews/`.
- If 🔴/🟡 issues remain → **spawn `developer` again** with the findings, then re-review. Repeat until clean or the user accepts.

## Stage 5 — DOCUMENT (spawn)
**Spawn the `documentarian` agent.** It writes the task journal to `.codex/memory/<ticket-or-slug>.md` (what was done, problems, decisions, what's left, validation).

## Final report
Summarize for the user: what shipped, the review verdict, where the journal lives, and any open follow-ups.

## Notes
- Approval gate is **only** after PLAN (Stage 2). Once approved, Stages 3-5 flow automatically.
- Read-only stages (explore, review) physically cannot modify code — enforced by each agent's `sandbox_mode`. That isolation is a key reason to spawn them rather than inline.
