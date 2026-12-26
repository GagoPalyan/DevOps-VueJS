# Vue Components & Styling

ESLint enforces block order (`<template>`→`<script>`→`<style>`), `<script setup lang="ts">` only (no Options API), type-based `defineProps`/`defineEmits` (props before emits), hyphenated template attrs/events, PascalCase component tags, `<style scoped>`. The items below are what the linter can't express.

## Script internal order
Types → `defineProps` → `defineEmits` → hooks (`useRouter`/stores/composables) → state (`ref`/`reactive`/constants) → `computed` → functions (business logic first, then helpers/handlers) → watchers → lifecycle (`onMounted`…).

## `v-model` wrappers — computed setter
When a wrapper proxies `v-model`, use a `computed` with `get`/`set` — never `ref` + `watch` + manual handler.
```vue
<script setup lang="ts">
const props = defineProps<{ modelValue?: string }>();
const emit = defineEmits<{ (event: 'update:modelValue', value: string | undefined): void }>();

const localValue = computed<string | undefined>({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value),
});
</script>
```

## Styling
- **No inline styles** — use CSS classes, PrimeVue `pt` prop, or `v-bind()` in `<style>`.
- **SCSS:** never hardcode colors/spacing — use SCSS or Design-System variables. BEM classes (`block__element--modifier`).
- Global mixins/animations are injected via `additionalData` in `vite.config` — use them, don't redefine.

## i18n
`t()` is exported from `src/plugins/i18n.ts` (not `$t`). Locale strings live in `src/locales/`.
