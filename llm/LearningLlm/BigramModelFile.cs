using System.Globalization;
using System.Text;

namespace LearningLlm;

public static class BigramModelFile
{
    private const string Corner = "current -> next";

    public static void Write(BigramModel model, string path)
    {
        var characters = model.Vocabulary.Characters;
        var text = new StringBuilder();

        text.Append(Corner);
        foreach (var character in characters)
            text.Append('\t').Append(Escape.Visible(character));
        text.Append('\n');

        for (var current = 0; current < characters.Count; current++)
        {
            text.Append(Escape.Visible(characters[current]));
            for (var next = 0; next < characters.Count; next++)
                text.Append('\t').Append(model.Count(current, next).ToString(CultureInfo.InvariantCulture));
            text.Append('\n');
        }

        File.WriteAllText(path, text.ToString(), new UTF8Encoding(encoderShouldEmitUTF8Identifier: false));
    }

    public static BigramModel Read(string path)
    {
        var lines = File.ReadAllLines(path, Encoding.UTF8);

        if (lines.Length == 0)
            throw new FormatException("Model file is empty.");

        var characters = lines[0].Split('\t').Skip(1).Select(ParseCharacter).ToArray();
        var vocabulary = new Vocabulary(new string(characters));

        if (!vocabulary.Characters.SequenceEqual(characters))
            throw new FormatException("Header characters must be distinct and in ordinal order.");

        if (lines.Length != characters.Length + 1)
            throw new FormatException($"Expected {characters.Length} count rows, found {lines.Length - 1}.");

        var counts = new int[characters.Length, characters.Length];

        for (var current = 0; current < characters.Length; current++)
        {
            var cells = lines[current + 1].Split('\t');

            if (cells.Length != characters.Length + 1 || ParseCharacter(cells[0]) != characters[current])
                throw new FormatException(
                    $"Row {current + 1} must start with '{Escape.Visible(characters[current])}' and hold {characters.Length} counts.");

            for (var next = 0; next < characters.Length; next++)
                counts[current, next] = int.Parse(cells[next + 1], NumberStyles.None, CultureInfo.InvariantCulture);
        }

        return new BigramModel(vocabulary, counts);
    }

    private static char ParseCharacter(string cell)
    {
        var text = Escape.Parse(cell);

        if (text.Length != 1)
            throw new FormatException($"Expected one character, found '{cell}'.");

        return text[0];
    }
}
