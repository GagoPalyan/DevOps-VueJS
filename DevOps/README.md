# Code Portfolio — Selected Work from a Salesforce DevOps Platform

This folder is a curated **portfolio** of code hand‑picked from a production **Vue 3 + TypeScript**
single‑page application. The app is the front end of a Salesforce DevOps platform — it lets teams
manage **branches, pipelines, pull requests, and (most interestingly) resolve merge conflicts in
Salesforce metadata directly in the browser**.

The files here were chosen because they demonstrate real engineering depth rather than boilerplate:
custom algorithms, careful async/race‑condition handling, low‑level editor and browser‑API
integration, and strong type‑level TypeScript. Every file is copied **verbatim** from the codebase —
nothing was simplified for show.

## Tech stack

Vue 3 (`<script setup>`, Composition API) · TypeScript (strict) · Pinia · Vue Router · vue‑i18n ·
PrimeVue · **Monaco Editor** · `@vue-flow` · ECharts · IndexedDB · `fflate` (in‑browser zip) · Axios.

## How to read this portfolio

Start with **`monaco-diff-merge/`** — it is the most technically distinctive work in the codebase
(a hand‑built semantic XML diff‑and‑merge experience on top of Monaco). Then look at
**`async-composables/`** for reactive/async correctness, and **`typescript-patterns/`** for the
type‑level work.

Each file below lists its **original path** in the repository so you can see where it lives in the
real architecture.

---

## 1. `monaco-diff-merge/` — a custom semantic diff & merge engine on Monaco

The headline feature. Salesforce metadata is XML, and a plain text diff is useless for it. This
cluster builds a **structure‑aware** diff/merge UI on top of the Monaco editor: it understands XML
nodes and attributes, renders GitHub‑style collapsed context, overlays inline "conversation" panels
synced across two editors, and lets a user merge a change with a single click.

| File                               | Original path                                                                                            | Why it's here                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `diff-engine.ts`                   | `src/libs/CodeViewer/editors/composables/useSmartXmlComparison/diff-engine.ts`                           | The core **semantic XML diff algorithm**. Compares nodes and attributes, and uses a _rule‑table dispatch_ (`XML_LINES_STATUS_RULES[status]`) to remap source/target line numbers per change status (ADDED / DELETED / CHANGED). Decides whether closing tags and child‑bearing nodes belong in the change set. This is genuine algorithm work, kept pure and side‑effect free. |
| `merge.utils.ts`                   | `src/libs/CodeViewer/editors/composables/useSmartXmlMerge/utils/merge.utils.ts`                          | **Structural block merge** over Monaco text models. Finds an XML element's full block range by indentation, aligns source ↔ target using visible↔raw line‑number maps, and emits precise `IIdentifiedSingleEditOperation`s for replace / insert / remove — including working out the correct insertion point when a block exists on one side only.                             |
| `useConversationsSyncViewZones.ts` | `src/libs/CodeViewer/editors/composables/useConversationsSyncViewZones/useConversationsSyncViewZones.ts` | Synchronised inline overlays across two side‑by‑side editors using Monaco **view zones + `ResizeObserver`**. Keeps both sides the same height, re‑aligns DOM offsets on layout change, and debounces relayout. Careful DOM lifecycle management (create/observe/dispose) with absolute↔visible line mapping.                                                                   |
| `useLineMergeView.ts`              | `src/libs/CodeViewer/editors/composables/useLineMergeView/useLineMergeView.ts`                           | Click‑to‑merge gutter widgets rendered as Monaco **content widgets**, with pixel‑accurate `topOffset` alignment between the original and modified editors. Handles three change kinds (changed / missing / new) with correct EOL handling, and tracks widgets for clean teardown.                                                                                              |
| `useCollapsedLinesZones.ts`        | `src/libs/CodeViewer/editors/composables/useCollapsedLinesZones/useCollapsedLinesZones.ts`               | GitHub‑style **collapsed context regions** with expandable "±N lines" buttons. Tracks zones per editor in a `Map`, bookkeeps event handlers so they can be removed, and cleans everything up in `onBeforeUnmount`.                                                                                                                                                             |

## 2. `async-composables/` — reactive async done correctly

Long‑running backend jobs, polling, and graph building — the parts where race conditions and leaks
usually creep in.

| File                    | Original path                                                 | Why it's here                                                                                                                                                                                                                                                                                                                |
| ----------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useAiGeneration.ts`    | `src/composables/branches/useAiGeneration/useAiGeneration.ts` | Polls a long‑running AI generation job. Uses a **`Symbol`‑based session token** (`isSessionAlive`) so that a cancel or retry instantly invalidates any in‑flight request — a clean, allocation‑cheap solution to the stale‑response race condition. Also decompresses the zipped result and supports retry‑from‑last‑params. |
| `useConflictCheck.ts`   | `src/composables/conflicts/useConflictCheck.ts`               | **Self‑rescheduling `setTimeout` polling** (never `setInterval`, so requests can't stack) with a _bounded_ after‑resolve retry budget and continuation‑vs‑fresh‑start semantics. Clean cancellation via a single tracked timer.                                                                                              |
| `usePipelineDiagram.ts` | `src/composables/pipelineDiagram/usePipelineDiagram.ts`       | **Recursive graph traversal** that walks a pipeline's success/failed/manual step branches (handling shared targets and terminal "stop" nodes) to build `@vue-flow` nodes and edges, then runs an async auto‑layout. Reactive selection highlighting of nodes and connected edges.                                            |

## 3. `offline-storage/` — a promise‑wrapped IndexedDB repository

Conflict resolution happens offline‑first: edits are persisted to IndexedDB so a user can resolve
dozens of components and commit them in one batch.

| File                           | Original path                                                     | Why it's here                                                                                                                                                                                                                                                        |
| ------------------------------ | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `conflictsIndexedDBManager.ts` | `src/libs/conflictsIndexedDBManager/conflictsIndexedDBManager.ts` | A clean **repository API** over IndexedDB: compound‑key stores, a `conflictId_modifiedComponentId` index, multi‑store read transactions, and `Promise.all`‑batched writes. `getAllResolvedComponentsCommitData()` joins two stores and encodes payloads for commit.  |
| `indexedDBHelpers.ts`          | `src/libs/conflictsIndexedDBManager/indexedDBHelpers.ts`          | The plumbing that makes the above readable: generic `withTransaction` / `withTransactionStore` wrappers and `handleRequest`/`handleVoidRequest` that turn the callback‑based `IDBRequest` API into typed promises. Schema/index creation lives in `onupgradeneeded`. |

## 4. `utils/` — reusable, well‑typed helpers

| File                     | Original path                      | Why it's here                                                                                                                                                                                                         |
| ------------------------ | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `files.utils.ts`         | `src/utils/files.utils.ts`         | In‑browser **zip decompression** (`fflate`), `Uint8Array`↔base64 with `TextEncoder`, and a `Map`‑based merge of source/target file lists for diff views. The most substantive util in the app.                        |
| `multiguard.utils.ts`    | `src/utils/multiguard.utils.ts`    | Composes multiple Vue Router navigation guards into one — something the router lacks natively — via a shared `next` that short‑circuits on the first redirect. An elegant closure‑based fix for a real framework gap. |
| `date-and-time.utils.ts` | `src/utils/date-and-time.utils.ts` | dayjs‑based relative‑time formatting ("yesterday", "3 weeks ago"), UTC calendar‑range normalisation, duration formatting, and range validators.                                                                       |
| `debounce.utils.ts`      | `src/utils/debounce.utils.ts`      | A tiny but fully **generic** `debounce<T>` that preserves the original function's `Parameters<T>` typing.                                                                                                             |

## 5. `typescript-patterns/` — type‑level engineering

| File                        | Original path                                                   | Why it's here                                                                                                                                                                                                        |
| --------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `i18n.types.ts`             | `src/types/i18n.types.ts`                                       | A **recursive mapped + template‑literal type** (`FlattenKeys`) that walks the nested locale object and produces a union of every dot‑path key (`"branches.dialog.title"` …) at compile time.                         |
| `useTypedI18n.ts`           | `src/composables/useTypedI18n.ts`                               | Wraps vue‑i18n's `t()` so translation keys are **checked by the compiler** against the `FlattenKeys` union above — typos become build errors.                                                                        |
| `useSelectiveComponents.ts` | `src/composables/selectiveComponents/useSelectiveComponents.ts` | A **generic `<T extends { id: number }>`** composable implementing "select‑all‑except" inverse‑selection semantics (it tracks _exclusions_ once "add all" is on) using computeds. Subtle UX logic expressed cleanly. |

## 6. `api-and-infra/` — the plumbing layer

| File                  | Original path                                   | Why it's here                                                                                                                                                                                                 |
| --------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `request.ts`          | `src/api/request.ts`                            | The Axios instance factory: cookie auth (`withCredentials`), a request interceptor that injects an analytics session header, and wired‑in response/error interceptors.                                        |
| `errorInterceptor.ts` | `src/api/core/interceptors/errorInterceptor.ts` | Normalises network / timeout / 401 / "database still provisioning" failures into friendly `Error` messages, redirects to login on 401, and guards against handling requests that aren't to the app's own API. |
| `theme.store.ts`      | `src/stores/core/theme/theme.store.ts`          | A Pinia store that switches themes at runtime by **hot‑swapping the PrimeVue stylesheet `<link>`**, awaiting `document.fonts.ready` before marking init complete to avoid a flash of unstyled text.           |

## 7. `routing/` — guards and router‑synced UI

| File                  | Original path                           | Why it's here                                                                                                                                                                                                                   |
| --------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `is-authenticated.ts` | `src/router/guards/is-authenticated.ts` | Auth guard with **redirect‑back** (`redirectTo: to.fullPath`) and an `auth*` route bypass. Pairs with `multiguard.utils.ts`.                                                                                                    |
| `useStepper.ts`       | `src/composables/stepper/useStepper.ts` | A wizard stepper whose active step is **two‑way bound to the route**: changing step pushes a route (carrying a `from` query), and on mount the current step is re‑derived from the route so deep links and refreshes just work. |

---

## Project conventions on display

Across every file you'll see the house style this codebase enforces via ESLint:

- **No `any`**, **no non‑null `!`** — optional chaining `?.` and nullish coalescing `??` instead.
- **Explicit return types** on functions and **`import type`** for type‑only imports.
- Composables named `use*`, Pinia stores use the setup‑function syntax with `Action`‑suffixed
  actions, and the API layer takes exactly one typed params object per method.
