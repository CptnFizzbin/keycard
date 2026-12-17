/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { AnySubject } from "./subject.ts"

/**
 * Infers the union of `Subject` types expected by `PolicyBuilder`/`Policy`
 * from a subjects map, so callers don't have to spell out
 * `typeof Subjects[keyof typeof Subjects]` by hand.
 *
 * @example
 * const Subjects = {
 *   Article: createSubject<{ id: number }>("Article"),
 * } as const;
 *
 * type AppSubjects = InferSubjects<typeof Subjects>;
 * new PolicyBuilder<AppActions, AppSubjects>()
 */
export type InferSubjects<T extends Record<string, AnySubject>> = T[keyof T]
