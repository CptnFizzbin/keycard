/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** Sink for KeyCard's non-fatal diagnostics, supplied through `KeycardConfig.logger`. */
export interface Logger {
  info: (msg: string) => void
  warn: (msg: string) => void
  error: (error: Error) => void
}

/** Discards everything; used when no `KeycardConfig.logger` is configured. */
export const noopLogger: Logger = {
  info: () => {},
  warn: () => {},
  error: () => {},
}
