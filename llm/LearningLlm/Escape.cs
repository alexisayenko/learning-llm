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
}
