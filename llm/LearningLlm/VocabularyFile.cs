using System.Globalization;
using System.Text;

namespace LearningLlm;

public static class VocabularyFile
{
    private const string Header = "id\ttoken";

    public static void Save(Vocabulary vocabulary, string path)
    {
        var text = new StringBuilder();

        text.Append(Header).Append('\n');

        for (var id = 0; id < vocabulary.Size; id++)
        {
            text.Append(id.ToString(CultureInfo.InvariantCulture))
                .Append('\t')
                .Append(Escape.Visible(vocabulary.Characters[id]))
                .Append('\n');
        }

        File.WriteAllText(path, text.ToString(), new UTF8Encoding(encoderShouldEmitUTF8Identifier: false));
    }

    public static Vocabulary Load(string path)
    {
        if (!File.Exists(path))
            throw new FileNotFoundException(
                $"Vocabulary file not found: {Path.GetFullPath(path)}. Run tokenizer-train first.", path);

        var lines = File.ReadAllLines(path, Encoding.UTF8);

        if (lines.Length == 0 || lines[0] != Header)
            throw new FormatException("Vocabulary file must start with the header line 'id<TAB>token'.");

        var tokens = new char[lines.Length - 1];

        for (var id = 0; id < tokens.Length; id++)
        {
            var cells = lines[id + 1].Split('\t');

            if (cells.Length != 2 || cells[0] != id.ToString(CultureInfo.InvariantCulture))
                throw new FormatException($"Line {id + 2} must be '{id}<TAB>token', found '{lines[id + 1]}'.");

            var token = Escape.Parse(cells[1]);

            if (token.Length != 1)
                throw new FormatException($"Line {id + 2} must hold one character as its token, found '{cells[1]}'.");

            tokens[id] = token[0];
        }

        try
        {
            return Vocabulary.FromTokens(tokens);
        }
        catch (ArgumentException error)
        {
            throw new FormatException(error.Message, error);
        }
    }
}
