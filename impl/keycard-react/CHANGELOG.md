# @ot-engtools/keycard-react

## 0.3.1

### Patch Changes

- Update Actions and Subjects to use their explict name when provided
- Updated `@ot-engtools/keycard` to version `0.4.1`

## 0.3.0

### Minor Changes

- Accept both v1 (`@ot-engtools/keycard/v1`) and deprecated v0 (`@ot-engtools/keycard`) policies in Express and React. Express checks against a v1 policy throw v1 `PolicyError`s. `@ot-engtools/keycard/v1` now exports `AnyPolicy`, `AnyPolicyActions`, `AnyPolicySubjects` and `AnyPolicyCheck`.

### Patch Changes

- Updated `@ot-engtools/keycard` to version `0.4.0`

## 0.2.2

### Patch Changes

- Updated `@ot-engtools/keycard` to version `0.3.0`

## 0.2.1

### Patch Changes

- Update to latest dependencies
- Updated `@ot-engtools/keycard` to version `0.2.1`

## 0.2.0

### Minor Changes

- Publish both ESM and CommonJS builds (with matching `.d.mts`/`.d.cts` types).

### Patch Changes

- Updated `@ot-engtools/keycard` to version `0.2.0`

## 0.1.4

### Patch Changes

- Fix `createAppKeycard`, which returned `Can` for `Cannot` and `PolicyProvider`. `AppKeycard.PolicyProvider`
  > is now typed with `PolicyProviderProps<TPolicy>`.
- Updated `@ot-engtools/keycard` to version `0.1.5`

## 0.1.3

### Patch Changes

- Update to support node ^24.22.1 or >=26.12.1
- Update dependencies
- Update TS Config files
- Standardize path aliases in package.json
- Updated `@ot-engtools/keycard` to version `0.1.4`

## 0.1.2

### Patch Changes

- Pare-down tsconfig.json files
- Updated `@ot-engtools/keycard` to version `0.1.2`

## 0.1.1

### Patch Changes

- Add eslint as dev dependency
- Use tsdown to build package

### Dependency Updates

- Updated `@ot-engtools/keycard` to version `0.1.1`

## 0.1.0

### Minor Changes

- 46b3e26: Release initial version

### Patch Changes

- Updated dependencies [46b3e26]
- Updated dependencies [6e2c94d]
- Updated dependencies [6e2c94d]
  - @ot-engtools/keycard@0.1.0
