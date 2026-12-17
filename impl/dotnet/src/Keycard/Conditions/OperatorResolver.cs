/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

namespace Keycard.Conditions;

/// <summary>
/// Returns whether <paramref name="subject"/> satisfies an operator given
/// operand <paramref name="value"/>. <paramref name="context"/> evaluates
/// nested conditions.
/// </summary>
public delegate bool OperatorResolver(object? subject, object? value, IOperatorContext context);
