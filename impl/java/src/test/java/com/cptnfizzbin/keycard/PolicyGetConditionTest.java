/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard;

import com.cptnfizzbin.keycard.action.Action;
import com.cptnfizzbin.keycard.action.ActionCatalog;
import com.cptnfizzbin.keycard.conditions.Condition;
import com.cptnfizzbin.keycard.conditions.ConditionResolver;
import com.cptnfizzbin.keycard.policy.Policy;
import com.cptnfizzbin.keycard.policy.PolicyDefinition;
import com.cptnfizzbin.keycard.subject.Subject;
import com.cptnfizzbin.keycard.subject.SubjectCatalog;
import org.junit.Test;

import java.util.List;
import java.util.Map;

import static org.junit.Assert.assertEquals;

public class PolicyGetConditionTest {
    private static final Action READ = new Action("Read");
    private static final Subject<Map<String, Object>, ?> ARTICLE = new Subject<>("Article");

    private static PolicyDefinition.Rule rule(String effect, String action, String subject) {
        return new PolicyDefinition.Rule(effect, action, subject);
    }

    private static PolicyDefinition.Rule rule(String effect, String action, String subject, Map<String, Object> conditions) {
        return new PolicyDefinition.Rule(effect, action, subject, conditions);
    }

    private static Policy policyOf(PolicyDefinition.Rule... rules) {
        return new Policy(new PolicyDefinition().version("0.1").rules(List.of(rules)));
    }

    private static Map<String, Object> conditionOf(Policy policy) {
        return policy.getCondition(READ, ARTICLE).toMap();
    }

    @Test
    public void isNeverWhenNoRuleMatches() {
        Policy policy = policyOf(rule("allow", "Update", "Article"), rule("allow", "Read", "Comment"));

        assertEquals(Map.of("$never", true), conditionOf(policy));
    }

    @Test
    public void isAlwaysForAnUnconditionalAllow() {
        Policy policy = policyOf(rule("allow", "Read", "Article"));

        assertEquals(Map.of("$always", true), conditionOf(policy));
    }

    @Test
    public void isASingleMatchingRulesOwnCondition() {
        Policy policy = policyOf(rule("allow", "Read", "Article", Map.of("ownerId", 1)));

        assertEquals(Map.of("ownerId", 1), conditionOf(policy));
    }

    @Test
    public void orsAllowRulesTogether() {
        Policy policy = policyOf(
            rule("allow", "Read", "Article", Map.of("status", "published")),
            rule("allow", "Read", "Article", Map.of("ownerId", 7))
        );

        assertEquals(
            Map.of("$or", List.of(Map.of("status", "published"), Map.of("ownerId", 7))),
            conditionOf(policy)
        );
    }

    @Test
    public void flattensNestedOrsAcrossThreeAllowRules() {
        Policy policy = policyOf(
            rule("allow", "Read", "Article", Map.of("status", "published")),
            rule("allow", "Read", "Article", Map.of("ownerId", 7)),
            rule("allow", "Read", "Article", Map.of("ownerId", 8))
        );

        assertEquals(
            Map.of("$or", List.of(Map.of("status", "published"), Map.of("ownerId", 7), Map.of("ownerId", 8))),
            conditionOf(policy)
        );
    }

    @Test
    public void aDenyRuleNegatesItsConditionOverTheRulesBeforeItButNotAfter() {
        // Arrange
        Policy policy = policyOf(
            rule("allow", "Read", "Article"),
            rule("deny", "Read", "Article", Map.of("status", "archived")),
            rule("allow", "Read", "Article", Map.of("ownerId", 7))
        );

        // Act
        Map<String, Object> condition = conditionOf(policy);

        // Assert
        assertEquals(
            Map.of("$or", List.of(Map.of("$not", Map.of("status", "archived")), Map.of("ownerId", 7))),
            condition
        );
    }

    @Test
    public void andsSuccessiveDenyRules() {
        Policy policy = policyOf(
            rule("allow", "Read", "Article", Map.of("ownerId", 7)),
            rule("deny", "Read", "Article", Map.of("status", "archived")),
            rule("deny", "Read", "Article", Map.of("status", "draft"))
        );

        assertEquals(
            Map.of("$and", List.of(
                Map.of("ownerId", 7),
                Map.of("$not", Map.of("status", "archived")),
                Map.of("$not", Map.of("status", "draft"))
            )),
            conditionOf(policy)
        );
    }

    @Test
    public void anUnconditionalRuleDiscardsEveryRuleBeforeIt() {
        Policy policy = policyOf(
            rule("allow", "Read", "Article", Map.of("ownerId", 7)),
            rule("deny", "Read", "_ANY_"),
            rule("allow", "Read", "Article", Map.of("status", "published"))
        );

        assertEquals(Map.of("status", "published"), conditionOf(policy));
    }

    @Test
    public void treatsAnEmptyAndOrRuleConditionLikeAlwaysNever() {
        Policy policy = policyOf(
            rule("allow", "Read", "Article", Map.of("ownerId", 7)),
            rule("deny", "Read", "Article", Map.of("$and", List.of())),
            rule("allow", "Read", "Article", Map.of("$or", List.of()))
        );

        assertEquals(Map.of("$never", true), conditionOf(policy));
    }

    @Test
    public void foldsAlwaysAndNeverRuleConditions() {
        Policy policy = policyOf(
            rule("allow", "Read", "Article", Map.of("$always", true)),
            rule("deny", "Read", "Article", Map.of("$never", true))
        );

        assertEquals(Map.of("$always", true), conditionOf(policy));
    }

    @Test
    public void includesWildcardRulesAndHonorsADisabledWildcard() {
        // Arrange
        PolicyDefinition definition = new PolicyDefinition()
            .version("0.1")
            .meta(new PolicyDefinition.Meta().disableAnySubject())
            .rules(List.of(
                rule("allow", "_ANY_", "Article", Map.of("ownerId", 1)),
                rule("allow", "Read", "_ANY_")
            ));
        Policy policy = new Policy(definition);

        // Act
        Map<String, Object> condition = conditionOf(policy);

        // Assert
        assertEquals(Map.of("ownerId", 1), condition);
    }

    @Test
    public void resolvesCatalogNamesLikeCan() {
        // Arrange
        Action read = new Action();
        Subject<Map<String, Object>, ?> article = new Subject<>();
        KeycardConfig config = new KeycardConfig()
            .actions(new ActionCatalog().add("Read", read))
            .subjects(new SubjectCatalog().add("Article", article));
        Policy policy = new Policy(
            new PolicyDefinition().version("0.1").rules(List.of(rule("allow", "Read", "Article", Map.of("ownerId", 7)))),
            config
        );

        // Act
        Condition<Map<String, Object>> condition = policy.getCondition(read, article);

        // Assert
        assertEquals(Map.of("ownerId", 7), condition.toMap());
    }

    @Test
    public void evaluatesLikeCan() {
        Policy policy = policyOf(
            rule("allow", "Read", "Article"),
            rule("deny", "Read", "Article", Map.of("status", "archived")),
            rule("allow", "Read", "Article", Map.of("ownerId", 7))
        );
        Condition<Map<String, Object>> condition = policy.getCondition(READ, ARTICLE);
        ConditionResolver resolver = new ConditionResolver();

        List<Map<String, Object>> claimsCases = List.of(
            Map.of("ownerId", 7, "status", "archived"),
            Map.of("ownerId", 1, "status", "archived"),
            Map.of("ownerId", 1, "status", "published"),
            Map.of("ownerId", 1),
            Map.of()
        );
        List<Boolean> expected = List.of(true, false, true, true, true);

        for (int i = 0; i < claimsCases.size(); i++) {
            Map<String, Object> claims = claimsCases.get(i);
            assertEquals("getCondition for " + claims, expected.get(i), resolver.evaluate(claims, condition));
            assertEquals("can for " + claims, expected.get(i), policy.can(READ, ARTICLE.wrap(claims)));
        }
    }
}
