using System.Globalization;
using System.Text;

namespace LearningLlm;

public static class Escape
{
    public static string Visible(char character) => character switch
    {
        '\n' => "\\n",
        '\r' => "\\r",
        '\t' => "\\t",
        '\\' => "\\\\",
        _ when char.IsControl(character) => $"\\u{(int)character:x4}",
        _ => character.ToString()
    };

    public static string Visible(string text) => string.Concat(text.Select(Visible));

    public static string Parse(string visible)
    {
        var text = new StringBuilder(visible.Length);

        for (var i = 0; i < visible.Length; i++)
        {
            if (visible[i] != '\\')
            {
                text.Append(visible[i]);
                continue;
            }

            i++;

            if (i == visible.Length)
                throw new FormatException($"Escape sequence cut short at the end of '{visible}'.");

            switch (visible[i])
            {
                case 'n': text.Append('\n'); break;
                case 'r': text.Append('\r'); break;
                case 't': text.Append('\t'); break;
                case '\\': text.Append('\\'); break;
                case 'u' when i + 4 < visible.Length
                    && int.TryParse(visible.AsSpan(i + 1, 4), NumberStyles.HexNumber, CultureInfo.InvariantCulture, out var code):
                    text.Append((char)code);
                    i += 4;
                    break;
                default:
                    throw new FormatException($"Unknown escape sequence at position {i - 1} of '{visible}'.");
            }
        }

        return text.ToString();
    }
}
