using System.Text;
using LearningLlm;

namespace LearningLlm.Tests;

public sealed class TokenizerTrainStepTests : IDisposable
{
    private readonly string _directory = Directory.CreateTempSubdirectory("learning-llm-").FullName;

    public void Dispose() => Directory.Delete(_directory, recursive: true);

    private string WriteCorpus(string name, string text)
    {
        var path = Path.Combine(_directory, name);
        File.WriteAllText(path, text, new UTF8Encoding(false));
        return path;
    }

    [Theory]
    [InlineData("book.normalized.txt", "book.vocab.tsv")]
    [InlineData("old-man.ru.normalized.txt", "old-man.ru.vocab.tsv")]
    [InlineData("book.txt", "book.vocab.tsv")]
    public void Default_vocabulary_name_replaces_the_corpus_suffix(string corpus, string expected)
    {
        Assert.Equal(expected, TokenizerTrainStep.DefaultVocabularyPath(corpus));
    }

    [Fact]
    public void Writes_the_vocabulary_next_to_the_corpus_by_default()
    {
        var corpus = WriteCorpus("book.normalized.txt", "мама мыла раму");
        var report = new StringWriter();

        var vocabularyPath = TokenizerTrainStep.Run(corpus, null, report);

        Assert.Equal(Path.Combine(_directory, "book.vocab.tsv"), vocabularyPath);
        Assert.Equal(
            "id\ttoken\n0\t \n1\tа\n2\tл\n3\tм\n4\tр\n5\tу\n6\tы\n",
            File.ReadAllText(vocabularyPath, Encoding.UTF8));
        Assert.Contains("Corpus size:     14 characters", report.ToString());
        Assert.Contains("Vocabulary size: 7 tokens", report.ToString());
        Assert.Contains("Vocabulary:        а л м р у ы", report.ToString());
    }

    [Fact]
    public void Writes_to_the_given_vocabulary_path()
    {
        var corpus = WriteCorpus("book.normalized.txt", "ab");
        var vocabularyPath = Path.Combine(_directory, "custom.tsv");

        Assert.Equal(vocabularyPath, TokenizerTrainStep.Run(corpus, vocabularyPath, TextWriter.Null));
        Assert.Equal(new[] { 'a', 'b' }, VocabularyFile.Load(vocabularyPath).Characters);
    }
}
