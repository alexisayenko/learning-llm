using System.Text;
using LearningLlm;

namespace LearningLlm.Tests;

public sealed class NgramStepTests : IDisposable
{
    private const string Text = "— да, — сказал он.\n\"нет!\" — и ушёл по-своему.\n— да, — сказала она.\n";

    private readonly string _directory = Directory.CreateTempSubdirectory("learning-llm-").FullName;

    public void Dispose() => Directory.Delete(_directory, recursive: true);

    private string WriteFile(string name, string text)
    {
        var path = Path.Combine(_directory, name);
        File.WriteAllText(path, text, new UTF8Encoding(false));
        return path;
    }

    private static NgramModel Train(string text, int order, double smoothing = 0.01)
    {
        var vocabulary = new Vocabulary(text);
        return NgramModel.Train(vocabulary, new CharTokenizer(vocabulary).Encode(text), order, smoothing);
    }

    [Theory]
    [InlineData("book.normalized.txt", 3, "book.3gram.tsv")]
    [InlineData("old-man.ru.normalized.txt", 12, "old-man.ru.12gram.tsv")]
    [InlineData("book.txt", 1, "book.1gram.tsv")]
    public void Default_model_name_carries_n(string corpus, int order, string expected)
    {
        Assert.Equal(expected, NgramTrainStep.DefaultModelPath(corpus, order));
    }

    [Theory]
    [InlineData(1)]
    [InlineData(2)]
    [InlineData(3)]
    [InlineData(7)]
    public void Model_file_round_trips_including_awkward_characters(int order)
    {
        var model = Train(Text + "\\\t \t\\", order, smoothing: 0.025);
        var path = Path.Combine(_directory, "model.tsv");

        NgramModelFile.Write(model, path);
        var loaded = NgramModelFile.Read(path);

        Assert.Equal(model.Order, loaded.Order);
        Assert.Equal(model.Smoothing, loaded.Smoothing);
        Assert.Equal(model.Vocabulary.Characters, loaded.Vocabulary.Characters);
        Assert.Contains('\n', loaded.Vocabulary.Characters);
        Assert.Contains('\t', loaded.Vocabulary.Characters);
        Assert.Contains('\\', loaded.Vocabulary.Characters);
        Assert.Equal(
            model.Counts.Select(ngram => (string.Join(' ', ngram.Context), ngram.Next, ngram.Count)),
            loaded.Counts.Select(ngram => (string.Join(' ', ngram.Context), ngram.Next, ngram.Count)));

        var history = new CharTokenizer(model.Vocabulary).Encode("— да, — ск");
        Assert.Equal(model.NextTokenProbabilities(history), loaded.NextTokenProbabilities(history));
    }

    [Fact]
    public void Model_file_is_a_readable_list_of_the_ngrams_that_occur()
    {
        var path = Path.Combine(_directory, "model.tsv");

        NgramModelFile.Write(Train("a\na a", 3), path);

        Assert.Equal(
            "n\t3\nsmoothing\t0.01\nvocabulary\t\\n\t \ta\ncontext\tnext\tcount\na\\n\ta\t1\na \ta\t1\n\\na\t \t1\n",
            File.ReadAllText(path));
    }

    [Theory]
    [InlineData("n\t2\nsmoothing\t0\nvocabulary\ta\tb\ncontext\tnext\tcount\n")]
    [InlineData("n\t2\nsmoothing\t0\nvocabulary\ta\tb\ncontext\tnext\tcount\nab\tb\t1\n")]
    [InlineData("n\t2\nsmoothing\t0\nvocabulary\ta\tb\ncontext\tnext\tcount\na\tz\t1\n")]
    [InlineData("n\t2\nsmoothing\t0\nvocabulary\ta\ta\ncontext\tnext\tcount\na\ta\t1\n")]
    [InlineData("n\t2\nsmoothing\t0\nvocabulary\ta\tb\ncontext\tnext\tcount\na\tb\t0\n")]
    [InlineData("order\t2\nsmoothing\t0\nvocabulary\ta\tb\ncontext\tnext\tcount\na\tb\t1\n")]
    public void Broken_model_file_is_rejected(string content)
    {
        var path = WriteFile("broken.tsv", content);

        Assert.Throws<FormatException>(() => NgramModelFile.Read(path));
    }

    [Fact]
    public void Train_writes_the_model_next_to_the_corpus_and_reports_both_losses()
    {
        var corpus = WriteFile("book.normalized.txt", "abababababababababab");
        var report = new StringWriter();

        TokenizerTrainStep.Run(corpus, null, TextWriter.Null);
        var modelPath = NgramTrainStep.Run(corpus, new NgramTrainOptions(3, 0.1, 0), null, null, report);

        Assert.Equal(Path.Combine(_directory, "book.3gram.tsv"), modelPath);
        Assert.True(File.Exists(modelPath));
        Assert.Contains("Training part:     18 tokens", report.ToString());
        Assert.Contains("Validation part:   2 tokens", report.ToString());
        Assert.Contains("Possible contexts: 4 ", report.ToString());
        Assert.Contains("Contexts seen:     2 distinct", report.ToString());
        Assert.Contains("Seen exactly once: 0.0%", report.ToString());
        Assert.Contains("Training loss:     0.0000 nats", report.ToString());
        Assert.Contains("Validation loss:   0.0000 nats", report.ToString());
        Assert.Contains("Uniform guess:     0.6931 nats", report.ToString());
    }

    [Fact]
    public void Train_counts_only_the_training_part()
    {
        var corpus = WriteFile("book.normalized.txt", "aaaaaaaaaaaaaaaaaaab");

        TokenizerTrainStep.Run(corpus, null, TextWriter.Null);
        var model = NgramModelFile.Read(
            NgramTrainStep.Run(corpus, new NgramTrainOptions(2, 0.1, 0), null, null, TextWriter.Null));

        Assert.Equal(1, model.DistinctNgrams);
        Assert.Equal(2, model.Vocabulary.Size);
    }

    [Fact]
    public void Train_without_smoothing_reports_an_infinite_validation_loss_instead_of_failing()
    {
        var corpus = WriteFile("book.normalized.txt", "aaaaaaaaaaaaaaaaaaab");
        var report = new StringWriter();

        TokenizerTrainStep.Run(corpus, null, TextWriter.Null);
        NgramTrainStep.Run(corpus, new NgramTrainOptions(2, 0.1, 0), null, null, report);

        Assert.Contains("Validation loss:   infinite", report.ToString());
    }

    [Fact]
    public void Train_rejects_n_larger_than_the_training_part()
    {
        var corpus = WriteFile("book.normalized.txt", "abababababababababab");

        TokenizerTrainStep.Run(corpus, null, TextWriter.Null);

        Assert.Throws<ArgumentException>(
            () => NgramTrainStep.Run(corpus, new NgramTrainOptions(19, 0.1, 0.01), null, null, TextWriter.Null));
    }

    [Fact]
    public void Train_options_have_defaults_and_need_n()
    {
        Assert.Equal(
            new NgramTrainOptions(4, 0.1, 0.01),
            NgramTrainOptions.Parse(new Dictionary<string, string> { ["--n"] = "4" }));
        Assert.Equal(
            new NgramTrainOptions(2, 0.25, 0),
            NgramTrainOptions.Parse(new Dictionary<string, string>
            {
                ["--n"] = "2", ["--validation"] = "0.25", ["--smoothing"] = "0"
            }));
        Assert.Throws<FormatException>(() => NgramTrainOptions.Parse(new Dictionary<string, string>()));
    }

    [Theory]
    [InlineData(40, 2, "1600")]
    [InlineData(42, 4, "3111696")]
    [InlineData(42, 0, "1")]
    [InlineData(42, 19, "6.9e+30")]
    public void Possible_contexts_are_printed_in_full_or_in_scientific_form(int vocabularySize, int contextLength, string expected)
    {
        Assert.Equal(expected, NgramTrainStep.PossibleContexts(vocabularySize, contextLength));
    }

    [Fact]
    public void Same_seed_gives_the_same_text_and_another_seed_a_different_one()
    {
        var model = Train(Text, 3);
        var options = GenerateOptions.Default with { Length = 200 };

        var first = NgramGenerateStep.Generate(model, options with { Seed = 42 });

        Assert.Equal(first, NgramGenerateStep.Generate(model, options with { Seed = 42 }));
        Assert.NotEqual(first, NgramGenerateStep.Generate(model, options with { Seed = 43 }));
    }

    [Fact]
    public void Greedy_generation_is_the_same_whatever_the_seed()
    {
        var model = Train(Text, 4);
        var options = GenerateOptions.Default with { Greedy = true, Length = 80 };

        Assert.Equal(
            NgramGenerateStep.Generate(model, options with { Seed = 1 }),
            NgramGenerateStep.Generate(model, options with { Seed = 2 }));
    }

    [Fact]
    public void Generated_text_has_the_requested_length_and_starts_with_the_start_text()
    {
        var text = NgramGenerateStep.Generate(Train(Text, 5), GenerateOptions.Default with { Length = 50, Start = "он" });

        Assert.Equal(50, text.Length);
        Assert.StartsWith("он", text);
    }

    [Fact]
    public void High_n_without_smoothing_replays_the_training_text()
    {
        var text = NgramGenerateStep.Generate(
            Train(Text, 12, smoothing: 0), GenerateOptions.Default with { Length = 40, Start = "— да, — сказал он" });

        Assert.Equal(Text[..40], text);
        Assert.Equal(40, Memorization.LongestVerbatimRun(text, Text));
    }

    [Fact]
    public void Generate_step_reports_the_longest_verbatim_run_when_given_a_corpus()
    {
        var corpus = WriteFile("book.normalized.txt", Text);
        var modelPath = Path.Combine(_directory, "model.tsv");
        var report = new StringWriter();

        NgramModelFile.Write(Train(Text, 3), modelPath);
        NgramGenerateStep.Run(modelPath, GenerateOptions.Default with { Length = 60 }, corpus, report);

        Assert.Contains("Longest verbatim run: ", report.ToString());
        Assert.Contains("n:           3 ", report.ToString());
    }
}
