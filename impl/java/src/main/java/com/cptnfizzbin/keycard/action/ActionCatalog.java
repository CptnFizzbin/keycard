/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.action;

import com.cptnfizzbin.keycard.errors.PolicyArgumentException;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * A {@code key -> Action} catalog. A dynamic Action serializes as its key, and
 * an explicitly-named Action always serializes as its own name, whatever key it
 * is registered under: {@link #add(Action)} keys an Action by its own name, and
 * {@link #add(String, Action)} gives an explicit key, which a dynamic Action
 * requires.
 */
public final class ActionCatalog {
    private final Map<String, Action> entries = new LinkedHashMap<>();

    public ActionCatalog add(Action action) {
        if (action.dynamic())
            throw new PolicyArgumentException("Dynamic actions must be added to the catalog with a name");
        return this.add(action.name(), action);
    }

    /**
     * Registers {@code action} under {@code name}; registering the same Action
     * under the same key again is a no-op.
     *
     * @throws PolicyArgumentException if a different Action is already registered under {@code name}
     */
    public ActionCatalog add(String name, Action action) {
        Action existing = entries.putIfAbsent(name, action);
        if (existing != null && existing != action) {
            throw new PolicyArgumentException(
                "ActionCatalog already has a different Action registered under \"" + name + "\"."
            );
        }
        return this;
    }

    /**
     * Registers {@code action} under the explicit key {@code name} and
     * returns {@code action} itself - so a dynamic Action can be declared
     * and registered in one line: {@code static Action Create = catalog.set("create", new Action());}
     */
    public Action set(String name, Action action) {
        this.add(name, action);
        return action;
    }

    /**
     * Registers {@code action} under its own name and returns it.
     *
     * @throws PolicyArgumentException if {@code action} is dynamic
     */
    public Action set(Action action) {
        this.add(action);
        return action;
    }

    /** The Action registered under {@code name}, or {@code null}. */
    public Action get(String name) {
        return entries.get(name);
    }

    public boolean contains(String name) {
        return entries.containsKey(name);
    }

    /** A read-only, insertion-ordered view of every {@code key -> Action} registration. */
    public Map<String, Action> asMap() {
        return Collections.unmodifiableMap(entries);
    }
}
