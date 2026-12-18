/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

namespace Keycard.Errors;

/// <summary>
/// Thrown when loading an invalid policy or operator set: a malformed rule
/// tuple or wildcard declaration, a both-sides-wildcarded rule carrying a
/// condition, a rule referencing an action, subject, or custom operator
/// outside a declared <c>meta</c> catalog, a <c>meta.operators</c> entry with
/// no registered operator, or two operators sharing a name.
/// </summary>
public class PolicyLoadException : Exception
{
    public PolicyLoadException(string message) : base(message) { }

    public PolicyLoadException(string message, Exception? innerException) : base(message, innerException) { }
}
