/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | JsonArray
  | JsonObject

export type JsonArray = JsonValue[]

export type JsonObject = {
  [key: string | number]: JsonValue
}
