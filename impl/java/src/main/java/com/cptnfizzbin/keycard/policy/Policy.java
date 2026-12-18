/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.policy;

import com.cptnfizzbin.keycard.KeycardConfig;
import com.cptnfizzbin.keycard.action.Action;
import com.cptnfizzbin.keycard.conditions.CombineConditions;
import com.cptnfizzbin.keycard.conditions.Condition;
import com.cptnfizzbin.keycard.conditions.ConditionResolver;
import com.cptnfizzbin.keycard.conditions.OperatorCatalog;
import com.cptnfizzbin.keycard.errors.PolicyException;
import com.cptnfizzbin.keycard.errors.PolicyLoadException;
import com.cptnfizzbin.keycard.errors.PolicyVersionException;
import com.cptnfizzbin.keycard.lib.Catalog;
import com.cptnfizzbin.keycard.subject.Subject;
import com.cptnfizzbin.keycard.version.KeyCardVersion;
import lombok.Getter;
import org.semver4j.Semver;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

public final class Policy {
    @Getter
    private final PolicyDefinition definition;

    private final ConditionResolver resolver;
    private final KeycardConfig config;
    private final Map<String, String> actionReverseMap;
    private final Map<String, String> subjectReverseMap;

    // Built at construction from the rules and wildcard tokens validated
    // there, so later mutation of the (mutable) PolicyDefinition can't bypass
    // validation, and each check scans only the rules for its (action,
    // subject) pair.
    private final RuleIndex ruleIndex;

    public Policy(PolicyDefinition definition) {
        this(definition, new KeycardConfig());
    }

    public Policy(PolicyDefinition definition, KeycardConfig config) {
        validateVersion(definition.version());
        this.definition = definition;
        this.config = config;
        this.resolver = new ConditionResolver(config.operators(), config.logger());

        Catalog.Resolution actions = Catalog.build(config.actions().asMap(), Action::name, Action::dynamic, "action");
        Catalog.Resolution subjects = Catalog.build(config.subjects().asMap(), Subject::name, Subject::dynamic, "subject");
        this.actionReverseMap = actions.reverseMap();
        this.subjectReverseMap = subjects.reverseMap();

        List<PolicyDefinition.Rule> rules = definition.rules();
        WildcardToken anyAction = Wildcards.effectiveAnyAction(definition.meta());
        WildcardToken anySubject = Wildcards.effectiveAnySubject(definition.meta());

        // Structural validity is what evaluation itself relies on, so it's
        // checked regardless of emitMeta - only the catalog checks are gated.
        validateRuleShapes(rules, anyAction, anySubject);
        if (config.emitMeta()) {
            validateOperatorsRegistered(definition, resolver);
            validateRuleCatalogs(definition, rules, anyAction, anySubject, actions.names(), subjects.names());
        }

        this.ruleIndex = new RuleIndex(rules, anyAction, anySubject);
    }

    /**
     * Returns whether {@code action} is allowed on {@code subject}: the
     * last-declared rule whose action, subject, and conditions all match
     * decides, and no match means deny. There is no "allow AND NOT deny" veto.
     * A subject without claims (a bare type check) never matches a conditional
     * rule.
     */
    public boolean can(Action action, Subject<?, ?> subject) {
        return checkPermission(action, subject);
    }

    public boolean cannot(Action action, Subject<?, ?> subject) {
        return !can(action, subject);
    }

    public void require(Action action, Subject<?, ?> subject) throws PolicyException {
        if (!can(action, subject)) {
            String actionName = Catalog.resolveName(actionReverseMap, action.name());
            String subjectName = Catalog.resolveName(subjectReverseMap, subject.name());
            throw new PolicyException("Access denied: cannot " + actionName + " on " + subjectName);
        }
    }

    /**
     * Returns the condition a {@code subject} instance's claims must satisfy
     * for {@code action} to be allowed on it: evaluating it against
     * {@code claims} gives the same result as
     * {@code can(action, subject.wrap(claims))}. Matching rules are combined
     * with {@code $and}/{@code $or}/{@code $not} so the last matching rule
     * still wins.
     * <p>
     * When the outcome doesn't depend on the instance, the result is
     * {@code { $always: true }} (always allowed) or {@code { $never: true }}
     * (never allowed). Any claims {@code subject} wraps are ignored.
     * <pre>{@code
     * policy.getCondition(read, article).toMap()
     * // => { $or: [{ status: "published" }, { ownerId: 7 }] }
     * }</pre>
     */
    public <T> Condition<T> getCondition(Action action, Subject<T, ?> subject) {
        List<PolicyDefinition.Rule> rules = matchingRules(action, subject);

        Condition<T> allowed = Condition.never();
        // Folded in declaration order: each rule overrides everything before
        // it, but only for the instances its condition matches -
        // last-matching-rule-wins expressed as one condition.
        for (int i = rules.size() - 1; i >= 0; i--) {
            PolicyDefinition.Rule rule = rules.get(i);
            Condition<T> matches = rule.conditions() != null ? Condition.of(rule.conditions()) : Condition.always();
            allowed = "allow".equals(rule.effect())
                ? CombineConditions.anyOf(allowed, matches)
                : CombineConditions.allOf(allowed, CombineConditions.negate(matches));
        }
        return allowed;
    }

    private boolean checkPermission(Action action, Subject<?, ?> subject) {
        for (PolicyDefinition.Rule rule : matchingRules(action, subject)) {
            Map<String, Object> conditions = rule.conditions();
            if (conditions != null) {
                // A bare check has no claims for the conditions to inspect; without
                // this guard, a condition such as { x: { $ne: 1 } } would match it.
                if (subject.claims().isEmpty()) continue;
                if (!resolver.evaluate(subject.claims().get(), conditions)) continue;
            }

            return "allow".equals(rule.effect());
        }

        return false;
    }

    /** Returns the rules whose action and subject match, wildcards included, last-declared first. */
    private List<PolicyDefinition.Rule> matchingRules(Action action, Subject<?, ?> subject) {
        String actionName = Catalog.resolveName(actionReverseMap, action.name());
        String subjectName = Catalog.resolveName(subjectReverseMap, subject.name());
        return ruleIndex.candidates(actionName, subjectName);
    }

    private static void validateVersion(String version) {
        var supported = Optional.ofNullable(Semver.coerce(version))
            .orElseThrow(() -> new PolicyVersionException("Invalid version " + version))
            .satisfies(KeyCardVersion.KEYCARD_POLICY_SUPPORTED_VERSIONS);

        if (!supported) {
            throw new PolicyVersionException(
                "Unsupported policy version \"" + version + "\": this implementation supports " + KeyCardVersion.KEYCARD_POLICY_SUPPORTED_VERSIONS
            );
        }
    }

    private static void validateOperatorsRegistered(PolicyDefinition definition, ConditionResolver resolver) {
        PolicyDefinition.Meta meta = definition.meta();
        List<String> declared = meta != null ? meta.operators() : null;
        if (declared == null) return;

        resolver.assertAllRegistered(declared);
    }

    private static void validateRuleShapes(List<PolicyDefinition.Rule> rules, WildcardToken anyAction, WildcardToken anySubject) {
        for (PolicyDefinition.Rule rule : rules) {
            if (!"allow".equals(rule.effect()) && !"deny".equals(rule.effect())) {
                throw new PolicyLoadException(
                    "Malformed rule tuple: effect must be \"allow\" or \"deny\", got " + rule.effect() + "."
                );
            }
            if (rule.action() == null) {
                throw new PolicyLoadException("Malformed rule tuple: action must be a string, got null.");
            }
            if (rule.subjectName() == null) {
                throw new PolicyLoadException("Malformed rule tuple: subject must be a string, got null.");
            }

            if (isWildcard(anyAction, rule.action()) && isWildcard(anySubject, rule.subjectName()) && rule.conditions() != null) {
                throw new PolicyLoadException(
                    "Rule [" + rule.effect() + ", " + rule.action() + ", " + rule.subjectName()
                        + "] is wildcarded on both the action and the subject but carries a Conditions element - this MUST be unconditional."
                );
            }
        }
    }

    private static boolean isWildcard(WildcardToken any, String value) {
        return any instanceof WildcardToken.Named named && value.equals(named.token());
    }

    private static void validateRuleCatalogs(
        PolicyDefinition definition,
        List<PolicyDefinition.Rule> rules,
        WildcardToken anyAction,
        WildcardToken anySubject,
        List<String> configActionNames,
        List<String> configSubjectNames
    ) {
        PolicyDefinition.Meta meta = definition.meta();

        List<String> metaActions = meta != null ? meta.actions() : null;
        List<String> metaSubjects = meta != null ? meta.subjects() : null;
        List<String> metaOperators = meta != null ? meta.operators() : null;

        Set<String> actionsCatalog = null;
        if ((metaActions != null && !metaActions.isEmpty()) || !configActionNames.isEmpty()) {
            actionsCatalog = new LinkedHashSet<>();
            if (metaActions != null) actionsCatalog.addAll(metaActions);
            actionsCatalog.addAll(configActionNames);
        }

        Set<String> subjectsCatalog = null;
        if ((metaSubjects != null && !metaSubjects.isEmpty()) || !configSubjectNames.isEmpty()) {
            subjectsCatalog = new LinkedHashSet<>();
            if (metaSubjects != null) subjectsCatalog.addAll(metaSubjects);
            subjectsCatalog.addAll(configSubjectNames);
        }

        Set<String> operatorsCatalog = metaOperators != null ? new LinkedHashSet<>(metaOperators) : null;

        for (PolicyDefinition.Rule rule : rules) {
            boolean isWildcardAction = isWildcard(anyAction, rule.action());
            boolean isWildcardSubject = isWildcard(anySubject, rule.subjectName());

            if (actionsCatalog != null && !isWildcardAction && !actionsCatalog.contains(rule.action())) {
                throw new PolicyLoadException("Rule action \"" + rule.action() + "\" is not covered by meta.actions.");
            }
            if (subjectsCatalog != null && !isWildcardSubject && !subjectsCatalog.contains(rule.subjectName())) {
                throw new PolicyLoadException("Rule subject \"" + rule.subjectName() + "\" is not covered by meta.subjects.");
            }

            if (operatorsCatalog != null && rule.conditions() != null) {
                Set<String> used = new LinkedHashSet<>();
                collectCustomOperators(rule.conditions(), used);
                for (String op : used) {
                    if (!operatorsCatalog.contains(op)) {
                        throw new PolicyLoadException("Rule uses custom operator \"" + op + "\" not covered by meta.operators.");
                    }
                }
            }
        }
    }

    private static void collectCustomOperators(Object condition, Set<String> out) {
        if (!(condition instanceof Map<?, ?> map)) return;

        for (Map.Entry<?, ?> entry : map.entrySet()) {
            String key = String.valueOf(entry.getKey());
            Object value = entry.getValue();

            if (key.startsWith("$")) {
                if (key.equals("$or") || key.equals("$and")) {
                    if (value instanceof List<?> list) {
                        for (Object c : list) collectCustomOperators(c, out);
                    }
                } else if (key.equals("$not")) {
                    collectCustomOperators(value, out);
                } else if (key.equals("$field") && value instanceof List<?> list && list.size() == 2) {
                    collectCustomOperators(list.get(1), out);
                } else if (!OperatorCatalog.BUILTIN_NAMES.contains(key)) {
                    out.add(key);
                }
            } else {
                collectCustomOperators(value, out);
            }
        }
    }
}
