/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.conditions;

import java.util.List;

public final class LogicConditions {
    private LogicConditions() {}

    public static boolean or(OperatorContext ctx, Object subject, List<?> conditions) {
        for (Object cond : conditions) {
            if (ctx.resolveSubcondition(subject, cond)) {
                return true;
            }
        }
        return false;
    }

    public static boolean and(OperatorContext ctx, Object subject, List<?> conditions) {
        for (Object cond : conditions) {
            if (!ctx.resolveSubcondition(subject, cond)) {
                return false;
            }
        }
        return true;
    }

    public static boolean not(OperatorContext ctx, Object subject, Object condition) {
        return !ctx.resolveSubcondition(subject, condition);
    }
}
