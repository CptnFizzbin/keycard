/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.policy;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * An immutable, thread-safe lookup of a policy's rules by (action, subject)
 * pair. {@link #candidates} yields exactly the rules whose action and subject
 * match the queried pair - under the same wildcard semantics as
 * {@link Wildcards#matches} - from last-declared to first, so the first
 * candidate whose conditions match decides the check.
 */
final class RuleIndex {
    private static final int[] NONE = new int[0];

    private final List<PolicyDefinition.Rule> rules;
    private final Map<String, Map<String, int[]>> exactAction;
    private final Map<String, int[]> exactActionAnySubject;
    private final Map<String, int[]> anyActionExactSubject;
    private final int[] anyActionAnySubject;

    RuleIndex(List<PolicyDefinition.Rule> rules, WildcardToken anyAction, WildcardToken anySubject) {
        this.rules = List.copyOf(rules);

        Map<String, Map<String, List<Integer>>> exact = new HashMap<>();
        Map<String, List<Integer>> actionOnly = new HashMap<>();
        Map<String, List<Integer>> subjectOnly = new HashMap<>();
        List<Integer> both = new ArrayList<>();

        for (int i = 0; i < this.rules.size(); i++) {
            PolicyDefinition.Rule rule = this.rules.get(i);
            boolean wildAction = isWildcard(anyAction, rule.action());
            boolean wildSubject = isWildcard(anySubject, rule.subjectName());

            if (wildAction && wildSubject) {
                both.add(i);
            } else if (wildAction) {
                subjectOnly.computeIfAbsent(rule.subjectName(), k -> new ArrayList<>()).add(i);
            } else if (wildSubject) {
                actionOnly.computeIfAbsent(rule.action(), k -> new ArrayList<>()).add(i);
            } else {
                exact.computeIfAbsent(rule.action(), k -> new HashMap<>())
                    .computeIfAbsent(rule.subjectName(), k -> new ArrayList<>()).add(i);
            }
        }

        Map<String, Map<String, int[]>> frozenExact = new HashMap<>();
        exact.forEach((action, bySubject) -> frozenExact.put(action, freeze(bySubject)));
        this.exactAction = Map.copyOf(frozenExact);
        this.exactActionAnySubject = freeze(actionOnly);
        this.anyActionExactSubject = freeze(subjectOnly);
        this.anyActionAnySubject = toArray(both);
    }

    /** Returns the rules matching {@code action} and {@code subject}, last-declared first. */
    List<PolicyDefinition.Rule> candidates(String action, String subject) {
        Map<String, int[]> bySubject = exactAction.get(action);
        int[][] buckets = {
            bySubject != null ? bySubject.getOrDefault(subject, NONE) : NONE,
            exactActionAnySubject.getOrDefault(action, NONE),
            anyActionExactSubject.getOrDefault(subject, NONE),
            anyActionAnySubject,
        };

        // Every rule sits in exactly one bucket, so merging the four by
        // declaration index restores the cross-bucket order that
        // last-match-wins depends on (e.g. a wildcard rule declared between
        // two exact rules).
        int[] cursors = new int[buckets.length];
        int total = 0;
        for (int b = 0; b < buckets.length; b++) {
            cursors[b] = buckets[b].length - 1;
            total += buckets[b].length;
        }

        List<PolicyDefinition.Rule> result = new ArrayList<>(total);
        while (result.size() < total) {
            int pick = -1;
            for (int b = 0; b < buckets.length; b++) {
                if (cursors[b] >= 0 && (pick < 0 || buckets[b][cursors[b]] > buckets[pick][cursors[pick]])) {
                    pick = b;
                }
            }
            result.add(rules.get(buckets[pick][cursors[pick]--]));
        }
        return result;
    }

    // A rule whose value equals a disabled wildcard's former token stays in an
    // exact bucket, so the literal only ever matches itself (as in
    // Wildcards.matches).
    private static boolean isWildcard(WildcardToken any, String value) {
        return any instanceof WildcardToken.Named named && value.equals(named.token());
    }

    private static Map<String, int[]> freeze(Map<String, List<Integer>> buckets) {
        Map<String, int[]> frozen = new HashMap<>();
        buckets.forEach((key, indices) -> frozen.put(key, toArray(indices)));
        return Map.copyOf(frozen);
    }

    private static int[] toArray(List<Integer> indices) {
        return indices.stream().mapToInt(Integer::intValue).toArray();
    }
}
