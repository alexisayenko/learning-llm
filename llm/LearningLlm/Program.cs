using LearningLlm;

const string Usage = """
    Usage:
      normalize <input> [output]   raw source file -> normalized text corpus file
                                   (default output: <input name>.normalized<.ext>)
      tokenize [corpus]            normalized text corpus file -> vocabulary + token ids
                                   (default corpus: data/sample.normalized.txt)
      bigram-train <corpus> [model]
                                   normalized text corpus file -> bigram model file
                                   (default model: <corpus name>.bigram.tsv)
      bigram-generate <model> [--length N] [--temperature T] [--seed S] [--greedy] [--start TEXT]
                                   bigram model file -> generated text
                                   (defaults: length 300, temperature 1.0, seed 42,
                                   start = newline)
    """;

return args switch
{
    ["normalize", var input] => Normalize(input, null),
    ["normalize", var input, var output] => Normalize(input, output),
    ["tokenize"] => Tokenize(Path.Combine("data", "sample.normalized.txt")),
    ["tokenize", var corpus] => Tokenize(corpus),
    ["bigram-train", var corpus] => BigramTrain(corpus, null),
    ["bigram-train", var corpus, var model] => BigramTrain(corpus, model),
    ["bigram-generate", var model, .. var options] => BigramGenerate(model, options),
    [] or ["--help"] => PrintUsage(exitCode: 0),
    _ => PrintUsage(exitCode: 1)
};

static int Normalize(string inputPath, string? outputPath)
{
    if (!File.Exists(inputPath))
        return FileNotFound(inputPath);

    NormalizeStep.Run(inputPath, outputPath, Console.Out);
    return 0;
}

static int Tokenize(string corpusPath)
{
    corpusPath = ResolvePath(corpusPath);

    if (!File.Exists(corpusPath))
        return FileNotFound(corpusPath);

    TokenizeStep.Run(corpusPath, Console.Out);
    return 0;
}

static int BigramTrain(string corpusPath, string? modelPath)
{
    if (!File.Exists(corpusPath))
        return FileNotFound(corpusPath);

    BigramTrainStep.Run(corpusPath, modelPath, Console.Out);
    return 0;
}

static int BigramGenerate(string modelPath, string[] options)
{
    if (!File.Exists(modelPath))
        return FileNotFound(modelPath);

    try
    {
        BigramGenerateStep.Run(modelPath, GenerateOptions.Parse(options), Console.Out);
        return 0;
    }
    catch (Exception error) when (error is FormatException or ArgumentException or OverflowException)
    {
        Console.Error.WriteLine(error.Message);
        return 1;
    }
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

// `dotnet run --project` keeps the caller's working directory, so a relative
// path that is not found there falls back to the copy next to the binary.
static string ResolvePath(string path)
{
    if (File.Exists(path))
        return Path.GetFullPath(path);

    var besideBinary = Path.Combine(AppContext.BaseDirectory, path);
    return File.Exists(besideBinary) ? besideBinary : Path.GetFullPath(path);
}
