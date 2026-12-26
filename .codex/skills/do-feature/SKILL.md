---
name: do-feature
description: Scaffold a new feature/entity following the project's Layout-Store-Page + API-layer conventions. Use when the task is to add a new feature, entity, page, store, API module, or entity route — i.e. anything that needs the standard file skeleton. Generates structure only (no business logic). do-work delegates here for new modules; can also be invoked directly.
---

# New Feature: Scaffold (structure only)

Generate the **standard file skeleton** for a new entity following the Layout-Store-Page pattern. This skill creates structure and correct boilerplate — it does NOT implement business logic. After scaffolding, the caller (or `do-work`) fills in the logic.

**Canonical reference (open only if a template is ambiguous — do not read everything):**
`branch` entity — `src/layouts/branches/BranchLayout.vue`, `src/stores/modules/branches/branch/branch.store.ts`, `src/api/modules/branches/branches/`, `src/router/modules/branches/branch.routes.ts`, `src/pages/branches/BranchPage/`.

**Rules to consult on demand (not all at once):** `.codex/references/architecture.md` (Layout-Store-Page, routes), `.codex/references/api-layer.md` (API folder), `.codex/references/stores.md`, `.codex/references/vue-components.md`.

## 1. Gather inputs (HALT if missing)

Before generating, confirm with the user — do not guess:

- **feature** — feature directory, kebab-case plural (e.g. `branches`, `organizations`).
- **entity** — entity name; derive `{{Entity}}` PascalCase (`Branch`), `{{entity}}` camelCase (`branch`), `{{entityId}}` route param (`branchId`).
- **resource** — API folder = kebab-case of the Swagger `*Api` class minus `Api` (often the plural, e.g. `branches`). Confirm the Swagger class exists in `@devops/contracts-api`.
- **tabs** — optional list of child tab routes (e.g. `components`, `commits`). Default: none.
- **figma** — _optional, only if the user brings it up_. Do NOT ask about Figma. If the user provides a Figma frame URL (or explicitly mentions a design), use it (see 1a). Otherwise ignore it completely — never prompt for a link or mention Figma at all.

If anything required is missing or ambiguous, STOP and ask — but **figma** is never part of that. Its absence is the normal case: scaffold structure-only and say nothing about Figma.

## 1a. Optional — design from Figma

Only if the user provided a Figma frame URL (otherwise skip this entirely and scaffold structure only):

- Use the **Figma MCP** (server `figma`, configured in `.codex/config.toml`) to read the frame — fetch its design context, screenshot, layout structure, and variables/tokens.
- Let that shape the **Page** template: section breakdown, child components to stub, and which design tokens / PrimeVue components apply. Keep it at scaffold level — stub structure and leave TODOs; do not attempt a pixel-perfect build here (logic and polish come later, in `do-work`).
- If the Figma MCP isn't configured or the user isn't authorized (`codex mcp login figma`), say so once and continue WITHOUT it — never block scaffolding on Figma.

## 2. File tree to create

```
src/layouts/{{feature}}/{{Entity}}Layout.vue
src/pages/{{feature}}/{{Entity}}Page/{{Entity}}Page.vue
src/pages/{{feature}}/{{Entity}}Page/index.ts
src/stores/modules/{{feature}}/{{entity}}/{{entity}}.store.ts
src/api/modules/{{feature}}/{{resource}}/{{resource}}.api.ts
src/api/modules/{{feature}}/{{resource}}/types.ts
src/api/modules/{{feature}}/{{resource}}/index.ts
src/router/modules/{{feature}}/{{entity}}.routes.ts   # if the feature router file does not exist yet
```

Then **wire it up** (Step 4): export the store from the feature `index.ts`, register the routes.

## 3. Templates

### Layout — `{{Entity}}Layout.vue`

```vue
<template>
	<RouterView />
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import { use{{Entity}}Store } from '@/stores/modules/{{feature}}/{{entity}}/{{entity}}.store';

const route = useRoute();
const {{entity}}Store = use{{Entity}}Store();

const {{entityId}} = computed<number>(() => Number(route.params.{{entityId}}));

const fetchCurrent{{Entity}} = (): void => {
  {{entity}}Store.fetch{{Entity}}({{entityId}}.value);
};

watch({{entityId}}, () => fetchCurrent{{Entity}}());

onUnmounted(() => {
  {{entity}}Store.reset();
});

onMounted(fetchCurrent{{Entity}});
</script>
```

### Store — `{{entity}}.store.ts`

```typescript
import { readonly, ref } from 'vue';
import { defineStore } from 'pinia';
import { TOAST_NEGATIVE_DELAY } from '@/constants';
import { get{{Entity}} } from '@/api/modules/{{feature}}/{{resource}}';
import { useToast } from '@/composables/useToast';
import type { {{Entity}}Response } from '@/api/modules/{{feature}}/{{resource}}';

export const use{{Entity}}Store = defineStore('{{entity}}', () => {
  const toast = useToast();

  const {{entity}} = ref<Partial<{{Entity}}Response>>();
  const isLoading = ref<boolean>(true);

  const fetch{{Entity}} = async ({{entityId}}: number): Promise<void> => {
    isLoading.value = true;

    try {
      {{entity}}.value = await get{{Entity}}({ {{entityId}} });
    } catch (error) {
      toast.negative(error as string, TOAST_NEGATIVE_DELAY);
    } finally {
      isLoading.value = false;
    }
  };

  const reset = (): void => {
    {{entity}}.value = undefined;
    isLoading.value = false;
  };

  return {
    {{entity}}: readonly({{entity}}),
    isLoading: readonly(isLoading),
    fetch{{Entity}},
    reset,
  };
});
```

### API — `{{resource}}.api.ts`

One Swagger `*Api` class per file. Every function takes ONE typed object; no defaults for backend-required params (see `references/api-layer.md`).

```typescript
import { {{Resource}}Api, type Get{{Entity}}ResponseDto } from '@devops/contracts-api';
import request from '@/api/request';
import type { Get{{Entity}}Params } from './types';

const {{resource}}Api = new {{Resource}}Api(undefined, undefined, request);

const get{{Entity}} = async (params: Get{{Entity}}Params): Promise<Get{{Entity}}ResponseDto> => {
  const { {{entityId}} } = params;
  const response = await {{resource}}Api.{{resource}}ControllerGet({{entityId}});

  return response.data;
};

export { {{resource}}Api, get{{Entity}} };
```

### API — `types.ts`

```typescript
interface Get{{Entity}}Params {
  {{entityId}}: number;
}

export type { Get{{Entity}}Params };
```

### API — `index.ts`

```typescript
export * from './{{resource}}.api';
export * from './types';
```

### Page — `{{Entity}}Page/index.ts`

```typescript
import {{Entity}}Page from './{{Entity}}Page.vue';

export default {{Entity}}Page;
```

### Page — `{{Entity}}Page.vue`

Page only READS the store — never fetches (see `references/architecture.md`).

```vue
<template>
	<div class="{{entity}}-page">
		<!-- content -->
	</div>
</template>

<script setup lang="ts">
import { use{{Entity}}Store } from '@/stores/modules/{{feature}}/{{entity}}/{{entity}}.store';

const {{entity}}Store = use{{Entity}}Store();
</script>

<style scoped></style>
```

### Routes — `{{entity}}.routes.ts`

Layout route name `*.layout`, page route WITHOUT a `details` suffix.

```typescript
import { type RouteRecordRaw } from 'vue-router';

const {{entity}}Routes: RouteRecordRaw[] = [
  {
    path: ':{{entityId}}',
    name: '{{feature}}.{{entity}}.layout',
    component: () => import('@/layouts/{{feature}}/{{Entity}}Layout.vue'),
    redirect: { name: '{{feature}}.{{entity}}' },
    children: [
      {
        path: '',
        name: '{{feature}}.{{entity}}',
        component: () => import('@/pages/{{feature}}/{{Entity}}Page'),
        // add tab children here if `tabs` were provided
      },
    ],
  },
];

export default {{entity}}Routes;
```

## 4. Wire up

- **Store:** add `export * from './{{entity}}/{{entity}}.store';` to `src/stores/modules/{{feature}}/index.ts` (create the index if missing).
- **Routes:** ensure `{{entity}}Routes` is registered in the feature router aggregator (`src/router/modules/{{feature}}/index.ts`) and reachable from the root router.
- **Tabs:** for each provided tab, add a child route `{ path, name: '{{feature}}.{{entity}}.<tab>', component: () => import('@/pages/{{feature}}/{{Entity}}Page/components/tabs/<Tab>Tab') }` and create the tab component folder.

## 5. Adapt to the real Swagger client

The API template assumes a `{{resource}}ControllerGet({{entityId}})` method returning `Get{{Entity}}ResponseDto`. Open the actual class in `node_modules/@devops/contracts-api/api.ts` and match the real method name, parameter order, and DTO types. Mark `assertParamExists` params as required in `Get{{Entity}}Params`.

## 6. Validate & report

- `npm run lint-fix`
- `npm run type-check`

Report: list of files created, where routes/store were wired, and what business logic the caller still needs to fill in (fetch/update actions, page UI, tab content).
