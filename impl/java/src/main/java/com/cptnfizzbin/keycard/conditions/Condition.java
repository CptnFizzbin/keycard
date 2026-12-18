/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.conditions;

import com.cptnfizzbin.keycard.errors.PolicyArgumentException;
import org.jspecify.annotations.NonNull;

import java.io.Serializable;
import java.lang.invoke.SerializedLambda;
import java.lang.reflect.Method;
import java.lang.reflect.RecordComponent;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;

public class Condition<S> {
    private final Map<String, Object> condition;

    private Condition(String field, String operator, Object value) {
        // A bare key starting with "$" would be read as an operator, so such a
        // field is addressed through the explicit $field tuple instead.
        if (field.startsWith("$")) {
            this.condition = Map.of("$field", List.of(field, Collections.singletonMap(operator, value)));
        } else {
            this.condition = Collections.singletonMap(field, Collections.singletonMap(operator, value));
        }
    }

    private Condition(String operator, Condition<S> condition) {
        this.condition = Collections.singletonMap(operator, condition.toMap());
    }

    private Condition(String operator, Object value) {
        this.condition = Collections.singletonMap(operator, value);
    }

    private Condition(String operator, List<Condition<S>> conditions) {
        this.condition = Map.of(
            operator,
            conditions.stream().map(Condition::toMap).toList()
        );
    }

    private Condition(Map<String, Object> condition) {
        this.condition = condition;
    }

    /**
     * Wraps a raw condition object - such as a rule's conditions in a
     * {@code PolicyDefinition} - so it can be passed wherever a typed
     * {@code Condition} is expected. The map is used as-is, not copied.
     */
    public static <S> Condition<S> of(Map<String, Object> condition) {
        return new Condition<>(Objects.requireNonNull(condition, "condition"));
    }

    public Map<String, Object> toMap() {
        return this.condition;
    }

    @FunctionalInterface
    public interface FieldGetter<T, R> extends Serializable {
        R get(T obj);
    }

    public static <T, R> Condition<T> eq(FieldGetter<T, R> getter, R value) {
        return new Condition<>(extractFieldName(getter), "$eq", value);
    }

    public static <T, R> Condition<T> ne(FieldGetter<T, R> getter, R value) {
        return new Condition<>(extractFieldName(getter), "$ne", value);
    }

    public static <T> Condition<T> gt(FieldGetter<T, ? extends Number> getter, Number value) {
        return new Condition<>(extractFieldName(getter), "$gt", value);
    }

    public static <T> Condition<T> gte(FieldGetter<T, ? extends Number> getter, Number value) {
        return new Condition<>(extractFieldName(getter), "$gte", value);
    }

    public static <T> Condition<T> lt(FieldGetter<T, ? extends Number> getter, Number value) {
        return new Condition<>(extractFieldName(getter), "$lt", value);
    }

    public static <T> Condition<T> lte(FieldGetter<T, ? extends Number> getter, Number value) {
        return new Condition<>(extractFieldName(getter), "$lte", value);
    }

    public static <T, R> Condition<T> in(FieldGetter<T, R> getter, Object collection) {
        return new Condition<>(extractFieldName(getter), "$in", collection);
    }

    public static <T, R extends Iterable<I>, I> Condition<T> has(FieldGetter<T, R> getter, Object value) {
        return new Condition<>(extractFieldName(getter), "$has", value);
    }

    /**
     * Matches when the field's string form matches the {@code $substr}
     * {@code pattern}: {@code *} matches any run of characters, a leading
     * {@code ^} or trailing {@code $} anchors, and a backslash escapes the next
     * character. An unanchored pattern matches anywhere in the value.
     */
    public static <T> Condition<T> substr(FieldGetter<T, String> getter, String pattern) {
        return new Condition<>(extractFieldName(getter), "$substr", pattern);
    }

    @SafeVarargs
    public static <S> Condition<S> and(Condition<S>... conditions) {
        return new Condition<>("$and", Arrays.stream(conditions).toList());
    }

    @SafeVarargs
    public static <S> Condition<S> or(Condition<S>... conditions) {
        return new Condition<>("$or", Arrays.stream(conditions).toList());
    }

    public static <S> Condition<S> not(Condition<S> condition) {
        return new Condition<>("$not", condition);
    }

    /** Matches every subject - {@code { $always: true }}. */
    public static <S> Condition<S> always() {
        return new Condition<>("$always", Boolean.TRUE);
    }

    /** Matches no subject - {@code { $never: true }}. */
    public static <S> Condition<S> never() {
        return new Condition<>("$never", Boolean.TRUE);
    }

    public static <S> Condition<S> op(String operator, Object value) {
        return new Condition<>(operator, value);
    }

    /**
     * A custom (or built-in) operator scoped to a field, for an operator
     * with no dedicated helper above - e.g. {@code Condition.op(Claims::createdAt, "$withinDays", 30)}.
     */
    public static <T, R> Condition<T> op(FieldGetter<T, R> getter, String operator, Object value) {
        return new Condition<>(extractFieldName(getter), operator, value);
    }

    /**
     * Identity - returns {@code condition} unchanged. Purely for
     * readability at the top of an {@code allow}/{@code deny} call, so a
     * composite condition tree reads as "allow ... where &lt;condition&gt;".
     */
    public static <S> Condition<S> where(Condition<S> condition) {
        return condition;
    }

    private static String extractFieldName(FieldGetter<?, ?> getter) {
        SerializedLambda lambda;
        try {
            Method writeReplaceMethod = getter.getClass().getDeclaredMethod("writeReplace");
            writeReplaceMethod.setAccessible(true);
            lambda = (SerializedLambda) writeReplaceMethod.invoke(getter);
        } catch (Exception e) {
            throw new PolicyArgumentException("Could not extract field name from method reference", e);
        }
        if (isRecordComponent(getter, lambda)) {
            // A record's accessor is named exactly after its component, so
            // "isActive()" reads component "isActive" - no bean-prefix stripping.
            return lambda.getImplMethodName();
        }
        return getFieldName(lambda);
    }

    private static boolean isRecordComponent(FieldGetter<?, ?> getter, SerializedLambda lambda) {
        Class<?> implClass;
        try {
            implClass = Class.forName(lambda.getImplClass().replace('/', '.'), false, getter.getClass().getClassLoader());
        } catch (ClassNotFoundException | LinkageError e) {
            return false;
        }
        if (!implClass.isRecord()) return false;
        for (RecordComponent component : implClass.getRecordComponents()) {
            if (component.getName().equals(lambda.getImplMethodName())) return true;
        }
        return false;
    }

    private static @NonNull String getFieldName(SerializedLambda lambda) {
        String methodName = lambda.getImplMethodName();

        // A lambda body (e.g. c -> c.ownerId()) compiles to a synthetic
        // "lambda$..." method whose name says nothing about the field read.
        if (methodName.startsWith("lambda$")) {
            throw new PolicyArgumentException(
                "Conditions need a method reference (e.g. Claims::ownerId), not a lambda - a lambda's field name can't be recovered."
            );
        }

        // Strip "get"/"is" only before an upper-case letter, so a plain accessor
        // like "isbn()" or "getaway()" isn't mangled to "bn"/"away".
        String stripped = stripBeanPrefix(methodName, "get");
        if (stripped == null) stripped = stripBeanPrefix(methodName, "is");
        return stripped != null ? stripped : methodName;
    }

    private static String stripBeanPrefix(String methodName, String prefix) {
        if (methodName.length() <= prefix.length() || !methodName.startsWith(prefix)) return null;
        if (!Character.isUpperCase(methodName.charAt(prefix.length()))) return null;
        String rest = methodName.substring(prefix.length());
        return Character.toLowerCase(rest.charAt(0)) + rest.substring(1);
    }
}

