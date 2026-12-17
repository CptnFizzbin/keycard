/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

namespace Keycard.Errors;

/// <summary>Thrown by <see cref="Policy.Require"/> when a check is denied.</summary>
public class PolicyException : Exception
{
    public PolicyException(string message) : base(message) { }

    public PolicyException(string message, Exception? innerException) : base(message, innerException) { }
}
