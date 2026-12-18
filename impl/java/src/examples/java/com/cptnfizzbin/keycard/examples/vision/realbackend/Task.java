/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.examples.vision.realbackend;

import lombok.Data;

import java.time.Instant;

@Data
public class Task {
    private String id;
    private String projectId;
    private String assigneeId;
    private Instant createdAt;
}
