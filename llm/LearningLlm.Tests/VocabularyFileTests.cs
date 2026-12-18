using System.Text;
using LearningLlm;

namespace LearningLlm.Tests;

public sealed class VocabularyFileTests : IDisposable
{
    private readonly string _directory = Directory.CreateTempSubdirectory("learning-llm-").FullName;

    public void Dispose() => Directory.Delete(_directory, recursive: true);

    private string Write(string content)
    {
        var path = Path.Combine(_directory, "book.vocab.tsv");
        File.WriteAllText(path, content, new UTF8Encoding(false));
        return path;
    }

    [Fact]
    public void File_is_a_readable_list_of_ids_and_tokens()
    {
        var path = Path.Combine(_directory, "book.vocab.tsv");

        VocabularyFile.Save(new Vocabulary("ab\n a"), path);

        Assert.Equal("id\ttoken\n0\t\\n\n1\t \n2\ta\n3\tb\n", File.ReadAllText(path));
    }

    [Fact]
    public void Round_trip_keeps_awkward_characters_and_their_ids()
    {
        var vocabulary = new Vocabulary("да, — \"нет\"!\nпо-своему\t\\\r\u0001ё");
        var path = Path.Combine(_directory, "book.vocab.tsv");

        VocabularyFile.Save(vocabulary, path);
        var loaded = VocabularyFile.Load(path);

        Assert.Equal(vocabulary.Characters, loaded.Characters);

        foreach (var character in " \n\t\r\\\"-—")
        {
            Assert.True(vocabulary.TryGetId(character, out var expected));
            Assert.True(loaded.TryGetId(character, out var actual));
            Assert.Equal(expected, actual);
        }
    }

    [Fact]
    public void Load_keeps_the_order_of_the_file_even_when_it_is_not_sorted()
    {
        var loaded = VocabularyFile.Load(Write("id\ttoken\n0\tб\n1\tа\n"));

        Assert.Equal(new[] { 'б', 'а' }, loaded.Characters);
    }

    [Fact]
    public void Load_rejects_a_token_listed_twice()
    {
        var error = Assert.Throws<FormatException>(() => VocabularyFile.Load(Write("id\ttoken\n0\tа\n1\tб\n2\tа\n")));

        Assert.Contains("'а'", error.Message);
    }

    [Theory]
    [InlineData("")]
    [InlineData("0\tа\n")]
    [InlineData("id\ttoken\nа\n")]
    [InlineData("id\ttoken\n0\tа\tб\n")]
    [InlineData("id\ttoken\n1\tа\n")]
    [InlineData("id\ttoken\n0\tа\n2\tб\n")]
    [InlineData("id\ttoken\nzero\tа\n")]
    [InlineData("id\ttoken\n0\tаб\n")]
    [InlineData("id\ttoken\n0\t\n")]
    [InlineData("id\ttoken\n0\t\\q\n")]
    public void Load_rejects_a_malformed_file(string content)
    {
        Assert.Throws<FormatException>(() => VocabularyFile.Load(Write(content)));
    }

    [Fact]
    public void Load_of_a_missing_file_says_to_run_tokenizer_train()
    {
        var error = Assert.Throws<FileNotFoundException>(
            () => VocabularyFile.Load(Path.Combine(_directory, "missing.vocab.tsv")));

        Assert.Contains("missing.vocab.tsv", error.Message);
        Assert.Contains("tokenizer-train", error.Message);
    }
}
