/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.policy;

import org.junit.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

import static org.junit.Assert.assertEquals;

public class RuleIndexTest {
    private static final List<String> ACTIONS = List.of("Read", "Update", "_ANY_", "*");
    private static final List<String> SUBJECTS = List.of("Article", "Comment", "_ANY_", "*");
    private static final List<WildcardToken> TOKENS = List.of(
        new WildcardToken.Named("_ANY_"), new WildcardToken.Named("*"), WildcardToken.DISABLED
    );

    @Test
    public void candidatesMatchALinearScanForEveryPairAndWildcardSetting() {
        Random random = new Random(42);

        for (int run = 0; run < 200; run++) {
            List<PolicyDefinition.Rule> rules = new ArrayList<>();
            int size = random.nextInt(12);
            for (int i = 0; i < size; i++) {
                rules.add(new PolicyDefinition.Rule(
                    random.nextBoolean() ? "allow" : "deny",
                    ACTIONS.get(random.nextInt(ACTIONS.size())),
                    SUBJECTS.get(random.nextInt(SUBJECTS.size()))
                ));
            }

            for (WildcardToken anyAction : TOKENS) {
                for (WildcardToken anySubject : TOKENS) {
                    RuleIndex index = new RuleIndex(rules, anyAction, anySubject);

                    for (String action : List.of("Read", "Update", "Delete", "_ANY_", "*")) {
                        for (String subject : List.of("Article", "Comment", "User", "_ANY_", "*")) {
                            assertEquals(
                                "rules=" + rules + " anyAction=" + anyAction + " anySubject=" + anySubject
                                    + " query=(" + action + ", " + subject + ")",
                                linearScan(rules, anyAction, anySubject, action, subject),
                                index.candidates(action, subject)
                            );
                        }
                    }
                }
            }
        }
    }

    private static List<PolicyDefinition.Rule> linearScan(
        List<PolicyDefinition.Rule> rules, WildcardToken anyAction, WildcardToken anySubject, String action, String subject
    ) {
        List<PolicyDefinition.Rule> matching = new ArrayList<>();
        for (int i = rules.size() - 1; i >= 0; i--) {
            PolicyDefinition.Rule rule = rules.get(i);
            if (Wildcards.matches(action, rule.action(), anyAction) && Wildcards.matches(subject, rule.subjectName(), anySubject)) {
                matching.add(rule);
            }
        }
        return matching;
    }
}
