using LearningLlm;

namespace LearningLlm.Tests;

public class VocabularyTests
{
    [Fact]
    public void Size_equals_number_of_distinct_characters()
    {
        var vocabulary = new Vocabulary("hello world");

        Assert.Equal(8, vocabulary.Size);
    }

    [Fact]
    public void Ids_follow_ordinal_character_order()
    {
        var vocabulary = new Vocabulary("ba\nB a1");

        Assert.Equal(new[] { '\n', ' ', '1', 'B', 'a', 'b' }, vocabulary.Characters);

        for (var id = 0; id < vocabulary.Size; id++)
        {
            Assert.True(vocabulary.TryGetId(vocabulary.Characters[id], out var actual));
            Assert.Equal(id, actual);
        }
    }

    [Fact]
    public void Ids_do_not_depend_on_character_order_in_the_text()
    {
        var first = new Vocabulary("the quick brown fox");
        var second = new Vocabulary("xof nworb kciuq eht");

        Assert.Equal(first.Characters, second.Characters);
    }

    [Fact]
    public void Lookup_works_in_both_directions()
    {
        var vocabulary = new Vocabulary("abc");

        Assert.True(vocabulary.TryGetId('b', out var id));
        Assert.Equal(1, id);
        Assert.True(vocabulary.TryGetCharacter(1, out var character));
        Assert.Equal('b', character);
    }

    [Fact]
    public void Lookup_reports_unknown_character_and_id()
    {
        var vocabulary = new Vocabulary("abc");

        Assert.False(vocabulary.TryGetId('z', out _));
        Assert.False(vocabulary.TryGetCharacter(-1, out _));
        Assert.False(vocabulary.TryGetCharacter(3, out _));
    }

    [Fact]
    public void From_tokens_uses_the_position_in_the_list_as_the_id()
    {
        var vocabulary = Vocabulary.FromTokens(['b', ' ', 'a']);

        Assert.Equal(new[] { 'b', ' ', 'a' }, vocabulary.Characters);
        Assert.True(vocabulary.TryGetId('a', out var id));
        Assert.Equal(2, id);
    }

    [Fact]
    public void From_tokens_gives_the_same_vocabulary_as_building_from_text()
    {
        var built = new Vocabulary("мама мыла раму");

        Assert.Equal(built.Characters, Vocabulary.FromTokens(built.Characters).Characters);
    }

    [Fact]
    public void From_tokens_rejects_a_token_listed_twice()
    {
        var error = Assert.Throws<ArgumentException>(() => Vocabulary.FromTokens(['a', 'b', 'a']));

        Assert.Contains("'a'", error.Message);
    }

    [Fact]
    public void Empty_text_gives_empty_vocabulary()
    {
        Assert.Equal(0, new Vocabulary("").Size);
    }
}
