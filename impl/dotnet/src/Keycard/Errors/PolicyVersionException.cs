/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

namespace Keycard.Errors;

/// <summary>
/// Thrown when a <see cref="PolicyDefinition"/>'s <c>version</c> is invalid or
/// not supported by this implementation: a different MAJOR, or a MINOR higher
/// than it understands. PATCH never affects this decision.
/// </summary>
public class PolicyVersionException : Exception
{
    public PolicyVersionException(string message) : base(message) { }
}
