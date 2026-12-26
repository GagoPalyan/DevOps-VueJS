# API Layer

The API layer in `src/api/` mirrors the backend Swagger module structure 1:1. Every method takes exactly one typed input object. Defaults for backend-required fields are the consumer's responsibility, never the API layer's.

## 1. Folder mapping (1:1 with Swagger)

- One Swagger `*Api` class per folder. Folder name = kebab-case of the class name minus the `Api` suffix (e.g. `ConflictsComponentsApi` → `conflicts-components/`).
- Each folder contains `index.ts`, `<name>.api.ts`, and (when methods take inputs) `types.ts`.
- `index.ts` re-exports both the public API functions and the param/body interfaces.

```
src/api/modules/branches/commits/
├── index.ts          # re-exports public API + types
├── commits.api.ts    # one Swagger Api class
└── types.ts          # <Method>Params / <Method>Body interfaces
```

**Violations:**

- A single `*.api.ts` file with multiple `new <Swagger>Api(...)` instantiations.
- Folder name that does not match the Swagger class.
- Same Swagger class duplicated across multiple folders.

## 2. Single-object method signature

Every exported function takes exactly one argument — a typed `params` (or `body`) object. Destructure inside the body and forward positionally to the generated client.

```typescript
// ✅
import {
	CommitsApi,
	type GetCommitsListResponseDto,
} from '@devops/contracts-api';
import request from '@/api/request';
import type { GetCommitsParams } from './types';

const commitsApi = new CommitsApi(undefined, undefined, request);

const getCommits = async (
	params: GetCommitsParams,
): Promise<GetCommitsListResponseDto> => {
	const { branchId, limit, offset, search } = params;
	const response = await commitsApi.commitsControllerList(
		branchId,
		limit,
		offset,
		search,
	);
	return response.data;
};

export { commitsApi, getCommits };
```

**Violations:**

- Positional combos: `getCommitChangedComponent(commitId, componentId)`.
- Primitives: `getPullRequestsGrouped(branchIds, limit, …)`.
- `updatePullRequestActivity(activityId, body)` — should be `updatePullRequestActivity({ activityId, body })`.

## 3. No API-layer defaults for backend-required fields

If the generated client calls `assertParamExists` for a param (see `node_modules/@devops/contracts-api/api.ts`), the FE interface MUST mark it as required (no `?`) and the API function MUST NOT supply a default with `??`, `||`, or non-null `!`. Defaults belong to the consumer (store / composable / component).

```typescript
// ❌ API-layer defaults for backend-required fields
branchesApi.branchesControllerList(
	orderBy ?? 'Id',
	sort ?? 'DESC',
	offset || 0,
	limit || 0,
);
```

## 4. Explicit, exported param interfaces

- Interfaces live in `./types.ts`, named `<Method>Params` / `<Method>Body`, re-exported from `./index.ts`.
- No inline anonymous param objects in the function signature.
- No `any`. Body DTOs come from `@devops/contracts-api` — do not duplicate them locally.
- Required field in the interface ⇔ required in Swagger.

## 5. One Swagger Api class per file

Never instantiate two or more `new <Swagger>Api(...)` clients in the same file. Split the folder along the Swagger module boundary instead.
