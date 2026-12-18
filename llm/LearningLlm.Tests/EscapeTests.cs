using LearningLlm;

namespace LearningLlm.Tests;

public class EscapeTests
{
    [Theory]
    [InlineData("plain текст — \"x\"")]
    [InlineData("line\nbreak\r\tand \\ slash")]
    [InlineData("\u0001\u001f")]
    [InlineData("\\n is not a newline")]
    public void Parse_reverses_visible(string text)
    {
        Assert.Equal(text, Escape.Parse(Escape.Visible(text)));
    }

    [Theory]
    [InlineData("\\")]
    [InlineData("\\q")]
    [InlineData("\\u12")]
    public void Parse_rejects_a_broken_escape_sequence(string visible)
    {
        Assert.Throws<FormatException>(() => Escape.Parse(visible));
    }
}
