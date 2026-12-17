/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.examples.vision.realbackend;

import com.cptnfizzbin.keycard.subject.Subject;
import lombok.Data;
import lombok.experimental.Accessors;

import java.time.Instant;

/**
 * website/docs-java/vision-real-backend.md's {@code policy/TaskSubject.java}.
 */
public class TaskSubject extends Subject<TaskSubject.Claims, TaskSubject> {
    public TaskSubject() {
        super();
    }

    private TaskSubject(Subject<Claims, TaskSubject> prev, Claims instance) {
        super(prev, instance);
    }

    @Override
    protected TaskSubject copy(Claims instance) {
        return new TaskSubject(this, instance);
    }

    /**
     * Wraps claims composed from {@code t} and its project {@code p} - a Task
     * alone doesn't carry {@code orgId}, which every org-scoped Condition needs.
     */
    public TaskSubject from(Task t, Project p) {
        return wrap(new Claims()
            .orgId(p.getOrgId())
            .assigneeId(t.getAssigneeId())
            .createdAt(t.getCreatedAt()));
    }

    @Data
    @Accessors(fluent = true, chain = true)
    public static class Claims {
        private String orgId;
        private String assigneeId;
        private Instant createdAt;
    }
}
