/*! This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

using System.Text.Json;
using System.Text.Json.Nodes;
using Keycard.Conditions;
using Xunit;

namespace Keycard.Tests;

public class PolicyGetConditionTests
{
    private const string Read = "Read";
    private static readonly Subject Article = Subject.Named("Article");

    private static Policy PolicyOf(string rulesJson, string metaJson = "null") =>
        new(PolicyJson.FromJson($$"""{ "version": "0.1", "meta": {{metaJson}}, "rules": {{rulesJson}} }"""));

    private static void AssertCondition(string expectedJson, IReadOnlyDictionary<string, object?> actual) =>
        Assert.True(
            JsonNode.DeepEquals(JsonNode.Parse(expectedJson), JsonNode.Parse(JsonSerializer.Serialize(actual))),
            $"expected {expectedJson}, got {JsonSerializer.Serialize(actual)}");

    [Fact]
    public void IsNeverTrueWhenNoRuleMatches()
    {
        var policy = PolicyOf("""[["allow", "Update", "Article"], ["allow", "Read", "Comment"]]""");

        AssertCondition("""{ "$never": true }""", policy.GetCondition(Read, Article));
    }

    [Fact]
    public void IsAlwaysTrueForAnUnconditionalAllow()
    {
        var policy = PolicyOf("""[["allow", "Read", "Article"]]""");

        AssertCondition("""{ "$always": true }""", policy.GetCondition(Read, Article));
    }

    [Fact]
    public void IsASingleMatchingRulesOwnCondition()
    {
        var policy = PolicyOf("""[["allow", "Read", "Article", { "ownerId": 1 }]]""");

        AssertCondition("""{ "ownerId": 1 }""", policy.GetCondition(Read, Article));
    }

    [Fact]
    public void OrsAllowRulesTogether()
    {
        var policy = PolicyOf("""
            [
              ["allow", "Read", "Article", { "status": "published" }],
              ["allow", "Read", "Article", { "ownerId": 7 }]
            ]
            """);

        AssertCondition("""{ "$or": [{ "status": "published" }, { "ownerId": 7 }] }""", policy.GetCondition(Read, Article));
    }

    [Fact]
    public void ADenyRuleNegatesItsConditionOverTheRulesBeforeItButNotAfter()
    {
        // Arrange
        var policy = PolicyOf("""
            [
              ["allow", "Read", "Article"],
              ["deny", "Read", "Article", { "status": "archived" }],
              ["allow", "Read", "Article", { "ownerId": 7 }]
            ]
            """);

        // Act
        var condition = policy.GetCondition(Read, Article);

        // Assert
        AssertCondition("""{ "$or": [{ "$not": { "status": "archived" } }, { "ownerId": 7 }] }""", condition);
    }

    [Fact]
    public void ADenyAfterConditionalAllowsAndsTheNegation()
    {
        var policy = PolicyOf("""
            [
              ["allow", "Read", "Article", { "ownerId": 7 }],
              ["deny", "Read", "Article", { "status": "archived" }],
              ["deny", "Read", "Article", { "status": "draft" }]
            ]
            """);

        AssertCondition(
            """{ "$and": [{ "ownerId": 7 }, { "$not": { "status": "archived" } }, { "$not": { "status": "draft" } }] }""",
            policy.GetCondition(Read, Article));
    }

    [Fact]
    public void AnUnconditionalRuleDiscardsEveryRuleBeforeIt()
    {
        var policy = PolicyOf("""
            [
              ["allow", "Read", "Article", { "ownerId": 7 }],
              ["deny", "Read", "_ANY_"],
              ["allow", "Read", "Article", { "status": "published" }]
            ]
            """);

        AssertCondition("""{ "status": "published" }""", policy.GetCondition(Read, Article));
    }

    [Fact]
    public void TreatsAnEmptyAndOrRuleConditionLikeAlwaysNever()
    {
        var policy = PolicyOf("""
            [
              ["allow", "Read", "Article", { "ownerId": 7 }],
              ["deny", "Read", "Article", { "$and": [] }],
              ["allow", "Read", "Article", { "$or": [] }]
            ]
            """);

        AssertCondition("""{ "$never": true }""", policy.GetCondition(Read, Article));
    }

    [Fact]
    public void FlattensNestedOrsFromRuleConditions()
    {
        var policy = PolicyOf("""
            [
              ["allow", "Read", "Article", { "$or": [{ "status": "published" }, { "status": "featured" }] }],
              ["allow", "Read", "Article", { "ownerId": 7 }]
            ]
            """);

        AssertCondition(
            """{ "$or": [{ "status": "published" }, { "status": "featured" }, { "ownerId": 7 }] }""",
            policy.GetCondition(Read, Article));
    }

    [Fact]
    public void IncludesWildcardRulesAndHonorsADisabledWildcard()
    {
        // Arrange
        var policy = PolicyOf(
            """[["allow", "_ANY_", "Article", { "ownerId": 1 }], ["allow", "Read", "_ANY_"]]""",
            """{ "anySubject": null }""");

        // Act
        var condition = policy.GetCondition(Read, Article);

        // Assert
        AssertCondition("""{ "ownerId": 1 }""", condition);
    }

    [Fact]
    public void IgnoresTheSubjectsClaims()
    {
        var policy = PolicyOf("""[["allow", "Read", "Article", { "ownerId": 1 }]]""");

        var condition = policy.GetCondition(Read, Subject.Named("Article", new Dictionary<string, object?> { ["ownerId"] = 2 }));

        AssertCondition("""{ "ownerId": 1 }""", condition);
    }

    [Fact]
    public void ReturnsAReadOnlyCondition()
    {
        var policy = PolicyOf("""
            [
              ["allow", "Read", "Article", { "status": "published" }],
              ["allow", "Read", "Article", { "ownerId": 7 }]
            ]
            """);

        var condition = policy.GetCondition(Read, Article);

        Assert.Throws<NotSupportedException>(() => ((IDictionary<string, object?>)condition)["$or"] = null);
        Assert.Throws<NotSupportedException>(() => ((IList<object?>)condition["$or"]!).Clear());
        Assert.Throws<NotSupportedException>(() => ((IDictionary<string, object?>)policy.GetCondition(Read, "Comment")).Clear());
    }

    public static IEnumerable<object[]> ClaimsCases() =>
    [
        [new Dictionary<string, object?> { ["ownerId"] = 7, ["status"] = "archived" }, true],
        [new Dictionary<string, object?> { ["ownerId"] = 1, ["status"] = "archived" }, false],
        [new Dictionary<string, object?> { ["ownerId"] = 1, ["status"] = "published" }, true],
        [new Dictionary<string, object?> { ["ownerId"] = 1 }, true],
        [new Dictionary<string, object?>(), true],
    ];

    [Theory]
    [MemberData(nameof(ClaimsCases))]
    public void EvaluatesLikeCan(Dictionary<string, object?> claims, bool expected)
    {
        // Arrange
        var policy = PolicyOf("""
            [
              ["allow", "Read", "Article"],
              ["deny", "Read", "Article", { "status": "archived" }],
              ["allow", "Read", "Article", { "ownerId": 7 }]
            ]
            """);

        // Act
        var viaCondition = new ConditionResolver().Evaluate(claims, policy.GetCondition(Read, Article));

        // Assert
        Assert.Equal(expected, viaCondition);
        Assert.Equal(expected, policy.Can(Read, Subject.Named("Article", claims)));
    }
}
