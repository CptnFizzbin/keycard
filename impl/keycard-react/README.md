# @ot-engtools/keycard-react

React integration for [`@ot-engtools/keycard`](../keycard/README.md). Provides a
context provider, `Can` / `Cannot` gate components, a `usePolicy` hook, and
`createAppKeycard` for building a fully typed, app-specific permission surface.

---

## Installation

```bash
yarn add @ot-engtools/keycard-react @ot-engtools/keycard
```

Requires `react >= 18` as a peer dependency.

---

## Quick start

### 1. Create a typed keycard for your app

```ts
// src/keycard.ts
import { createAppKeycard } from '@ot-engtools/keycard-react';
import type { AppPolicy } from './policy.ts';

export const {
  Can,
  Cannot,
  PolicyProvider,
  usePolicy
} = createAppKeycard<AppPolicy>();
```

### 2. Provide the policy near the root

```tsx
import { PolicyProvider } from './keycard.ts';
import { buildPolicy } from './policy.ts';

function App() {
  const policy = buildPolicy(currentUser);

  return (
    <PolicyProvider policy={policy}>
      <Router />
    </PolicyProvider>
  );
}
```

### 3. Gate UI elements

```tsx
import { Can, Cannot } from './keycard.ts';
import { MergeRequest } from './subjects.ts';

function MergeRequestActions({ mr }) {
  return (
    <>
      <Can action="write" subject={MergeRequest}>
        <EditButton />
      </Can>

      <Cannot action="write" subject={MergeRequest}>
        <ReadOnlyBadge />
      </Cannot>
    </>
  );
}
```

---

## API

### `<PolicyProvider policy={...}>`

Provides a `Policy` to all descendant components. Mount once per authenticated
session, or re-mount with a new policy when the user's roles change.

| Prop     | Type      | Description                        |
|----------|-----------|------------------------------------|
| `policy` | `Policy`  | The active policy for the subtree. |

The standalone `PolicyProvider` is typed as `FC<PolicyProviderProps>` (not
generic) and accepts any `Policy`. Use the `PolicyProvider` returned by
`createAppKeycard` to have `policy` typed as your app's policy.

---

### `<Can action="..." subject={...}>`

Renders `children` only when the active policy permits `action` on `subject`.
Returns `null` when the check fails.

| Prop      | Type                      | Description                                              |
|-----------|---------------------------|----------------------------------------------------------|
| `action`  | `PolicyActions<TPolicy>`  | The action to check.                                     |
| `subject` | `PolicySubjects<TPolicy>` | The subject type (or wrapped instance) to check against. |

---

### `<Cannot action="..." subject={...}>`

The inverse of `<Can>` — renders `children` only when the active policy
**denies** `action` on `subject`. Returns `null` when the check passes.

---

### `usePolicy<TPolicy>()`

Returns the `Policy` from the nearest `PolicyProvider`. Throws if called outside
a provider so permission checks never silently fall through to a missing policy.

```ts
const policy = usePolicy<AppPolicy>();
policy.can('read', MergeRequest); // true / false
```

---

### `createAppKeycard<TPolicy>()`

Returns `{ Can, Cannot, PolicyProvider, usePolicy }` all pre-parameterized with
`TPolicy` (`PolicyProvider` is typed as `FC<PolicyProviderProps<TPolicy>>`).
Each member is the same runtime component/hook as the corresponding standalone
export — only the types differ. Eliminates the need for per-call generic annotations across the
application.

```ts
const {
  Can,
  Cannot,
  PolicyProvider,
  usePolicy
} = createAppKeycard<AppPolicy>();
```

The standalone `Can`, `Cannot`, `PolicyProvider`, and `usePolicy` exports
are also available for use with the base `Policy` type when a typed keycard is
not needed.

