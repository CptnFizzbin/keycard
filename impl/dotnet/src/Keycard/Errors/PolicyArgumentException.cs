/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

namespace Keycard.Errors;

/// <summary>
/// Thrown at the call site when <see cref="PolicyBuilder"/> or a
/// <see cref="Keycard.Conditions.Condition"/> helper is given an invalid argument, such as a
/// conditional rule wildcarded on both action and subject.
/// </summary>
public class PolicyArgumentException : ArgumentException
{
    public PolicyArgumentException(string message) : base(message) { }
}
