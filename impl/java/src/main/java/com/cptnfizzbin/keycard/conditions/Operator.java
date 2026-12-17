/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.conditions;

/**
 * A single {@code $}-prefixed condition operator. Built-in and custom
 * operators share this type and are registered and dispatched identically;
 * each receives an {@link OperatorContext} for evaluating nested conditions.
 */
public interface Operator {
    String name();

    /**
     * Returns whether {@code subject} satisfies this operator with operand
     * {@code value}. {@code ctx} evaluates nested conditions via
     * {@link OperatorContext#resolveSubcondition}, as a custom
     * {@code $and}/{@code $or}-style operator would need.
     */
    boolean resolve(Object subject, Object value, OperatorContext ctx);

    static Operator of(String name, Resolver resolver) {
        return new Operator() {
            @Override
            public String name() {
                return name;
            }

            @Override
            public boolean resolve(Object subject, Object value, OperatorContext ctx) {
                return resolver.resolve(subject, value, ctx);
            }
        };
    }

    @FunctionalInterface
    interface Resolver {
        boolean resolve(Object subject, Object value, OperatorContext ctx);
    }
}
