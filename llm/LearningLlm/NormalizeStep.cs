using System.Text;

namespace LearningLlm;

public static class NormalizeStep
{
    public static string DefaultOutputPath(string inputPath) =>
        Path.ChangeExtension(inputPath, ".normalized" + Path.GetExtension(inputPath));

    public static string Run(string inputPath, string? outputPath, TextWriter output)
    {
        outputPath ??= DefaultOutputPath(inputPath);

        var raw = Corpus.Load(inputPath);
        var normalized = TextNormalizer.Normalize(raw.Text);

        File.WriteAllText(outputPath, normalized, new UTF8Encoding(encoderShouldEmitUTF8Identifier: false));

        output.WriteLine($"Raw source:      {Path.GetFullPath(inputPath)}");
        output.WriteLine($"Raw size:        {raw.Length} characters");
        output.WriteLine($"Normalized:      {Path.GetFullPath(outputPath)}");
        output.WriteLine($"Normalized size: {normalized.Length} characters");
        output.WriteLine($"Dropped:         {raw.Length - normalized.Length} characters");

        return outputPath;
    }
}
