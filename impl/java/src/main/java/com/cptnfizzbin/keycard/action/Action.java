/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.action;

import lombok.Getter;
import lombok.experimental.Accessors;

import java.util.UUID;

@Getter
@Accessors(fluent = true)
public class Action {
    private final String id = UUID.randomUUID().toString();
    private final String name;
    private final boolean dynamic;

    public Action() {
        this.name = this.id;
        this.dynamic = true;
    }

    public Action(String name) {
        this.name = name;
        this.dynamic = false;
    }
}
