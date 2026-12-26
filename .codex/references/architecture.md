# Architecture: Layout-Store-Page Pattern

## 1. Layout Initializes Store, Page Consumes Store
Every entity-level route (branch, pull request, pipeline, organization) MUST follow this pattern:
```
Layout (*Layout.vue) → onMounted: store.fetch*(id), onUnmounted: reset store
  Page (*Page.vue)   → displays content, uses store data, NEVER fetches
    Tabs              → child routes, individual views
```
**Violations:**
- A `*Page.vue` that calls `store.fetch*()` or any API function.
- A `*Page.vue` with `onMounted` doing store initialization.
- An entity-level route that references a `*Page.vue` directly without a layout wrapping it.

## 2. Layout Pattern
Layout components MUST:
- Be named `*Layout.vue` in `src/layouts/<feature>/`.
- Contain only `<RouterView />` in the template.
- Use `onMounted` to initialize the entity store; optionally `onUnmounted` to clean up.
- Import the single-entity store (e.g. `useBranchStore`, NOT `useBranchesStore`).

**Violations:** layout with UI (header/content/dialogs); layout that doesn't call store fetch; layout importing a list-level store for an entity fetch.

## 3. Page Pattern
Page components MUST:
- Be named `*Page.vue` in `src/pages/<feature>/`.
- Display content (header, tabs, lists).
- Only read from stores — never call store `fetch*()` or API directly.
- NOT have `onMounted` hooks that include store initialization.

**Violations:** page with `store.fetch*()` or direct API; page with fetch logic in `onMounted`; page using `useRoute().params` to fetch.

## 4. Store pattern
See [stores.md](./stores.md).

## 5. Route Structure
Routes MUST:
- Use layout components for entity-level routes (`:branchId`, `:pullRequestId`, `:pipelineId`, `:organizationId`).
- Name the layout route `*.layout` (e.g. `branches.branch.layout`).
- Name the page route WITHOUT a `details` suffix (e.g. `branches.branch`, NOT `branches.branch.details`).
- Live in `src/router/modules/<feature>.routes.ts`.

**Violations:** entity route without a layout; route name with `details` suffix; route component pointing directly to a page at the entity level (should point to the layout).
