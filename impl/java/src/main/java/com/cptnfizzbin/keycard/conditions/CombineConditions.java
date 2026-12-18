/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.conditions;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;

/**
 * Builds {@code $and}/{@code $or}/{@code $not} conditions that fold the
 * {@code $always}/{@code $never} constants away, so a combination whose
 * outcome doesn't depend on the claims comes out as one of those constants.
 * An empty {@code $and} counts as {@code $always} and an empty {@code $or} as
 * {@code $never}.
 */
public final class CombineConditions {
    private CombineConditions() {
    }

    /** Returns {@code true} for {@code { $always: true }} and its equivalent {@code { $and: [] }}. */
    public static boolean isAlways(Condition<?> condition) {
        return isAlways(condition.toMap());
    }

    /** Returns {@code true} for {@code { $never: true }} and its equivalent {@code { $or: [] }}. */
    public static boolean isNever(Condition<?> condition) {
        return isNever(condition.toMap());
    }

    /**
     * {@code { $and: conditions }}, with {@code $always} items dropped, nested
     * {@code $and}s flattened, and {@code $never} absorbing the rest.
     */
    @SafeVarargs
    public static <S> Condition<S> allOf(Condition<S>... conditions) {
        List<Object> items = new ArrayList<>();
        for (Condition<S> condition : conditions) {
            Map<String, Object> map = condition.toMap();
            if (isNever(map)) return Condition.never();
            if (isAlways(map)) continue;
            List<?> nested = listOperand(map, "$and");
            if (nested != null) items.addAll(nested);
            else items.add(map);
        }
        return join("$and", items, Condition.always());
    }

    /**
     * {@code { $or: conditions }}, with {@code $never} items dropped, nested
     * {@code $or}s flattened, and {@code $always} absorbing the rest.
     */
    @SafeVarargs
    public static <S> Condition<S> anyOf(Condition<S>... conditions) {
        List<Object> items = new ArrayList<>();
        for (Condition<S> condition : conditions) {
            Map<String, Object> map = condition.toMap();
            if (isAlways(map)) return Condition.always();
            if (isNever(map)) continue;
            List<?> nested = listOperand(map, "$or");
            if (nested != null) items.addAll(nested);
            else items.add(map);
        }
        return join("$or", items, Condition.never());
    }

    /** {@code { $not: condition }}, folding {@code $always} and {@code $never} into each other. */
    public static <S> Condition<S> negate(Condition<S> condition) {
        if (isAlways(condition)) return Condition.never();
        if (isNever(condition)) return Condition.always();
        return Condition.not(condition);
    }

    private static <S> Condition<S> join(String operator, List<Object> items, Condition<S> empty) {
        if (items.isEmpty()) return empty;
        if (items.size() == 1 && items.get(0) instanceof Map<?, ?> only) {
            return Condition.of(asConditionMap(only));
        }
        return Condition.of(Collections.singletonMap(operator, List.copyOf(items)));
    }

    private static boolean isAlways(Map<String, Object> condition) {
        if (isConstant(condition, "$always")) return true;
        List<?> operand = listOperand(condition, "$and");
        return operand != null && operand.isEmpty();
    }

    private static boolean isNever(Map<String, Object> condition) {
        if (isConstant(condition, "$never")) return true;
        List<?> operand = listOperand(condition, "$or");
        return operand != null && operand.isEmpty();
    }

    private static boolean isConstant(Map<String, Object> condition, String operator) {
        return condition.size() == 1 && Boolean.TRUE.equals(condition.get(operator));
    }

    private static List<?> listOperand(Map<String, Object> condition, String operator) {
        if (condition.size() != 1) return null;
        return condition.get(operator) instanceof List<?> list ? list : null;
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> asConditionMap(Map<?, ?> map) {
        // Conditions deserialized from a definition and those built by
        // Condition are both keyed by String, so this cast only widens the
        // value type.
        return (Map<String, Object>) map;
    }
}
