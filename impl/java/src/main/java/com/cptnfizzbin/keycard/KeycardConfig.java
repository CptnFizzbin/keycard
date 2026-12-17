/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard;


import com.cptnfizzbin.keycard.action.Action;
import com.cptnfizzbin.keycard.action.ActionCatalog;
import com.cptnfizzbin.keycard.builder.PolicyBuilder;
import com.cptnfizzbin.keycard.conditions.OperatorCatalog;
import com.cptnfizzbin.keycard.policy.WildcardToken;
import com.cptnfizzbin.keycard.subject.Subject;
import com.cptnfizzbin.keycard.subject.SubjectCatalog;
import com.cptnfizzbin.keycard.errors.PolicyArgumentException;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;
import lombok.experimental.Accessors;

import java.lang.System.Logger;
import java.util.Map;
import java.util.function.Function;
import java.util.function.Predicate;

/**
 * Mutable, shared configuration for {@link PolicyBuilder} and {@code Policy}.
 * {@code PolicyBuilder} and {@code Policy} read the {@code actions}/{@code subjects}
 * catalogs once, when constructed; entries added afterwards aren't seen by them.
 */
@Getter
@Setter
@Accessors(fluent = true, chain = true)
public class KeycardConfig {
    /** Where type-issue diagnostics from condition evaluation are reported (at {@code ERROR}). */
    private Logger logger = System.getLogger("Keycard");

    private ActionCatalog actions = new ActionCatalog();
    private SubjectCatalog subjects = new SubjectCatalog();

    private OperatorCatalog operators = new OperatorCatalog();

    /**
     * When {@code true} (the default), {@code PolicyBuilder}'s {@code allow()}/{@code deny()} reject an
     * unregistered dynamic Action/Subject, {@code Policy}'s constructor rejects a definition that doesn't satisfy
     * its own {@code meta.actions}/{@code meta.subjects}/{@code meta.operators}, and {@code PolicyBuilder#buildDef()}
     * attaches the derived {@code meta.actions}/{@code meta.subjects}/{@code meta.operators}. A configured
     * {@code anyAction}/{@code anySubject} is emitted as {@code meta.anyAction}/{@code meta.anySubject} either
     * way, since evaluation depends on it. Structural rule checks (a malformed rule tuple, a conditional
     * both-sides-wildcarded rule) run either way.
     */
    private boolean emitMeta = true;

    // TODO: implement emitTests - when true, PolicyBuilder#buildDef() should
    // emit a tests block of shared, cross-language cases, and Policy should be
    // able to run the cases a loaded definition carries
    /**
     * Reserved for embedding and running a policy's shared, cross-language
     * test cases (the {@code tests} block); has no effect.
     */
    private boolean emitTests = false;

    // Kept as the Action/Subject rather than its name: a dynamic one's
    // serialized name is its catalog key, which can be registered after the
    // wildcard is declared (#66).
    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    private Action anyAction = null;

    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    private boolean anyActionDisabled = false;

    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    private Subject<?, ?> anySubject = null;

    @Getter(AccessLevel.NONE)
    @Setter(AccessLevel.NONE)
    private boolean anySubjectDisabled = false;

    /**
     * The action wildcard token: {@code null} when never configured (a built
     * {@code meta.anyAction} stays undeclared), {@link WildcardToken.Disabled}
     * after {@link #disableAnyAction()}, otherwise the name the configured
     * Action serializes as - its catalog key in {@link #actions()} if it is dynamic.
     *
     * @throws PolicyArgumentException if the configured Action is dynamic and
     *   isn't registered in {@link #actions()}
     */
    public WildcardToken anyAction() {
        if (this.anyActionDisabled) return WildcardToken.DISABLED;
        if (this.anyAction == null) return null;
        if (!this.anyAction.dynamic()) return new WildcardToken.Named(this.anyAction.name());
        return new WildcardToken.Named(catalogKey(this.actions.asMap(), this.anyAction.name(), Action::dynamic, Action::name, "anyAction", "Action", "actions"));
    }

    /**
     * Declares the name {@code action} serializes as - its own name, or its
     * catalog key in {@link #actions()} if it is dynamic - as the action wildcard token.
     */
    public KeycardConfig anyAction(Action action) {
        if (action == null) {
            throw new PolicyArgumentException("anyAction(null): use disableAnyAction() to disable the action wildcard.");
        }
        this.anyAction = action;
        this.anyActionDisabled = false;
        return this;
    }

    /** Disables the action wildcard - no action name, including {@code "_ANY_"}, has special meaning. */
    public KeycardConfig disableAnyAction() {
        this.anyAction = null;
        this.anyActionDisabled = true;
        return this;
    }

    /**
     * The subject wildcard token, symmetric with {@link #anyAction()}.
     *
     * @throws PolicyArgumentException if the configured Subject is dynamic and
     *   isn't registered in {@link #subjects()}
     */
    public WildcardToken anySubject() {
        if (this.anySubjectDisabled) return WildcardToken.DISABLED;
        if (this.anySubject == null) return null;
        if (!this.anySubject.dynamic()) return new WildcardToken.Named(this.anySubject.name());
        return new WildcardToken.Named(catalogKey(this.subjects.asMap(), this.anySubject.name(), Subject::dynamic, Subject::name, "anySubject", "Subject", "subjects"));
    }

    /**
     * Declares the name {@code subject} serializes as - its own name, or its
     * catalog key in {@link #subjects()} if it is dynamic - as the subject wildcard token.
     */
    public KeycardConfig anySubject(Subject<?, ?> subject) {
        if (subject == null) {
            throw new PolicyArgumentException("anySubject(null): use disableAnySubject() to disable the subject wildcard.");
        }
        this.anySubject = subject;
        this.anySubjectDisabled = false;
        return this;
    }

    /** Disables the subject wildcard - no subject name, including {@code "_ANY_"}, has special meaning. */
    public KeycardConfig disableAnySubject() {
        this.anySubject = null;
        this.anySubjectDisabled = true;
        return this;
    }

    private static <T> String catalogKey(
        Map<String, ? extends T> catalog,
        String dynamicName,
        Predicate<T> isDynamic,
        Function<T, String> nameOf,
        String option,
        String kind,
        String catalogName
    ) {
        for (Map.Entry<String, ? extends T> entry : catalog.entrySet()) {
            T value = entry.getValue();
            if (isDynamic.test(value) && nameOf.apply(value).equals(dynamicName)) return entry.getKey();
        }
        throw new PolicyArgumentException(
            "KeycardConfig." + option + ": this " + kind + " was created with no name and must be registered in KeycardConfig."
                + catalogName + "() so its catalog key can name the wildcard token."
        );
    }
}
