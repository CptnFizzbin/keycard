/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard;

import com.cptnfizzbin.keycard.action.Action;
import com.cptnfizzbin.keycard.builder.PolicyBuilder;
import com.cptnfizzbin.keycard.conditions.Condition;
import com.cptnfizzbin.keycard.conditions.Operator;
import com.cptnfizzbin.keycard.errors.PolicyException;
import com.cptnfizzbin.keycard.policy.Policy;
import com.cptnfizzbin.keycard.policy.PolicyDefinition;
import com.cptnfizzbin.keycard.subject.Subject;
import lombok.AllArgsConstructor;
import lombok.Getter;
import org.junit.Test;

import java.util.List;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

public class PolicyTest {
    @Getter
    @AllArgsConstructor
    static class Article {
        private final int id;
        private final int ownerId;
        private final String status;
    }

    @Test
    public void testCanCheckByDefinition() {
        Subject<Article, ?> article = new Subject<>("Article");
        Action create = new Action("Create");

        Policy policy = new PolicyBuilder()
            .allow(create, article)
            .build();

        assertTrue(policy.can(create, article));
    }

    @Test
    public void testCanCheckByReference() {
        Subject<Article, ?> article = new Subject<>("Article");
        Action update = new Action("Update");

        Article data = new Article(1, 42, "published");
        Policy policy = new PolicyBuilder()
            .allow(update, article, Condition.eq(Article::getOwnerId, 42))
            .build();

        assertTrue(policy.can(update, article.wrap(data)));
    }

    @Test
    public void testCannotCheck() {
        Subject<Article, ?> article = new Subject<>("Article");
        Action delete = new Action("Delete");

        Policy policy = new PolicyBuilder()
            .deny(delete, article)
            .build();

        assertTrue(policy.cannot(delete, article));
    }

    @Test
    public void testRequireAllowed() {
        Subject<Article, ?> article = new Subject<>("Article");
        Action create = new Action("Create");

        Policy policy = new PolicyBuilder()
            .allow(create, article)
            .build();

        // Should not throw
        policy.require(create, article);
    }

    @Test(expected = PolicyException.class)
    public void testRequireDenied() {
        Subject<Article, ?> article = new Subject<>("Article");
        Action delete = new Action("Delete");

        Policy policy = new PolicyBuilder()
            .deny(delete, article)
            .build();

        policy.require(delete, article);
    }

    @Test
    public void testDenyOverridesAllow() {
        Subject<Article, ?> article = new Subject<>("Article");
        Action delete = new Action("Delete");

        Policy policy = new PolicyBuilder()
            .allow(delete, article)
            .deny(delete, article)
            .build();

        assertFalse(policy.can(delete, article));
        assertTrue(policy.cannot(delete, article));
    }

    @Test
    public void testDenyWithConditionOnlyOverridesWhenItMatches() {
        Subject<Article, ?> article = new Subject<>("Article");
        Action delete = new Action("Delete");

        Policy policy = new PolicyBuilder()
            .allow(delete, article)
            .deny(delete, article, Condition.eq(Article::getStatus, "archived"))
            .build();

        assertFalse(policy.can(delete, article.wrap(new Article(1, 1, "archived"))));
        assertTrue(policy.can(delete, article.wrap(new Article(1, 1, "published"))));
    }

    @Test
    public void testLastRuleWinsReopensWhatAnEarlierDenyClosed() {
        Subject<Article, ?> article = new Subject<>("Article");
        Action delete = new Action("Delete");

        Policy policy = new PolicyBuilder()
            .deny(delete, article)
            .allow(delete, article)
            .build();

        assertTrue(policy.can(delete, article));
    }

    @Test
    public void alwaysRequiresActionAndSubject() {
        Subject<Article, ?> article = new Subject<>("Article");
        Action read = new Action("Read");
        Action update = new Action("Update");

        Policy policy = new PolicyBuilder()
            .allow(read, article)
            .allow(update, article, Condition.eq(Article::getOwnerId, 42))
            .build();

        assertTrue(policy.can(read, article));
        assertFalse(policy.cannot(read, article));
        policy.require(read, article); // should not throw

        Article owned = new Article(1, 42, "published");
        assertTrue(policy.can(update, article.wrap(owned)));

        Article notOwned = new Article(1, 1, "published");
        assertFalse(policy.can(update, article.wrap(notOwned)));
    }

    @Test
    public void builderSuppliedOperatorsCarryThroughToTheBuiltPolicy() {
        Subject<Article, ?> article = new Subject<>("Article");
        Action delete = new Action("Delete");

        KeycardConfig config = new KeycardConfig();
        config.operators().add(Operator.of("$hasRole", (subject, value, ctx) -> "admin".equals(value)));

        Policy policy = new PolicyBuilder(config)
            .deny(delete, article)
            .allow(delete, article, Condition.op("$hasRole", "admin"))
            .build();

        assertTrue(policy.can(delete, article.wrap(new Article(1, 1, "published"))));
    }

    // --- Rule lookup by (action, subject) pair ---

    private static Policy policyOf(PolicyDefinition.Meta meta, PolicyDefinition.Rule... rules) {
        return new Policy(new PolicyDefinition().meta(meta).rules(List.of(rules)));
    }

    private static PolicyDefinition.Rule rule(String effect, String action, String subject) {
        return new PolicyDefinition.Rule(effect, action, subject);
    }

    @Test
    public void wildcardRuleDeclaredBetweenExactRulesKeepsItsPlaceInLastMatchWins() {
        Policy policy = policyOf(null,
            rule("allow", "Read", "Article"),
            rule("deny", "_ANY_", "Article"),
            rule("allow", "Update", "Article"),
            rule("deny", "Update", "_ANY_")
        );

        assertFalse(policy.can(new Action("Read"), new Subject<>("Article")));
        assertFalse(policy.can(new Action("Update"), new Subject<>("Article")));
        assertFalse(policy.can(new Action("Delete"), new Subject<>("Article")));
        assertFalse(policy.can(new Action("Update"), new Subject<>("Comment")));
    }

    @Test
    public void exactRuleDeclaredAfterWildcardRulesOverridesThem() {
        Policy policy = policyOf(null,
            rule("deny", "_ANY_", "_ANY_"),
            rule("allow", "_ANY_", "Article"),
            rule("deny", "Delete", "_ANY_"),
            rule("allow", "Delete", "Article")
        );

        assertTrue(policy.can(new Action("Delete"), new Subject<>("Article")));
        assertTrue(policy.can(new Action("Read"), new Subject<>("Article")));
        assertFalse(policy.can(new Action("Delete"), new Subject<>("Comment")));
        assertFalse(policy.can(new Action("Read"), new Subject<>("Comment")));
    }

    @Test
    public void customWildcardTokensAreIndexedAsWildcards() {
        PolicyDefinition.Meta meta = new PolicyDefinition.Meta().anyAction("*").anySubject("all");
        Policy policy = policyOf(meta,
            rule("allow", "*", "Article"),
            rule("deny", "Read", "all"),
            rule("allow", "_ANY_", "Comment")
        );

        assertTrue(policy.can(new Action("Update"), new Subject<>("Article")));
        assertFalse(policy.can(new Action("Read"), new Subject<>("Article")));
        // "_ANY_" is an ordinary action name once a custom token is declared.
        assertFalse(policy.can(new Action("Update"), new Subject<>("Comment")));
        assertTrue(policy.can(new Action("_ANY_"), new Subject<>("Comment")));
    }

    @Test
    public void disabledWildcardsLeaveTheLiteralTokenAsAnOrdinaryName() {
        PolicyDefinition.Meta meta = new PolicyDefinition.Meta().disableAnyAction().disableAnySubject();
        Policy policy = policyOf(meta,
            rule("allow", "_ANY_", "Article"),
            rule("allow", "Read", "_ANY_"),
            rule("deny", "_ANY_", "_ANY_")
        );

        assertFalse(policy.can(new Action("Read"), new Subject<>("Article")));
        assertTrue(policy.can(new Action("_ANY_"), new Subject<>("Article")));
        assertTrue(policy.can(new Action("Read"), new Subject<>("_ANY_")));
        assertFalse(policy.can(new Action("_ANY_"), new Subject<>("_ANY_")));
        assertFalse(policy.can(new Action("Update"), new Subject<>("Comment")));
    }

    @Test
    public void pairWithNoMatchingRulesIsDenied() {
        Policy policy = policyOf(null,
            rule("allow", "Read", "Article"),
            rule("allow", "Update", "Comment")
        );

        assertTrue(policy.cannot(new Action("Read"), new Subject<>("Comment")));
        assertTrue(policy.cannot(new Action("Delete"), new Subject<>("Article")));
        assertTrue(policy.cannot(new Action("Delete"), new Subject<>("User")));
        assertTrue(policyOf(null).cannot(new Action("Read"), new Subject<>("Article")));
    }

    @Test
    public void definitionKeepsTheRulesInDeclarationOrder() {
        List<PolicyDefinition.Rule> rules = List.of(
            rule("allow", "Read", "Article"),
            rule("deny", "_ANY_", "_ANY_"),
            rule("allow", "Read", "_ANY_")
        );
        Policy policy = new Policy(new PolicyDefinition().rules(rules));

        assertEquals(rules, policy.getDefinition().rules());
    }
}
