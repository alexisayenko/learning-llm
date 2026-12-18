using System.Text;

namespace LearningLlm;

public sealed class Corpus
{
    public Corpus(string text) => Text = text;

    public string Text { get; }

    public int Length => Text.Length;

    public static Corpus Load(string path) => new(File.ReadAllText(path, Encoding.UTF8));

    public static string ArtifactPath(string corpusPath, string suffix)
    {
        var withoutExtension = Path.ChangeExtension(corpusPath, null);

        if (withoutExtension.EndsWith(".normalized", StringComparison.Ordinal))
            withoutExtension = withoutExtension[..^".normalized".Length];

        return withoutExtension + suffix;
    }
}
