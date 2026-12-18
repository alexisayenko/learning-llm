using LearningLlm;

namespace LearningLlm.Tests;

public class CharTokenizerTests
{
    private static CharTokenizer TokenizerFor(string text) => new(new Vocabulary(text));

    [Fact]
    public void Encode_maps_each_character_to_its_id()
    {
        Assert.Equal(new[] { 2, 0, 1, 0 }, TokenizerFor("abc").Encode("caba"));
    }

    [Fact]
    public void Decode_maps_ids_back_to_text()
    {
        Assert.Equal("caba", TokenizerFor("abc").Decode([2, 0, 1, 0]));
    }

    [Fact]
    public void Round_trip_returns_the_whole_corpus_text()
    {
        var corpus = Corpus.Load(Path.Combine(AppContext.BaseDirectory, "data", "sample.normalized.txt"));
        var tokenizer = TokenizerFor(corpus.Text);

        Assert.True(corpus.Length > 0);
        Assert.Equal(corpus.Text, tokenizer.Decode(tokenizer.Encode(corpus.Text)));
    }

    [Fact]
    public void Encode_throws_on_character_outside_the_vocabulary()
    {
        var exception = Assert.Throws<ArgumentException>(() => TokenizerFor("abc").Encode("abz"));

        Assert.Contains("'z'", exception.Message);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(3)]
    public void Decode_throws_on_id_outside_the_vocabulary(int unknownId)
    {
        var exception = Assert.Throws<ArgumentException>(() => TokenizerFor("abc").Decode([0, unknownId]));

        Assert.Contains(unknownId.ToString(), exception.Message);
    }

    [Fact]
    public void Empty_string_encodes_to_no_ids_and_decodes_back()
    {
        var tokenizer = TokenizerFor("abc");

        Assert.Empty(tokenizer.Encode(""));
        Assert.Equal("", tokenizer.Decode([]));
    }
}
