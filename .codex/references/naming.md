# Naming & File Naming

## Conventions
- No abbreviations: `event` not `e` (trivial loop `i` is the only exception).
- Booleans: `is` / `has` / `should` / `can` prefix.
- Enums: singular, no `Enum` suffix (`JobStatus`, not `JobStatusEnum`).
- Constants: `UPPER_SNAKE_CASE`, typed; `as const` for objects.

## File naming
| Category             | Pattern                            | Example                 |
| -------------------- | ---------------------------------- | ----------------------- |
| Vue components       | PascalCase                         | `UserProfile.vue`       |
| Composables          | camelCase, `use` prefix            | `useAuth.ts`            |
| Library/plugin files | camelCase                          | `piniaStore.ts`         |
| Other files          | kebab-case                         | `date-formatter.ts`     |
| Type files           | `types.ts` / `*.types.ts`          | `user.types.ts`         |
| Utility files        | `utils.ts` / `*.utils.ts`          | `string.utils.ts`       |
| Constant files       | `constants.ts` / `*.constants.ts`  | `sort.constants.ts`     |
| API files            | `*.api.ts`                         | `assignments.api.ts`    |
| Mock files           | `*.mocks.ts`                       | `timeline.mocks.ts`     |
| Route files          | `*.routes.ts`                      | `dashboard.routes.ts`   |
| Store files          | `*.store.ts`                       | `database.store.ts`     |

## Branches & commits
- Branch: `feature/DO-{TICKET}-{description}` or `fix/DO-{TICKET}-{description}`
- Commit: `DO-{TICKET} Description (#PR)`
