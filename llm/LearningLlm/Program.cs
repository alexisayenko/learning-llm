using LearningLlm;

const string Usage = """
    Usage:
      normalize <input> [output]   raw source file -> normalized text corpus file
                                   (default output: <input name>.normalized<.ext>)
      tokenizer-train <corpus> [vocab]
                                   normalized text corpus file -> vocabulary file
                                   (default vocab: <corpus name>.vocab.tsv)
      tokenize <corpus> [--vocab FILE]
                                   normalized text corpus file + vocabulary file -> token ids
                                   (default vocab: <corpus name>.vocab.tsv)
      bigram-train <corpus> [--vocab FILE] [--model FILE]
                                   normalized text corpus file + vocabulary file -> bigram model file
                                   (defaults: <corpus name>.vocab.tsv, <corpus name>.bigram.tsv)
      bigram-generate <model> [--length N] [--temperature T] [--seed S] [--greedy] [--start TEXT]
                                   bigram model file -> generated text
                                   (defaults: length 300, temperature 1.0, seed 42,
                                   start = newline)
      ngram-train <corpus> --n N [--vocab FILE] [--model FILE] [--validation F] [--smoothing K]
                                   normalized text corpus file + vocabulary file -> n-gram model file
                                   (context: the previous N - 1 tokens; N is 1 or more and at most
                                   the number of training tokens)
                                   (defaults: <corpus name>.vocab.tsv, <corpus name>.<N>gram.tsv,
                                   validation 0.1 = the last tenth of the corpus is held out,
                                   smoothing 0.01 = the k of add-k smoothing)
      ngram-generate <model> [--length N] [--temperature T] [--seed S] [--greedy] [--start TEXT]
                     [--corpus FILE]
                                   n-gram model file -> generated text
                                   (same defaults as bigram-generate; with --corpus also the
                                   longest run of generated text found word for word in FILE)
      fit-line [--method grid|climb] [--steps N] [--seed S] [--tolerance T]
                                   points of y = 2x + 3 -> the k and b of y = kx + b, found by search
                                   (grid: every whole k and b from -5 to 5; climb: hill climbing,
                                   random nudges kept only when the loss drops)
                                   (defaults: method climb, steps 10000 = the most iterations,
                                   seed 42, tolerance 0.0001 = the loss to stop at)
      fit-sine [--segments N] [--steps N] [--seed S] [--tolerance T]
                                   points of y = sin(x) -> a chain of N segments, found by hill climbing
                                   (defaults: segments 8, steps 200000, seed 42, tolerance 0.01)

    <corpus name> is the corpus file name without its extension and without ".normalized".
    """;

try
{
    return args switch
    {
        ["normalize", var input] => Normalize(input, null),
        ["normalize", var input, var output] => Normalize(input, output),
        ["tokenizer-train", var corpus] => TokenizerTrain(corpus, null),
        ["tokenizer-train", var corpus, var vocabulary] => TokenizerTrain(corpus, vocabulary),
        ["tokenize", var corpus, .. var options] => Tokenize(corpus, ParseOptions(options, "--vocab")),
        ["bigram-train", var corpus, .. var options] => BigramTrain(corpus, ParseOptions(options, "--vocab", "--model")),
        ["bigram-generate", var model, .. var options] => BigramGenerate(model, options),
        ["ngram-train", var corpus, .. var options] => NgramTrain(
            corpus, ParseOptions(options, "--n", "--vocab", "--model", "--validation", "--smoothing")),
        ["ngram-generate", var model, .. var options] => NgramGenerate(model, options),
        ["fit-line", .. var options] => FitLine(ParseOptions(options, "--method", "--steps", "--seed", "--tolerance")),
        ["fit-sine", .. var options] => FitSine(ParseOptions(options, "--segments", "--steps", "--seed", "--tolerance")),
        [] or ["--help"] => PrintUsage(exitCode: 0),
        _ => PrintUsage(exitCode: 1)
    };
}
catch (Exception error) when (error is FormatException or ArgumentException or OverflowException or FileNotFoundException)
{
    Console.Error.WriteLine(error.Message);
    return 1;
}

static int Normalize(string inputPath, string? outputPath)
{
    if (!File.Exists(inputPath))
        return FileNotFound(inputPath);

    NormalizeStep.Run(inputPath, outputPath, Console.Out);
    return 0;
}

static int TokenizerTrain(string corpusPath, string? vocabularyPath)
{
    if (!File.Exists(corpusPath))
        return FileNotFound(corpusPath);

    TokenizerTrainStep.Run(corpusPath, vocabularyPath, Console.Out);
    return 0;
}

static int Tokenize(string corpusPath, Dictionary<string, string> options)
{
    if (!File.Exists(corpusPath))
        return FileNotFound(corpusPath);

    TokenizeStep.Run(corpusPath, options.GetValueOrDefault("--vocab"), Console.Out);
    return 0;
}

static int BigramTrain(string corpusPath, Dictionary<string, string> options)
{
    if (!File.Exists(corpusPath))
        return FileNotFound(corpusPath);

    BigramTrainStep.Run(corpusPath, options.GetValueOrDefault("--vocab"), options.GetValueOrDefault("--model"), Console.Out);
    return 0;
}

static int BigramGenerate(string modelPath, string[] options)
{
    if (!File.Exists(modelPath))
        return FileNotFound(modelPath);

    BigramGenerateStep.Run(modelPath, GenerateOptions.Parse(options), Console.Out);
    return 0;
}

static int NgramTrain(string corpusPath, Dictionary<string, string> options)
{
    if (!File.Exists(corpusPath))
        return FileNotFound(corpusPath);

    NgramTrainStep.Run(
        corpusPath,
        NgramTrainOptions.Parse(options),
        options.GetValueOrDefault("--vocab"),
        options.GetValueOrDefault("--model"),
        Console.Out);
    return 0;
}

static int NgramGenerate(string modelPath, string[] options)
{
    if (!File.Exists(modelPath))
        return FileNotFound(modelPath);

    string? corpusPath = null;
    var corpusOption = Array.IndexOf(options, "--corpus");

    if (corpusOption >= 0)
    {
        if (corpusOption + 1 == options.Length)
            throw new FormatException("Option '--corpus' is missing its value.");

        corpusPath = options[corpusOption + 1];
        options = [.. options[..corpusOption], .. options[(corpusOption + 2)..]];

        if (!File.Exists(corpusPath))
            return FileNotFound(corpusPath);
    }

    NgramGenerateStep.Run(modelPath, GenerateOptions.Parse(options), corpusPath, Console.Out);
    return 0;
}

static int FitLine(Dictionary<string, string> options)
{
    FitLineStep.Run(FitLineOptions.Parse(options), Console.Out);
    return 0;
}

static int FitSine(Dictionary<string, string> options)
{
    FitSineStep.Run(FitSineOptions.Parse(options), Console.Out);
    return 0;
}

static Dictionary<string, string> ParseOptions(string[] args, params string[] known)
{
    var options = new Dictionary<string, string>();

    for (var i = 0; i < args.Length; i += 2)
    {
        if (!known.Contains(args[i]))
            throw new FormatException($"Unknown option '{args[i]}'.");

        if (i + 1 == args.Length)
            throw new FormatException($"Option '{args[i]}' is missing its value.");

        options[args[i]] = args[i + 1];
    }

    return options;
}

static int PrintUsage(int exitCode)
{
    Console.WriteLine(Usage);
    return exitCode;
}

static int FileNotFound(string path)
{
    Console.Error.WriteLine($"File not found: {Path.GetFullPath(path)}");
    return 1;
}
