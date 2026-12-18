using System.Globalization;

namespace LearningLlm;

public sealed record GenerateOptions(int Length, double Temperature, int Seed, bool Greedy, string? Start)
{
    public static GenerateOptions Default { get; } = new(Length: 300, Temperature: 1.0, Seed: 42, Greedy: false, Start: null);

    public static GenerateOptions Parse(string[] args)
    {
        var options = Default;

        for (var i = 0; i < args.Length; i++)
        {
            if (args[i] == "--greedy")
            {
                options = options with { Greedy = true };
                continue;
            }

            if (i + 1 == args.Length)
                throw new FormatException($"Option '{args[i]}' is unknown or is missing its value.");

            var value = args[++i];

            options = args[i - 1] switch
            {
                "--length" => options with { Length = int.Parse(value, CultureInfo.InvariantCulture) },
                "--temperature" => options with { Temperature = double.Parse(value, CultureInfo.InvariantCulture) },
                "--seed" => options with { Seed = int.Parse(value, CultureInfo.InvariantCulture) },
                "--start" => options with { Start = value },
                var unknown => throw new FormatException($"Unknown option '{unknown}'.")
            };
        }

        return options;
    }
}

public static class BigramGenerateStep
{
    public static string Generate(BigramModel model, GenerateOptions options)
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

        // A bigram model looks only at the last token, so the rest of the
        // start text is carried over unchanged.
        var continuation = model.Generate(start[^1], options.Length - start.Length + 1, pickNext);

        return tokenizer.Decode(start[..^1].Concat(continuation));
    }

    public static void Run(string modelPath, GenerateOptions options, TextWriter output)
    {
        var model = BigramModelFile.Read(modelPath);
        var text = Generate(model, options);

        output.WriteLine($"Model:       {Path.GetFullPath(modelPath)}");
        output.WriteLine($"Length:      {options.Length} tokens");
        output.WriteLine(options.Greedy
            ? "Mode:        greedy (always the most likely token, no randomness)"
            : $"Mode:        sampling, temperature {options.Temperature.ToString(CultureInfo.InvariantCulture)}, seed {options.Seed}");
        output.WriteLine($"Start:       {Escape.Visible(options.Start ?? DefaultStart(model.Vocabulary))}");
        output.WriteLine();
        output.WriteLine(text);
    }

    private static string DefaultStart(Vocabulary vocabulary) =>
        vocabulary.TryGetId('\n', out _) ? "\n" : vocabulary.Characters[0].ToString();
}
