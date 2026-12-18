using System.Text;
using System.Text.RegularExpressions;

namespace LearningLlm;

public static class TextNormalizer
{
    public const string Letters = "абвгдеёжзийклмнопрстуфхцчшщъыьэюя";
    public const string Whitespace = " \n";
    public const string Punctuation = ".,!?—-\"";
    public const string AllowedCharacters = Letters + Whitespace + Punctuation;

    private static readonly (string From, string To)[] Replacements =
    [
        ("\r\n", "\n"),
        ("\r", "\n"),
        ("\u00a0", " "),
        ("\t", " "),
        ("«", "\""),
        ("»", "\""),
        ("“", "\""),
        ("”", "\""),
        ("„", "\""),
        ("…", "..."),
        (";", ","),
        ("–", "—")
    ];

    public static string Normalize(string text)
    {
        text = text.ToLowerInvariant();

        foreach (var (from, to) in Replacements)
            text = text.Replace(from, to);

        text = KeepAllowedCharacters(text);
        text = Regex.Replace(text, " {2,}", " ");
        text = string.Join('\n', text.Split('\n').Select(line => line.Trim(' ')));
        text = Regex.Replace(text, "\n{3,}", "\n\n");

        return text.Trim();
    }

    private static string KeepAllowedCharacters(string text)
    {
        var kept = new StringBuilder(text.Length);

        foreach (var character in text)
        {
            if (AllowedCharacters.Contains(character))
                kept.Append(character);
        }

        return kept.ToString();
    }
}
