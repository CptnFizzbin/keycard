/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.examples.vision.realbackend;

/**
 * Policy Claims: actor-side data that decides which rules a policy even
 * generates. Never carries resource data.
 */
public record PolicyClaims(String userId, String orgId, Role role) {
}
