/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import * as path from "node:path"

export const JS_IMPL_DIR = path.resolve(import.meta.dirname)
export const ROOT_DIR = path.resolve(JS_IMPL_DIR, "../..")
export const KEYCARD_COMPLIANCE_FIXTURES = path.resolve(ROOT_DIR, "test/fixtures")
