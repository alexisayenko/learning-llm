using System.Text;
using LearningLlm;

namespace LearningLlm.Tests;

public sealed class TokenizeStepTests : IDisposable
{
    private readonly string _directory = Directory.CreateTempSubdirectory("learning-llm-").FullName;

    public void Dispose() => Directory.Delete(_directory, recursive: true);

    private string WriteCorpus(string name, string text)
    {
        var path = Path.Combine(_directory, name);
        File.WriteAllText(path, text, new UTF8Encoding(false));
        return path;
    }

    [Fact]
    public void Tokenizes_the_file_as_is_without_normalizing_it()
    {
        var corpus = WriteCorpus("book.txt", "Ab1 ab");
        var report = new StringWriter();

        TokenizerTrainStep.Run(corpus, null, TextWriter.Null);
        TokenizeStep.Run(corpus, null, report);

        Assert.Contains("Corpus size:     6 characters", report.ToString());
        Assert.Contains("Vocabulary size: 5 tokens", report.ToString());
        Assert.Contains("Whole corpus round trip matches: True", report.ToString());
    }

    [Fact]
    public void Ids_come_from_the_vocabulary_file_not_from_the_corpus()
    {
        var corpus = WriteCorpus("book.txt", "abc");
        var vocabularyPath = WriteCorpus("shuffled.tsv", "id\ttoken\n0\tc\n1\tz\n2\tb\n3\ta\n");
        var report = new StringWriter();

        TokenizeStep.Run(corpus, vocabularyPath, report);

        Assert.Contains("Vocabulary size: 4 tokens", report.ToString());
        Assert.Contains("Encoded:         3 2 0", report.ToString());
    }

    [Fact]
    public void Missing_vocabulary_file_fails_and_says_to_run_tokenizer_train()
    {
        var corpus = WriteCorpus("book.normalized.txt", "abc");

        var error = Assert.Throws<FileNotFoundException>(() => TokenizeStep.Run(corpus, null, TextWriter.Null));

        Assert.Contains(Path.Combine(_directory, "book.vocab.tsv"), error.Message);
        Assert.Contains("Run tokenizer-train first", error.Message);
    }

    [Fact]
    public void Corpus_character_outside_the_vocabulary_fails_and_names_it()
    {
        var trained = WriteCorpus("book.normalized.txt", "abc");
        var vocabularyPath = TokenizerTrainStep.Run(trained, null, TextWriter.Null);
        var other = WriteCorpus("other.txt", "abz");

        var error = Assert.Throws<ArgumentException>(() => TokenizeStep.Run(other, vocabularyPath, TextWriter.Null));

        Assert.Contains("'z'", error.Message);
        Assert.Contains("position 2", error.Message);
        Assert.Contains("not in the vocabulary", error.Message);
    }
}
