/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.lib;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.function.Predicate;

import com.cptnfizzbin.keycard.errors.PolicyArgumentException;

/**
 * Resolves an action/subject catalog into the names it serializes as: an
 * explicitly-named Action/Subject keeps its own name, and a dynamic one takes
 * its catalog key in place of its random name.
 */
public final class Catalog {
    private Catalog() {}

    /**
     * @param reverseMap a dynamic Action/Subject's random id -> catalog key
     * @param names every serialized name, in registration order
     */
    public record Resolution(Map<String, String> reverseMap, List<String> names) {}

    /**
     * Resolves {@code catalog} into a {@link Resolution}.
     *
     * @param catalog keyed vocabulary; may be {@code null}. A dynamic entry's
     *   key becomes its serialized name, while an explicitly-named entry
     *   serializes as its own name whatever its key
     * @param nameOf reads an entry's own (possibly random) name
     * @param isDynamic whether an entry was created without a name
     * @param kind names the vocabulary ("action"/"subject") in error messages
     * @throws PolicyArgumentException if one dynamic entry is registered under
     *   more than one key
     */
    public static <T> Resolution build(
        Map<String, ? extends T> catalog,
        Function<T, String> nameOf,
        Predicate<T> isDynamic,
        String kind
    ) {
        List<String> names = new ArrayList<>();
        Map<String, String> reverseMap = new LinkedHashMap<>();
        if (catalog != null) {
            for (Map.Entry<String, ? extends T> entry : catalog.entrySet()) {
                String key = entry.getKey();
                String rawName = nameOf.apply(entry.getValue());
                if (!isDynamic.test(entry.getValue())) {
                    if (!names.contains(rawName)) names.add(rawName);
                    continue;
                }
                String existingKey = reverseMap.get(rawName);
                if (existingKey != null && !existingKey.equals(key)) {
                    throw new PolicyArgumentException(
                        "KeycardConfig " + kind + " catalog error: the same " + kind + " is registered under both \""
                            + existingKey + "\" and \"" + key
                            + "\" - a single Action/Subject can only be registered under one catalog key."
                    );
                }
                reverseMap.put(rawName, key);
                if (!names.contains(key)) names.add(key);
            }
        }

        return new Resolution(reverseMap, names);
    }

    public static String resolveName(Map<String, String> reverseMap, String rawName) {
        String resolved = reverseMap.get(rawName);
        return resolved != null ? resolved : rawName;
    }
}
