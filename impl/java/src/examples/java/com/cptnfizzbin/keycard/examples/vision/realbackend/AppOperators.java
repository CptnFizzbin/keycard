/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.examples.vision.realbackend;

import com.cptnfizzbin.keycard.conditions.ConditionOperator;
import com.cptnfizzbin.keycard.conditions.OperatorCatalog;

import java.time.Duration;
import java.time.Instant;

public class AppOperators {
    public static final OperatorCatalog catalog = new OperatorCatalog();

    /** {@code $withinDays}: true when the subject's Instant field is no more than {@code days} whole days before now (future instants also match). */
    public static ConditionOperator WithinDays = catalog.set("$withinDays", (subjectValue, days) ->
        Duration.between((Instant) subjectValue, Instant.now()).toDays() <= ((Number) days).longValue());
}
