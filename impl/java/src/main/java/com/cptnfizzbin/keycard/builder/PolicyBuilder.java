/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.builder;

import com.cptnfizzbin.keycard.KeycardConfig;
import com.cptnfizzbin.keycard.action.Action;
import com.cptnfizzbin.keycard.conditions.Condition;
import com.cptnfizzbin.keycard.errors.PolicyArgumentException;
import com.cptnfizzbin.keycard.lib.Catalog;
import com.cptnfizzbin.keycard.policy.Policy;
import com.cptnfizzbin.keycard.policy.PolicyDefinition;
import com.cptnfizzbin.keycard.policy.Wildcards;
import com.cptnfizzbin.keycard.policy.WildcardToken;
import com.cptnfizzbin.keycard.subject.Subject;
import lombok.NonNull;
import org.jetbrains.annotations.NotNull;
import org.jetbrains.annotations.Nullable;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Builds a {@link PolicyDefinition} rule by rule. {@link #buildDef()} derives
 * {@code meta.actions}/{@code meta.subjects}/{@code meta.operators} from what
 * {@link #allow}/{@link #deny} used and what {@code operators} registered, so
 * there is no hand-maintained catalog to keep in sync. {@link KeycardConfig}'s
 * {@code actions}/{@code subjects} declare additional vocabulary up front; its
 * {@code anyAction}/{@code anySubject} declare the wildcard tokens, which
 * can't be inferred from usage.
 */
public class PolicyBuilder {
    private final List<PolicyDefinition.Rule> rules = new ArrayList<>();
    private final Set<String> actionsUsed = new LinkedHashSet<>();
    private final Set<String> subjectsUsed = new LinkedHashSet<>();

    @NotNull
    private final KeycardConfig config;

    private final Catalog.Resolution actionResolution;
    private final Catalog.Resolution subjectResolution;

    public PolicyBuilder() {
        this(new KeycardConfig());
    }

    public PolicyBuilder(@NonNull KeycardConfig config) {
        this.config = config;
        this.actionResolution = Catalog.build(config.actions().asMap(), Action::name, Action::dynamic, "action");
        this.subjectResolution = Catalog.build(config.subjects().asMap(), Subject::name, Subject::dynamic, "subject");
        // Read for their side effect: an unregistered dynamic wildcard throws
        // here rather than at the first allow()/deny() or buildDef().
        config.anyAction();
        config.anySubject();
    }

    public PolicyBuilder allow(Action action, Subject<?, ?> subject) {
        return allow(action, subject, null);
    }

    public PolicyBuilder allow(Iterable<? extends Action> actions, Subject<?, ?> subject) {
        actions.forEach(action -> this.allow(action, subject));
        return this;
    }

    public <S> PolicyBuilder allow(Iterable<? extends Action> actions, Subject<S, ?> subject, Condition<S> condition) {
        actions.forEach(action -> this.allow(action, subject, condition));
        return this;
    }

    public <S> PolicyBuilder allow(Action action, Subject<S, ?> subject, Condition<S> condition) {
        return addRule("allow", action, subject, condition);
    }

    public PolicyBuilder deny(Action action, Subject<?, ?> subject) {
        return deny(action, subject, null);
    }

    public PolicyBuilder deny(Iterable<? extends Action> actions, Subject<?, ?> subject) {
        actions.forEach(action -> this.deny(action, subject));
        return this;
    }

    public <S> PolicyBuilder deny(Iterable<? extends Action> actions, Subject<S, ?> subject, Condition<S> condition) {
        actions.forEach(action -> this.deny(action, subject, condition));
        return this;
    }

    public <S> PolicyBuilder deny(Action action, Subject<S, ?> subject, Condition<S> condition) {
        return addRule("deny", action, subject, condition);
    }

    public Policy build() {
        return new Policy(buildDef(), config);
    }

    public PolicyDefinition buildDef() {
        return new PolicyDefinition()
            .rules(this.rules)
            .meta(buildMeta());
    }

    @Nullable
    private PolicyDefinition.Meta buildMeta() {
        boolean hasWildcards = config.anyAction() != null || config.anySubject() != null;
        if (!config.emitMeta() && !hasWildcards) {
            return null;
        }

        PolicyDefinition.Meta meta = new PolicyDefinition.Meta();

        // Emitted regardless of emitMeta: evaluation depends on the wildcard
        // tokens, so dropping them would silently revert to "_ANY_" (#49).
        meta.anyAction(config.anyAction());
        meta.anySubject(config.anySubject());

        if (!config.emitMeta()) {
            return meta;
        }

        Set<String> actions = new LinkedHashSet<>(actionsUsed);
        actions.addAll(actionResolution.names());

        Set<String> subjects = new LinkedHashSet<>(subjectsUsed);
        subjects.addAll(subjectResolution.names());

        meta.actions(List.copyOf(actions));
        meta.subjects(List.copyOf(subjects));
        meta.operators(List.copyOf(config.operators().customNames()));

        return meta;
    }

    private <S> PolicyBuilder addRule(String effect, Action action, Subject<S, ?> subject, @Nullable Condition<S> condition) {
        if (config.emitMeta()) {
            if (action.dynamic() && !actionResolution.reverseMap().containsKey(action.name())) {
                throw new PolicyArgumentException(
                    "This Action was created with no name and must be registered as a catalog value on the KeycardConfig handed to this PolicyBuilder before use."
                );
            }
            if (subject.dynamic() && !subjectResolution.reverseMap().containsKey(subject.name())) {
                throw new PolicyArgumentException(
                    "This Subject was created with no name and must be registered as a catalog value on the KeycardConfig handed to this PolicyBuilder before use."
                );
            }
        }

        String actionName = Catalog.resolveName(actionResolution.reverseMap(), action.name());
        String subjectName = Catalog.resolveName(subjectResolution.reverseMap(), subject.name());

        if (condition != null) {
            // The spec requires the builder to reject a conditional rule
            // wildcarded on both sides at the call site, not later in new Policy(...).
            WildcardToken anyAction = Wildcards.orDefault(config.anyAction());
            WildcardToken anySubject = Wildcards.orDefault(config.anySubject());

            boolean isWildcardAction = anyAction instanceof WildcardToken.Named named && actionName.equals(named.token());
            boolean isWildcardSubject = anySubject instanceof WildcardToken.Named named && subjectName.equals(named.token());

            if (isWildcardAction && isWildcardSubject) {
                throw new PolicyArgumentException(
                    "A rule wildcarded on both the action (\"" + actionName + "\") and the subject (\"" + subjectName
                        + "\") MUST NOT carry a Conditions element."
                );
            }
        }

        actionsUsed.add(actionName);
        subjectsUsed.add(subjectName);

        var conditionMap = condition != null ? condition.toMap() : null;

        this.rules.add(new PolicyDefinition.Rule(effect, actionName, subjectName, conditionMap));

        return this;
    }
}
