---
title: React
sidebar_label: React
slug: /react
---

# KeyCard for React

[React](https://react.dev) bindings for a KeyCard [`Policy`](./api-reference.md):
a context provider, `Can` / `Cannot` gate components, a `usePolicy` hook, and
`createAppKeycard` for getting all of them typed for your application's policy.

## Installation

```bash
npm install @cptn-fizzbin/keycard-js-core @cptn-fizzbin/keycard-js-react react
```

Requires `react` 18 or later as a peer dependency.

## Usage

### 1. Create a typed keycard for your app

```typescript
// keycard.ts
import { createAction, createSubject } from "@cptn-fizzbin/keycard-js-core"
import type { Policy } from "@cptn-fizzbin/keycard-js-core"
import { createAppKeycard } from "@cptn-fizzbin/keycard-js-react"

export const read = createAction("read")
export const write = createAction("write")
export const Article = createSubject<{ authorId: string }>("article")

export type AppPolicy = Policy<typeof read | typeof write, typeof Article>

export const { Can, Cannot, PolicyProvider, usePolicy } = createAppKeycard<AppPolicy>()
```

### 2. Provide the policy near the root

```tsx
import { PolicyProvider } from "./keycard.ts"

function App({ policy }: { policy: AppPolicy }) {
  return (
    <PolicyProvider policy={policy}>
      <Router />
    </PolicyProvider>
  )
}
```

### 3. Gate UI elements

```tsx
import { Article, Can, Cannot, write } from "./keycard.ts"

function ArticleActions({ article }: { article: { authorId: string } }) {
  return (
    <>
      <Can action={write} subject={Article.wrap(article)}>
        <EditButton />
      </Can>
      <Cannot action={write} subject={Article.wrap(article)}>
        <ReadOnlyBadge />
      </Cannot>
    </>
  )
}
```

## API

### `<PolicyProvider policy={...}>`

Provides a `Policy` to all descendant components. Mount once per authenticated
session, or re-mount with a new policy when the user's permissions change. The
standalone `PolicyProvider` accepts any `Policy`; the one returned by
`createAppKeycard` types `policy` as your application's policy.

### `<Can action={...} subject={...}>` / `<Cannot action={...} subject={...}>`

`Can` renders its children only when the active policy permits `action` on
`subject`; `Cannot` only when it denies it. Otherwise they render nothing.
`subject` is a subject type or a wrapped instance, as for `Policy.can`.

### `usePolicy<TPolicy>()`

Returns the `Policy` from the nearest `PolicyProvider`. Throws when called
outside a provider, so permission checks never silently fall through to a
missing policy.

```typescript
const policy = usePolicy<AppPolicy>()
policy.can(read, Article)
```

### `createAppKeycard<TPolicy>()`

Returns `{ Can, Cannot, PolicyProvider, usePolicy }` typed for `TPolicy`, so
call sites need no generic annotations. Each member is the same component or
hook as the matching standalone export; only the types differ.
