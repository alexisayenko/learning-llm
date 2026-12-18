using LearningLlm;

namespace LearningLlm.Tests;

public class TextNormalizerTests
{
    private const string Messy =
        "\t  Старик И МОРЕ (1952) — Ёж; «да»…\r\n\r\n\r\n\r\n  The end: [*] “нет” – 42!\u00a0 \r Ещё?  ";

    [Fact]
    public void Lowercases_letters_including_yo()
    {
        Assert.Equal("ёж и море", TextNormalizer.Normalize("Ёж И МОРЕ"));
    }

    [Theory]
    [InlineData("а\u00a0б", "а б")]
    [InlineData("а\tб", "а б")]
    [InlineData("«а»", "\"а\"")]
    [InlineData("“а”", "\"а\"")]
    [InlineData("„а“", "\"а\"")]
    [InlineData("а…", "а...")]
    [InlineData("а; б", "а, б")]
    [InlineData("а – б", "а — б")]
    public void Maps_character_to_its_replacement(string text, string expected)
    {
        Assert.Equal(expected, TextNormalizer.Normalize(text));
    }

    [Theory]
    [InlineData("а\r\nб", "а\nб")]
    [InlineData("а\rб", "а\nб")]
    public void Normalizes_line_endings_to_newline(string text, string expected)
    {
        Assert.Equal(expected, TextNormalizer.Normalize(text));
    }

    [Fact]
    public void Keeps_allowed_punctuation()
    {
        Assert.Equal("а. б, в! г? д — е-ж \"з\"", TextNormalizer.Normalize("а. б, в! г? д — е-ж \"з\""));
    }

    [Fact]
    public void Drops_latin_letters_digits_and_other_symbols()
    {
        Assert.Equal("да нет", TextNormalizer.Normalize("да abc XYZ 123 (нет) [*]: #№"));
    }

    [Fact]
    public void Collapses_runs_of_spaces()
    {
        Assert.Equal("а б", TextNormalizer.Normalize("а     б"));
    }

    [Fact]
    public void Removes_spaces_at_line_starts_and_ends()
    {
        Assert.Equal("а\nб", TextNormalizer.Normalize("а  \n   б"));
    }

    [Fact]
    public void Collapses_three_or_more_newlines_to_two()
    {
        Assert.Equal("а\n\nб\n\nв\nг", TextNormalizer.Normalize("а\n\n\nб\n \n\n\n\nв\nг"));
    }

    [Fact]
    public void Trims_the_whole_text()
    {
        Assert.Equal("а", TextNormalizer.Normalize("\n \n а \n\n"));
    }

    [Fact]
    public void Is_idempotent()
    {
        var once = TextNormalizer.Normalize(Messy);

        Assert.Equal(once, TextNormalizer.Normalize(once));
    }

    [Fact]
    public void Output_uses_only_allowed_characters()
    {
        var normalized = TextNormalizer.Normalize(Messy);

        Assert.NotEmpty(normalized);
        Assert.All(normalized, character => Assert.Contains(character, TextNormalizer.AllowedCharacters));
    }

    [Fact]
    public void Allowed_set_has_42_distinct_characters()
    {
        Assert.Equal(42, TextNormalizer.AllowedCharacters.Length);
        Assert.Equal(42, TextNormalizer.AllowedCharacters.Distinct().Count());
    }

    [Fact]
    public void Empty_text_stays_empty()
    {
        Assert.Equal("", TextNormalizer.Normalize(""));
    }
}
