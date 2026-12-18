/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.policy;

import com.fasterxml.jackson.core.JsonGenerator;
import com.fasterxml.jackson.databind.JsonSerializer;
import com.fasterxml.jackson.databind.SerializerProvider;

import java.io.IOException;

/** Writes a {@link WildcardToken} as its raw scalar (the token string, or {@code null} when disabled) so a {@link PolicyDefinition} round-trips unchanged. */
final class WildcardTokenSerializer extends JsonSerializer<WildcardToken> {
    @Override
    public void serialize(WildcardToken value, JsonGenerator gen, SerializerProvider serializers) throws IOException {
        if (value instanceof WildcardToken.Named named) {
            gen.writeString(named.token());
        } else {
            gen.writeNull();
        }
    }
}
