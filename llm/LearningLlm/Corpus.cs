using System.Text;

namespace LearningLlm;

public sealed class Corpus
{
    public Corpus(string text) => Text = text;

    public string Text { get; }

    public int Length => Text.Length;

    public static Corpus Load(string path) => new(File.ReadAllText(path, Encoding.UTF8));
}
