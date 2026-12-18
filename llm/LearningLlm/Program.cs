using LearningLlm;

const string Usage = """
    Usage:
      normalize <input> [output]   raw source file -> normalized text corpus file
                                   (default output: <input name>.normalized<.ext>)
      tokenize [corpus]            normalized text corpus file -> vocabulary + token ids
                                   (default corpus: data/sample.normalized.txt)
    """;

return args switch
{
    ["normalize", var input] => Normalize(input, null),
    ["normalize", var input, var output] => Normalize(input, output),
    ["tokenize"] => Tokenize(Path.Combine("data", "sample.normalized.txt")),
    ["tokenize", var corpus] => Tokenize(corpus),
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
