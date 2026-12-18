using System.Text;
using LearningLlm;

namespace LearningLlm.Tests;

public sealed class NormalizeStepTests : IDisposable
{
    private readonly string _directory = Directory.CreateTempSubdirectory("learning-llm-").FullName;

    public void Dispose() => Directory.Delete(_directory, recursive: true);

    [Theory]
    [InlineData("book.txt", "book.normalized.txt")]
    [InlineData("old-man.ru.txt", "old-man.ru.normalized.txt")]
    [InlineData("book", "book.normalized")]
    public void Default_output_name_inserts_normalized_before_the_extension(string input, string expected)
    {
        Assert.Equal(expected, NormalizeStep.DefaultOutputPath(input));
    }

    [Fact]
    public void Default_output_stays_in_the_input_directory()
    {
        var input = Path.Combine(_directory, "book.txt");

        Assert.Equal(Path.Combine(_directory, "book.normalized.txt"), NormalizeStep.DefaultOutputPath(input));
    }

    [Fact]
    public void Writes_the_normalized_text_next_to_the_input_by_default()
    {
        var input = WriteRaw("book.txt", "  Привет,\r\nМИР; 2024…  ");

        var output = NormalizeStep.Run(input, null, TextWriter.Null);

        Assert.Equal(Path.Combine(_directory, "book.normalized.txt"), output);
        Assert.Equal("привет,\nмир, ...", File.ReadAllText(output, Encoding.UTF8));
    }

    [Fact]
    public void Writes_to_the_given_output_path()
    {
        var input = WriteRaw("book.txt", "Привет");
        var output = Path.Combine(_directory, "corpus.txt");

        Assert.Equal(output, NormalizeStep.Run(input, output, TextWriter.Null));
        Assert.Equal("привет", File.ReadAllText(output, Encoding.UTF8));
    }

    [Fact]
    public void Output_is_utf8_without_bom_and_with_newline_line_endings()
    {
        var input = WriteRaw("book.txt", "а\r\nб");

        var bytes = File.ReadAllBytes(NormalizeStep.Run(input, null, TextWriter.Null));

        Assert.Equal(Encoding.UTF8.GetBytes("а\nб"), bytes);
    }

    [Fact]
    public void Leaves_the_raw_file_unchanged()
    {
        var input = WriteRaw("book.txt", "Привет, МИР");

        NormalizeStep.Run(input, null, TextWriter.Null);

        Assert.Equal("Привет, МИР", File.ReadAllText(input, Encoding.UTF8));
    }

    [Fact]
    public void Reports_sizes_and_dropped_characters()
    {
        var input = WriteRaw("book.txt", "Привет 42");
        var report = new StringWriter();

        NormalizeStep.Run(input, null, report);

        Assert.Contains("Raw size:        9 characters", report.ToString());
        Assert.Contains("Normalized size: 6 characters", report.ToString());
        Assert.Contains("Dropped:         3 characters", report.ToString());
    }

    private string WriteRaw(string name, string text)
    {
        var path = Path.Combine(_directory, name);
        File.WriteAllText(path, text, new UTF8Encoding(false));
        return path;
    }
}
