/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

namespace Keycard.Conditions;

/// <summary>A condition that can be written into a rule as the plain condition map the policy format defines.</summary>
public interface ICondition
{
    /// <summary>Returns the condition as the plain map a <c>PolicyDefinition</c> rule carries.</summary>
    IReadOnlyDictionary<string, object?> ToMap();
}
