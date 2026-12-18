/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

using System.Collections.Frozen;

namespace Keycard;

/// <summary>
/// An immutable, thread-safe lookup of a policy's rules by (action, subject)
/// pair. <see cref="Candidates"/> yields exactly the rules whose action and
/// subject match the queried pair - under the same wildcard semantics as
/// <see cref="WildcardToken.Matches"/> - from last-declared to first, so the
/// first candidate whose conditions match decides the check.
/// </summary>
internal sealed class RuleIndex
{
    private readonly Rule[] _rules;
    private readonly FrozenDictionary<string, FrozenDictionary<string, int[]>> _exact;
    private readonly FrozenDictionary<string, int[]> _exactActionAnySubject;
    private readonly FrozenDictionary<string, int[]> _anyActionExactSubject;
    private readonly int[] _anyActionAnySubject;

    /// <param name="rules">The policy's rules in declaration order; copied, so later changes to the list have no effect.</param>
    /// <param name="anyAction">The policy's resolved action wildcard.</param>
    /// <param name="anySubject">The policy's resolved subject wildcard.</param>
    public RuleIndex(IEnumerable<Rule> rules, WildcardToken anyAction, WildcardToken anySubject)
    {
        _rules = rules.ToArray();

        var exact = new Dictionary<string, Dictionary<string, List<int>>>();
        var actionOnly = new Dictionary<string, List<int>>();
        var subjectOnly = new Dictionary<string, List<int>>();
        var both = new List<int>();

        for (var i = 0; i < _rules.Length; i++)
        {
            var rule = _rules[i];
            // A rule whose value equals a disabled wildcard's former token
            // stays in an exact bucket, so the literal only ever matches
            // itself, as in WildcardToken.Matches.
            var wildAction = WildcardToken.IsWildcard(anyAction, rule.Action);
            var wildSubject = WildcardToken.IsWildcard(anySubject, rule.Subject);

            if (wildAction && wildSubject)
            {
                both.Add(i);
            }
            else if (wildAction)
            {
                Bucket(subjectOnly, rule.Subject).Add(i);
            }
            else if (wildSubject)
            {
                Bucket(actionOnly, rule.Action).Add(i);
            }
            else
            {
                if (!exact.TryGetValue(rule.Action, out var bySubject))
                {
                    exact[rule.Action] = bySubject = new Dictionary<string, List<int>>();
                }

                Bucket(bySubject, rule.Subject).Add(i);
            }
        }

        _exact = exact.ToFrozenDictionary(entry => entry.Key, entry => Freeze(entry.Value));
        _exactActionAnySubject = Freeze(actionOnly);
        _anyActionExactSubject = Freeze(subjectOnly);
        _anyActionAnySubject = both.ToArray();
    }

    /// <summary>Returns the rules matching <paramref name="action"/> and <paramref name="subject"/>, last-declared first.</summary>
    public IReadOnlyList<Rule> Candidates(string action, string subject)
    {
        int[][] buckets =
        [
            _exact.TryGetValue(action, out var bySubject) ? Lookup(bySubject, subject) : [],
            Lookup(_exactActionAnySubject, action),
            Lookup(_anyActionExactSubject, subject),
            _anyActionAnySubject,
        ];

        // Every rule sits in exactly one bucket, so merging the four by
        // declaration index restores the cross-bucket order that
        // last-match-wins depends on (e.g. a wildcard rule declared between
        // two exact rules).
        var cursors = new int[buckets.Length];
        var total = 0;
        for (var b = 0; b < buckets.Length; b++)
        {
            cursors[b] = buckets[b].Length - 1;
            total += buckets[b].Length;
        }

        var result = new Rule[total];
        for (var n = 0; n < total; n++)
        {
            var pick = -1;
            for (var b = 0; b < buckets.Length; b++)
            {
                if (cursors[b] >= 0 && (pick < 0 || buckets[b][cursors[b]] > buckets[pick][cursors[pick]]))
                {
                    pick = b;
                }
            }

            result[n] = _rules[buckets[pick][cursors[pick]--]];
        }

        return result;
    }

    private static List<int> Bucket(Dictionary<string, List<int>> buckets, string key)
    {
        if (!buckets.TryGetValue(key, out var indices)) buckets[key] = indices = new List<int>();
        return indices;
    }

    private static FrozenDictionary<string, int[]> Freeze(Dictionary<string, List<int>> buckets) =>
        buckets.ToFrozenDictionary(entry => entry.Key, entry => entry.Value.ToArray());

    private static int[] Lookup(FrozenDictionary<string, int[]> buckets, string key) =>
        buckets.TryGetValue(key, out var indices) ? indices : [];
}
