/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

using System.Collections;
using System.Collections.ObjectModel;

namespace Keycard.Conditions;

/// <summary>
/// Combines condition maps with <c>$and</c>, <c>$or</c> and <c>$not</c>,
/// folding away the <see cref="Always"/> and <see cref="Never"/> constants so
/// the result stays as small as the inputs allow. Every result is read-only.
/// </summary>
internal static class CombineConditions
{
    /// <summary>A condition every subject instance satisfies: <c>{ $always: true }</c>.</summary>
    public static readonly IReadOnlyDictionary<string, object?> Always = Constant("$always");

    /// <summary>A condition no subject instance satisfies: <c>{ $never: true }</c>.</summary>
    public static readonly IReadOnlyDictionary<string, object?> Never = Constant("$never");

    /// <summary>Returns <c>true</c> for <c>{ $always: true }</c> and its equivalent <c>{ $and: [] }</c>.</summary>
    public static bool IsAlways(object? condition) =>
        IsConstant(condition, "$always") || ListOperand(condition, "$and") is { Count: 0 };

    /// <summary>Returns <c>true</c> for <c>{ $never: true }</c> and its equivalent <c>{ $or: [] }</c>.</summary>
    public static bool IsNever(object? condition) =>
        IsConstant(condition, "$never") || ListOperand(condition, "$or") is { Count: 0 };

    /// <summary>
    /// <c>{ $and: conditions }</c>, with <see cref="Always"/> items dropped,
    /// nested <c>$and</c>s flattened, and <see cref="Never"/> absorbing the rest.
    /// </summary>
    public static IReadOnlyDictionary<string, object?> AllOf(params object?[] conditions)
    {
        var items = new List<object?>();
        foreach (var condition in conditions)
        {
            if (IsNever(condition)) return Never;
            if (IsAlways(condition)) continue;
            items.AddRange(ListOperand(condition, "$and") ?? [condition]);
        }

        return items.Count == 0 ? Always : Group("$and", items);
    }

    /// <summary>
    /// <c>{ $or: conditions }</c>, with <see cref="Never"/> items dropped,
    /// nested <c>$or</c>s flattened, and <see cref="Always"/> absorbing the rest.
    /// </summary>
    public static IReadOnlyDictionary<string, object?> AnyOf(params object?[] conditions)
    {
        var items = new List<object?>();
        foreach (var condition in conditions)
        {
            if (IsAlways(condition)) return Always;
            if (IsNever(condition)) continue;
            items.AddRange(ListOperand(condition, "$or") ?? [condition]);
        }

        return items.Count == 0 ? Never : Group("$or", items);
    }

    /// <summary><c>{ $not: condition }</c>, folding <see cref="Always"/> and <see cref="Never"/> into each other.</summary>
    public static IReadOnlyDictionary<string, object?> Negate(object? condition)
    {
        if (IsAlways(condition)) return Never;
        if (IsNever(condition)) return Always;
        return ReadOnly(new Dictionary<string, object?> { ["$not"] = condition });
    }

    private static IReadOnlyDictionary<string, object?> Group(string op, List<object?> items)
    {
        // A lone item stands for itself, unless it isn't a map (a bare value
        // nested in a group): only a map can be returned as a condition.
        if (items.Count == 1 && items[0] is IReadOnlyDictionary<string, object?> single) return single;

        return ReadOnly(new Dictionary<string, object?> { [op] = new ReadOnlyCollection<object?>(items) });
    }

    private static bool IsConstant(object? condition, string op) =>
        SingleEntry(condition, op, out var operand) && operand is true;

    /// <summary>Returns the operand of <paramref name="condition"/> when it's exactly <c>{ [op]: [...] }</c>, otherwise <c>null</c>.</summary>
    private static List<object?>? ListOperand(object? condition, string op) =>
        SingleEntry(condition, op, out var operand) && Equality.IsSequence(operand)
            ? ((IEnumerable)operand!).Cast<object?>().ToList()
            : null;

    private static bool SingleEntry(object? condition, string op, out object? operand)
    {
        operand = null;
        return condition is IReadOnlyDictionary<string, object?> { Count: 1 } map && map.TryGetValue(op, out operand);
    }

    private static IReadOnlyDictionary<string, object?> Constant(string op) =>
        ReadOnly(new Dictionary<string, object?> { [op] = true });

    private static IReadOnlyDictionary<string, object?> ReadOnly(Dictionary<string, object?> map) =>
        new ReadOnlyDictionary<string, object?>(map);
}
