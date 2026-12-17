/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.errors;

import lombok.experimental.StandardException;

/**
 * Thrown by {@code new Policy(...)} when a PolicyDefinition's {@code version}
 * is invalid or not supported by this implementation - a different MAJOR, or
 * a MINOR higher than it understands. {@code PATCH} never affects this
 * decision.
 */
@StandardException
public class PolicyVersionException extends RuntimeException {
}
