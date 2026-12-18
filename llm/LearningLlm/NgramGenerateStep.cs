using System.Globalization;

namespace LearningLlm;

public static class NgramGenerateStep
{
    public static string Generate(NgramModel model, GenerateOptions options)
    {
        var tokenizer = new CharTokenizer(model.Vocabulary);
        var start = tokenizer.Encode(options.Start ?? DefaultStart(model.Vocabulary));

        if (start.Length == 0)
            throw new ArgumentException("Start text must not be empty.", nameof(options));

        if (options.Length < start.Length)
            throw new ArgumentException(
                $"Length {options.Length} is shorter than the start text ({start.Length} tokens).", nameof(options));

        var random = new Random(options.Seed);
        Func<double[], int> pickNext = options.Greedy
            ? Sampler.Greedy
            : probabilities => Sampler.Sample(probabilities, options.Temperature, random);

        return tokenizer.Decode(model.Generate(start, options.Length, pickNext));
    }

    public static void Run(string modelPath, GenerateOptions options, string? corpusPath, TextWriter output)
    {
        var model = NgramModelFile.Read(modelPath);
        var text = Generate(model, options);

        output.WriteLine($"Model:       {Path.GetFullPath(modelPath)}");
        output.WriteLine($"n:           {model.Order} (context: the previous {model.ContextLength} tokens)");
        output.WriteLine($"Length:      {options.Length} tokens");
        output.WriteLine(options.Greedy
            ? "Mode:        greedy (always the most likely token, no randomness)"
            : $"Mode:        sampling, temperature {options.Temperature.ToString(CultureInfo.InvariantCulture)}, seed {options.Seed}");
        output.WriteLine($"Start:       {Escape.Visible(options.Start ?? DefaultStart(model.Vocabulary))}");

        if (corpusPath is not null)
        {
            var run = Memorization.LongestVerbatimRun(text, Corpus.Load(corpusPath).Text);
            output.WriteLine($"Longest verbatim run: {run} tokens in a row are found word for word in {Path.GetFullPath(corpusPath)}");
        }

        output.WriteLine();
        output.WriteLine(text);
    }

    private static string DefaultStart(Vocabulary vocabulary) =>
        vocabulary.TryGetId('\n', out _) ? "\n" : vocabulary.Characters[0].ToString();
}
