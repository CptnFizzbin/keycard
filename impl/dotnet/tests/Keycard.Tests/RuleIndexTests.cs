/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

using Xunit;

namespace Keycard.Tests;

public class RuleIndexTests
{
    private static readonly string[] Actions = ["Read", "Update", "_ANY_", "*"];
    private static readonly string[] Subjects = ["Article", "Comment", "_ANY_", "*"];
    private static readonly string[] QueriedActions = ["Read", "Update", "Delete", "_ANY_", "*"];
    private static readonly string[] QueriedSubjects = ["Article", "Comment", "User", "_ANY_", "*"];

    private static readonly WildcardToken[] Tokens =
    [
        new WildcardToken.Named("_ANY_"),
        new WildcardToken.Named("*"),
        WildcardToken.Off,
    ];

    private static Policy PolicyOf(PolicyMeta? meta, params Rule[] rules) =>
        new(new PolicyDefinition { Meta = meta, Rules = rules });

    // --- RuleIndex.Candidates ---

    [Fact]
    public void CandidatesMatchALinearScanForEveryPairAndWildcardSetting()
    {
        var random = new Random(42);

        for (var run = 0; run < 200; run++)
        {
            var rules = new List<Rule>();
            var size = random.Next(12);
            for (var i = 0; i < size; i++)
            {
                rules.Add(new Rule(
                    random.Next(2) == 0 ? "allow" : "deny",
                    Actions[random.Next(Actions.Length)],
                    Subjects[random.Next(Subjects.Length)]));
            }

            foreach (var anyAction in Tokens)
            {
                foreach (var anySubject in Tokens)
                {
                    var index = new RuleIndex(rules, anyAction, anySubject);

                    foreach (var action in QueriedActions)
                    {
                        foreach (var subject in QueriedSubjects)
                        {
                            var expected = LinearScan(rules, anyAction, anySubject, action, subject);
                            var actual = index.Candidates(action, subject);

                            Assert.True(
                                expected.SequenceEqual(actual),
                                $"run={run} anyAction={anyAction} anySubject={anySubject} query=({action}, {subject})");
                        }
                    }
                }
            }
        }
    }

    [Fact]
    public void CandidatesForAPairWithNoRulesAreEmpty()
    {
        var index = new RuleIndex([new Rule("allow", "Read", "Article")], WildcardToken.OrDefault(null), WildcardToken.OrDefault(null));

        Assert.Empty(index.Candidates("Read", "Comment"));
        Assert.Empty(index.Candidates("Delete", "User"));
        Assert.Empty(new RuleIndex([], WildcardToken.Off, WildcardToken.Off).Candidates("Read", "Article"));
    }

    // --- Policy evaluation through the index ---

    [Fact]
    public void WildcardRuleDeclaredBetweenExactRulesKeepsItsPlaceInLastMatchWins()
    {
        var policy = PolicyOf(null,
            new Rule("allow", "Read", "Article"),
            new Rule("deny", "_ANY_", "Article"),
            new Rule("allow", "Update", "Article"),
            new Rule("deny", "Update", "_ANY_"));

        Assert.False(policy.Can("Read", "Article"));
        Assert.False(policy.Can("Update", "Article"));
        Assert.False(policy.Can("Delete", "Article"));
        Assert.False(policy.Can("Update", "Comment"));
    }

    [Fact]
    public void ExactRuleDeclaredAfterWildcardRulesOverridesThem()
    {
        var policy = PolicyOf(null,
            new Rule("deny", "_ANY_", "_ANY_"),
            new Rule("allow", "_ANY_", "Article"),
            new Rule("deny", "Delete", "_ANY_"),
            new Rule("allow", "Delete", "Article"));

        Assert.True(policy.Can("Delete", "Article"));
        Assert.True(policy.Can("Read", "Article"));
        Assert.False(policy.Can("Delete", "Comment"));
        Assert.False(policy.Can("Read", "Comment"));
    }

    [Fact]
    public void CustomWildcardTokensAreIndexedAsWildcards()
    {
        var meta = new PolicyMeta { AnyAction = new WildcardToken.Named("*"), AnySubject = new WildcardToken.Named("all") };
        var policy = PolicyOf(meta,
            new Rule("allow", "*", "Article"),
            new Rule("deny", "Read", "all"),
            new Rule("allow", "_ANY_", "Comment"));

        Assert.True(policy.Can("Update", "Article"));
        Assert.False(policy.Can("Read", "Article"));
        // "_ANY_" is an ordinary action name once a custom token is declared.
        Assert.False(policy.Can("Update", "Comment"));
        Assert.True(policy.Can("_ANY_", "Comment"));
    }

    [Fact]
    public void DisabledWildcardsLeaveTheLiteralTokenAsAnOrdinaryName()
    {
        var meta = new PolicyMeta { AnyAction = WildcardToken.Off, AnySubject = WildcardToken.Off };
        var policy = PolicyOf(meta,
            new Rule("allow", "_ANY_", "Article"),
            new Rule("allow", "Read", "_ANY_"),
            new Rule("deny", "_ANY_", "_ANY_"));

        Assert.False(policy.Can("Read", "Article"));
        Assert.True(policy.Can("_ANY_", "Article"));
        Assert.True(policy.Can("Read", "_ANY_"));
        Assert.False(policy.Can("_ANY_", "_ANY_"));
        Assert.False(policy.Can("Update", "Comment"));
    }

    [Fact]
    public void PairWithNoMatchingRulesIsDenied()
    {
        var policy = PolicyOf(null,
            new Rule("allow", "Read", "Article"),
            new Rule("allow", "Update", "Comment"));

        Assert.True(policy.Cannot("Read", "Comment"));
        Assert.True(policy.Cannot("Delete", "Article"));
        Assert.True(policy.Cannot("Delete", "User"));
        Assert.True(PolicyOf(null).Cannot("Read", "Article"));
    }

    [Fact]
    public void DefinitionKeepsTheRulesInDeclarationOrder()
    {
        Rule[] rules =
        [
            new Rule("allow", "Read", "Article"),
            new Rule("deny", "_ANY_", "_ANY_"),
            new Rule("allow", "Read", "_ANY_"),
        ];
        var policy = PolicyOf(null, rules);

        Assert.Equal(rules, policy.Definition.Rules);
    }

    private static List<Rule> LinearScan(
        IReadOnlyList<Rule> rules, WildcardToken anyAction, WildcardToken anySubject, string action, string subject)
    {
        var matching = new List<Rule>();
        for (var i = rules.Count - 1; i >= 0; i--)
        {
            var rule = rules[i];
            if (WildcardToken.Matches(action, rule.Action, anyAction) && WildcardToken.Matches(subject, rule.Subject, anySubject))
            {
                matching.Add(rule);
            }
        }

        return matching;
    }
}
