/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { RuleTuple } from "./policyDefinition.ts"
import type { DISABLED } from "./wildcards.ts"

// Every action (or subject) name that no rule mentions explicitly is matched
// by exactly the same rules - the wildcard ones - so all such names share one
// cache slot and the cache stays bounded by the policy's own vocabulary
// rather than by whatever names callers happen to query.
const UNLISTED: unique symbol = Symbol("keycard:unlisted-name")

type NameKey = string | typeof UNLISTED

/**
 * A policy's rules looked up by action/subject name pair. Each lookup returns
 * exactly the rules a full scan would match - exact and wildcard alike - in
 * declaration order, so last-matching-rule-wins evaluation is unaffected.
 */
export class RuleIndex {
  private readonly buckets = new Map<string, Map<string, number[]>>()
  private readonly listedSubjects = new Set<string>()
  private readonly candidates = new Map<NameKey, Map<NameKey, readonly RuleTuple[]>>()

  /**
   * @param rules the policy's rules in declaration order; they must not be mutated afterwards.
   * @param anyAction the action wildcard token, or `DISABLED` if the policy has none.
   * @param anySubject the subject wildcard token, or `DISABLED` if the policy has none.
   */
  constructor(
    private readonly rules: readonly RuleTuple[],
    private readonly anyAction: string | typeof DISABLED,
    private readonly anySubject: string | typeof DISABLED,
  ) {
    rules.forEach(([, action, subject], index) => {
      let bySubject = this.buckets.get(action)
      if (!bySubject) this.buckets.set(action, bySubject = new Map())
      let indices = bySubject.get(subject)
      if (!indices) bySubject.set(subject, indices = [])
      indices.push(index)
      if (subject !== anySubject) this.listedSubjects.add(subject)
    })
  }

  /** Returns the rules whose action and subject match the given names, wildcards included, in declaration order. */
  matching(actionName: string, subjectName: string): readonly RuleTuple[] {
    const actionKey = this.actionKey(actionName)
    const subjectKey = this.subjectKey(subjectName)

    let bySubject = this.candidates.get(actionKey)
    if (!bySubject) this.candidates.set(actionKey, bySubject = new Map())
    let rules = bySubject.get(subjectKey)
    if (!rules) bySubject.set(subjectKey, rules = this.collect(actionKey, subjectKey))
    return rules
  }

  private actionKey(name: string): NameKey {
    // A name equal to the wildcard token matches only the wildcard rules,
    // which is what UNLISTED already selects.
    return name !== this.anyAction && this.buckets.has(name) ? name : UNLISTED
  }

  private subjectKey(name: string): NameKey {
    return name !== this.anySubject && this.listedSubjects.has(name) ? name : UNLISTED
  }

  private collect(actionKey: NameKey, subjectKey: NameKey): readonly RuleTuple[] {
    const actionNames = [actionKey, this.anyAction].filter((key) => typeof key === "string")
    const subjectNames = [subjectKey, this.anySubject].filter((key) => typeof key === "string")

    const indices: number[] = []
    for (const action of actionNames) {
      const bySubject = this.buckets.get(action)
      if (!bySubject) continue
      for (const subject of subjectNames) {
        indices.push(...bySubject.get(subject) ?? [])
      }
    }
    // Buckets are each in declaration order, but a wildcard rule declared
    // between two exact rules must stay between them once merged.
    indices.sort((a, b) => a - b)
    return indices.map((index) => this.rules[index])
  }
}
