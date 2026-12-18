using System.Text;
using LearningLlm;

namespace LearningLlm.Tests;

public sealed class BigramStepTests : IDisposable
{
    private const string Text = "— да, — сказал он.\n\"нет!\" — и ушёл по-своему.\n";

    private readonly string _directory = Directory.CreateTempSubdirectory("learning-llm-").FullName;

    public void Dispose() => Directory.Delete(_directory, recursive: true);

    private string WriteCorpus(string name, string text)
    {
        var path = Path.Combine(_directory, name);
        File.WriteAllText(path, text, new UTF8Encoding(false));
        return path;
    }

    private static BigramModel Train(string text)
    {
        var vocabulary = new Vocabulary(text);
        return BigramModel.Train(vocabulary, new CharTokenizer(vocabulary).Encode(text));
    }

    [Theory]
    [InlineData("book.normalized.txt", "book.bigram.tsv")]
    [InlineData("old-man.ru.normalized.txt", "old-man.ru.bigram.tsv")]
    [InlineData("book.txt", "book.bigram.tsv")]
    public void Default_model_name_replaces_the_corpus_suffix(string corpus, string expected)
    {
        Assert.Equal(expected, BigramTrainStep.DefaultModelPath(corpus));
    }

    [Fact]
    public void Model_file_round_trips_including_whitespace_quote_and_dashes()
    {
        var model = Train(Text + "\\\t");
        var path = Path.Combine(_directory, "model.tsv");

        BigramModelFile.Write(model, path);
        var loaded = BigramModelFile.Read(path);

        Assert.Equal(model.Vocabulary.Characters, loaded.Vocabulary.Characters);
        Assert.Contains(' ', loaded.Vocabulary.Characters);
        Assert.Contains('\n', loaded.Vocabulary.Characters);
        Assert.Contains('"', loaded.Vocabulary.Characters);
        Assert.Contains('-', loaded.Vocabulary.Characters);
        Assert.Contains('—', loaded.Vocabulary.Characters);

        for (var current = 0; current < model.Vocabulary.Size; current++)
        for (var next = 0; next < model.Vocabulary.Size; next++)
            Assert.Equal(model.Count(current, next), loaded.Count(current, next));
    }

    [Fact]
    public void Model_file_is_a_readable_table_of_counts()
    {
        var path = Path.Combine(_directory, "model.tsv");

        BigramModelFile.Write(Train("a\na a"), path);

        Assert.Equal("current -> next\t\\n\t \ta\n\\n\t0\t0\t1\n \t0\t0\t1\na\t1\t1\t0\n", File.ReadAllText(path));
    }

    [Fact]
    public void Model_file_with_a_missing_row_is_rejected()
    {
        var path = WriteCorpus("broken.tsv", "current -> next\ta\tb\na\t0\t1\n");

        Assert.Throws<FormatException>(() => BigramModelFile.Read(path));
    }

    [Fact]
    public void Train_writes_the_model_next_to_the_corpus_and_reports_the_loss()
    {
        var corpus = WriteCorpus("book.normalized.txt", "abab");
        var report = new StringWriter();

        TokenizerTrainStep.Run(corpus, null, TextWriter.Null);
        var modelPath = BigramTrainStep.Run(corpus, null, null, report);

        Assert.Equal(Path.Combine(_directory, "book.bigram.tsv"), modelPath);
        Assert.True(File.Exists(modelPath));
        Assert.Contains("Corpus size:      4 tokens", report.ToString());
        Assert.Contains("Vocabulary size:  2 tokens", report.ToString());
        Assert.Contains("Distinct bigrams: 2 seen out of 4 possible", report.ToString());
        Assert.Contains("Loss:             0.0000 nats", report.ToString());
        Assert.Contains("Uniform guess:    0.6931 nats", report.ToString());
    }

    [Fact]
    public void Train_takes_token_ids_from_the_vocabulary_file_and_writes_to_the_given_model_path()
    {
        var corpus = WriteCorpus("book.normalized.txt", "abab");
        var vocabularyPath = WriteCorpus("shuffled.tsv", "id\ttoken\n0\tb\n1\ta\n");
        var modelPath = Path.Combine(_directory, "custom.tsv");

        Assert.Equal(modelPath, BigramTrainStep.Run(corpus, vocabularyPath, modelPath, TextWriter.Null));

        Assert.Equal("current -> next\tb\ta\nb\t0\t1\na\t2\t0\n", File.ReadAllText(modelPath));
        Assert.Equal(new[] { 'b', 'a' }, BigramModelFile.Read(modelPath).Vocabulary.Characters);
    }

    [Fact]
    public void Train_without_a_vocabulary_file_fails_and_says_to_run_tokenizer_train()
    {
        var corpus = WriteCorpus("book.normalized.txt", "abab");

        var error = Assert.Throws<FileNotFoundException>(() => BigramTrainStep.Run(corpus, null, null, TextWriter.Null));

        Assert.Contains("Run tokenizer-train first", error.Message);
    }

    [Fact]
    public void Model_file_with_a_repeated_header_character_is_rejected()
    {
        var path = WriteCorpus("broken.tsv", "current -> next\ta\ta\na\t0\t1\na\t1\t0\n");

        Assert.Throws<FormatException>(() => BigramModelFile.Read(path));
    }

    [Fact]
    public void Greedy_generation_is_the_same_whatever_the_seed()
    {
        var model = Train(Text);
        var options = GenerateOptions.Default with { Greedy = true, Length = 80 };

        Assert.Equal(
            BigramGenerateStep.Generate(model, options with { Seed = 1 }),
            BigramGenerateStep.Generate(model, options with { Seed = 2 }));
    }

    [Fact]
    public void Same_seed_gives_the_same_text_and_another_seed_a_different_one()
    {
        var model = Train(Text);
        var options = GenerateOptions.Default with { Length = 200 };

        var first = BigramGenerateStep.Generate(model, options with { Seed = 42 });

        Assert.Equal(first, BigramGenerateStep.Generate(model, options with { Seed = 42 }));
        Assert.NotEqual(first, BigramGenerateStep.Generate(model, options with { Seed = 43 }));
    }

    [Fact]
    public void Generated_text_has_the_requested_length_and_starts_with_the_start_text()
    {
        var model = Train(Text);

        var text = BigramGenerateStep.Generate(model, GenerateOptions.Default with { Length = 50, Start = "он" });

        Assert.Equal(50, text.Length);
        Assert.StartsWith("он", text);
    }

    [Fact]
    public void Default_start_is_the_newline_token()
    {
        var text = BigramGenerateStep.Generate(Train(Text), GenerateOptions.Default with { Length = 10 });

        Assert.StartsWith("\n", text);
    }

    [Fact]
    public void Start_text_outside_the_vocabulary_is_rejected()
    {
        Assert.Throws<ArgumentException>(
            () => BigramGenerateStep.Generate(Train(Text), GenerateOptions.Default with { Start = "z" }));
    }

    [Fact]
    public void Options_are_parsed_from_the_command_line()
    {
        var options = GenerateOptions.Parse(
            ["--length", "120", "--temperature", "0.5", "--seed", "7", "--greedy", "--start", "он "]);

        Assert.Equal(new GenerateOptions(120, 0.5, 7, true, "он "), options);
        Assert.Equal(GenerateOptions.Default, GenerateOptions.Parse([]));
        Assert.Throws<FormatException>(() => GenerateOptions.Parse(["--tempo", "1"]));
        Assert.Throws<FormatException>(() => GenerateOptions.Parse(["--length"]));
    }
}
