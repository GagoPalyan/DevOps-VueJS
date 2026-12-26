# Code Portfolio — DevOps Design System

This folder is a curated selection of code I wrote for **DevOps Design System**, a
production Vue 3 + TypeScript component library (published as an npm package and
consumed by multiple internal apps). It is built on top of PrimeVue and a fully
tokenized SCSS theming layer (light / dark), documented in Storybook.

The goal of this folder is to show, in one place, the parts of the codebase that
required the most engineering skill: custom Vue directives that manipulate the DOM
and mount components imperatively, generically-typed components, and small,
well-typed utilities and composables.

> Every file here is a **verbatim copy** of real code from `src/`. Nothing was
> simplified for show. The folder mirrors the source layout so each snippet keeps
> its original context.

## Tech stack

- **Vue 3** (`<script setup>`, generics, `defineModel`, custom directives)
- **TypeScript** (strict, generic components, type augmentation of `HTMLElement`)
- **PrimeVue** as the headless/behavioral base, re-skinned via SCSS design tokens
- **SCSS** theming with design tokens and light/dark themes
- **Vite** library build + **Storybook** for docs
- **dayjs**, **Quill** (rich-text editor)

---

## What's inside & why it matters

### `directives/` — the hardest and most interesting part

Vue directives let you attach behavior to any element. These go well beyond simple
class toggling: they measure the DOM, imperatively mount Vue components/VNodes, wire
up event listeners, and clean everything up on unmount to avoid memory leaks. Each
directive that stores state on the element uses a **type-augmented `HTMLElement`**
(the `*.types.ts` files) so that per-element state stays fully type-safe.

- **`TruncatedDirective.ts`** — Shows a tooltip **only when text is actually
  truncated**. It waits for `nextTick`, compares `scrollWidth` vs `offsetWidth`, and
  dynamically attaches / updates / detaches PrimeVue's Tooltip directive by calling
  its lifecycle hooks directly. Position modifiers (`.top`, `.bottom`, …) are parsed
  from the binding. This is the trickiest file in the folder.
- **`CopyDirective.ts` + `CopyDirective.service.ts`** — Turns any element into a
  copy-to-clipboard target. It imperatively renders an `Icon` VNode into the element
  via `render()`, registers a click handler using the async Clipboard API, and shows
  a success/error toast. The **service** module is a small dependency-injection seam:
  it lets a plain directive (which has no component context) call into the app's toast
  system without importing it directly.
- **`SkeletonDirective.ts`** — Overlays an animated skeleton loader on any element
  while `isLoading` is true, snapshotting and restoring the element's original
  `position` / `width` / `height` so the layout is left exactly as it was.
- **`LoaderDirective.ts`** — Same idea, but mounts a full Vue app (`createApp`) with
  the `Loader` component into an overlay container and unmounts it cleanly.
- **`TooltipDirective.ts`** — A thin, type-safe wrapper over PrimeVue's tooltip that
  adds a structured `{ title, text }` API and safely builds the HTML content.
- **`SeparatorDirective.ts`** — Minimal, focused directive driving a separator via a
  CSS custom property (`--separator-size`) and directional classes.

### `components/` — generic, reusable Vue components

- **`VirtualScroller.vue`** — Generic (`<T>`) virtual scroller that auto-measures
  real row height with a `ResizeObserver`, supports lazy loading on scroll, and
  disconnects observers on unmount. Good example of performance-sensitive DOM work.
- **`DataTable.vue`** — Generic over both row type `T` and column key `C`. Handles
  tri-state sorting, frozen columns, pagination, slot-per-field body cells, and an
  empty/loading state driven by the custom `v-loader` directive.
- **`Tree.vue`** — Recursively maps a typed tree structure into PrimeVue's node
  shape, with controlled expansion via `defineModel`, custom leaf/branch selection
  logic, and fully slotted node rendering.
- **`Icon.vue`** — Dynamically imports icon components on demand
  (`defineAsyncComponent` + PascalCase name resolution) and computes background/size
  variants. Uses `v-bind()` in `<style>` to pipe reactive props into SCSS.
- **`Editor.vue`** — Wraps the Quill rich-text editor: configures the toolbar,
  scopes Quill's tooltip bounds to the container, and safely injects initial HTML.
- **`Autocomplete.vue`** — Autocomplete with optional virtual scrolling, dynamically
  computed dropdown height, a custom clearable button, and debounced completion.

### `composables/` — reusable stateful logic

- **`useToast.ts`** — A toast service built on PrimeVue with two nice touches:
  **deduplication** (identical toasts within their lifetime are suppressed via a
  keyed `Set`) and an **undo** mechanism (callbacks stored in a `Map`, keyed the same
  way). Returns strongly-typed helpers (`positive`, `negative`, `info`, …) derived
  from a single higher-order factory.

### `utils/` — small, well-typed helpers

- **`debounce.utils.ts`** — A fully generic, type-preserving `debounce` using
  `Parameters<T>` so call sites keep exact argument types.
- **`date-and-time.utils.ts`** — dayjs-based date formatting, including a
  human-friendly relative-time formatter and a smart date-range formatter that omits
  redundant year/month.

### `types/`

- **`common.ts`** — Shared union types (color / size variants) that keep the whole
  library's prop APIs consistent.

---

## How these pieces fit together

A consuming app installs the library, registers the directives once (see
`src/main.ts`), and then uses declarative APIs like:

```vue
<div v-truncated.tooltip="user.email">{{ user.email }}</div>
<span v-copy>{{ apiKey }}</span>
<section v-loader="{ isLoading }">…</section>
```

The heavy lifting — measuring the DOM, mounting components, managing lifecycles and
cleanup — is hidden inside the directives and components shown here.
