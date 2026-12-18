using System.Globalization;
using System.Text;

namespace LearningLlm;

public static class NgramModelFile
{
    private const string OrderLabel = "n";
    private const string SmoothingLabel = "smoothing";
    private const string VocabularyLabel = "vocabulary";
    private const string Columns = "context\tnext\tcount";

    public static void Write(NgramModel model, string path)
    {
        var characters = model.Vocabulary.Characters;

        using var file = new StreamWriter(path, append: false, new UTF8Encoding(encoderShouldEmitUTF8Identifier: false));
        file.NewLine = "\n";

        file.WriteLine($"{OrderLabel}\t{model.Order.ToString(CultureInfo.InvariantCulture)}");
        file.WriteLine($"{SmoothingLabel}\t{model.Smoothing.ToString("R", CultureInfo.InvariantCulture)}");
        file.WriteLine($"{VocabularyLabel}\t{string.Join('\t', characters.Select(Escape.Visible))}");
        file.WriteLine(Columns);

        foreach (var ngram in model.Counts)
        {
            foreach (var token in ngram.Context)
                file.Write(Escape.Visible(characters[token]));

            file.Write('\t');
            file.Write(Escape.Visible(characters[ngram.Next]));
            file.Write('\t');
            file.WriteLine(ngram.Count.ToString(CultureInfo.InvariantCulture));
        }
    }

    public static NgramModel Read(string path)
    {
        var lines = File.ReadAllLines(path, Encoding.UTF8);

        if (lines.Length < 5 || lines[3] != Columns)
            throw new FormatException(
                "N-gram model file must hold the lines 'n', 'smoothing', 'vocabulary', the column names and at least one n-gram.");

        var order = int.Parse(HeaderValues(lines[0], OrderLabel).Single(), NumberStyles.None, CultureInfo.InvariantCulture);
        var smoothing = double.Parse(HeaderValues(lines[1], SmoothingLabel).Single(), NumberStyles.Float, CultureInfo.InvariantCulture);
        var vocabulary = ReadVocabulary(HeaderValues(lines[2], VocabularyLabel));

        var ngramCount = lines.Length - 4;
        var tokens = new int[(long)ngramCount * order];
        var starts = new int[ngramCount];
        var counts = new int[ngramCount];

        for (var i = 0; i < ngramCount; i++)
        {
            var cells = lines[i + 4].Split('\t');

            if (cells.Length != 3)
                throw new FormatException($"Line {i + 5} must be 'context<TAB>next<TAB>count'.");

            var ngram = Escape.Parse(cells[0]) + Escape.Parse(cells[1]);

            if (ngram.Length != order || Escape.Parse(cells[1]).Length != 1)
                throw new FormatException($"Line {i + 5} must hold a context of {order - 1} tokens and one next token.");

            starts[i] = i * order;
            counts[i] = int.Parse(cells[2], NumberStyles.None, CultureInfo.InvariantCulture);

            for (var position = 0; position < order; position++)
            {
                if (!vocabulary.TryGetId(ngram[position], out tokens[starts[i] + position]))
                    throw new FormatException(
                        $"Line {i + 5} uses the token '{Escape.Visible(ngram[position])}', which is not in the vocabulary line.");
            }
        }

        try
        {
            return new NgramModel(vocabulary, order, smoothing, tokens, starts, counts);
        }
        catch (ArgumentException error)
        {
            throw new FormatException(error.Message, error);
        }
    }

    private static string[] HeaderValues(string line, string label)
    {
        var cells = line.Split('\t');

        if (cells.Length < 2 || cells[0] != label)
            throw new FormatException($"Expected a line starting with '{label}<TAB>', found '{line}'.");

        return cells[1..];
    }

    private static Vocabulary ReadVocabulary(string[] cells)
    {
        var characters = cells.Select(Escape.Parse).ToArray();

        if (characters.Any(character => character.Length != 1))
            throw new FormatException("Every cell of the vocabulary line must hold one character.");

        try
        {
            return Vocabulary.FromTokens(characters.Select(character => character[0]));
        }
        catch (ArgumentException error)
        {
            throw new FormatException(error.Message, error);
        }
    }
}
