/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.examples.vision.realbackend;

import lombok.Data;

@Data
public class Project {
    private String id;
    private String orgId;
    private String ownerId;
    private java.time.Instant archivedAt;
}
