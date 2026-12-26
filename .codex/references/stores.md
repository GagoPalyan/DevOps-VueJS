# Pinia Stores

- Setup-function syntax with `defineStore`.
- Actions suffixed with `Action` (`fetchBranchAction`, `setBranchAction`).
- `persist` option for localStorage-persisted state.
- **Single-entity** stores: NO `persist` (e.g. `organization.store.ts`, `pipeline.store.ts`).
- **List-level** stores: MAY `persist` (e.g. `organizations.store.ts`, `pipelines.store.ts`).
- Export via the feature's `index.ts`.
- Location: `src/stores/core/` (global: auth, theme, loader, feature-flags, analytics, database) and `src/stores/modules/<feature>/` (feature: branches, pipelines, pull-requests, organizations, dashboard).

```typescript
export const useExampleStore = defineStore('example', () => {
  const data = ref<Item[]>([]);

  const fetchAction = async (): Promise<void> => {
    data.value = await api.getItems();
  };

  return { data, fetchAction };
});
```
