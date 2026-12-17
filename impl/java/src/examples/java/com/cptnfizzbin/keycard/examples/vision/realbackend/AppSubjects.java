/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

package com.cptnfizzbin.keycard.examples.vision.realbackend;

import com.cptnfizzbin.keycard.subject.Subject;
import com.cptnfizzbin.keycard.subject.SubjectCatalog;

public class AppSubjects {
    public static final SubjectCatalog catalog = new SubjectCatalog();

    public static ProjectSubject Project = catalog.set("project", new ProjectSubject());
    public static TaskSubject Task = catalog.set("task", new TaskSubject());
    // a plugin module can register its own dynamic Subject here too,
    // without touching anything that already shipped
    public static Subject<CommentSubjectClaims, ?> Comment = catalog.set("comment", new Subject<>());
}
