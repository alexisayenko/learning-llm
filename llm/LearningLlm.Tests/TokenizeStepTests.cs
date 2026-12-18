using System.Text;
using LearningLlm;

namespace LearningLlm.Tests;

public class TokenizeStepTests
{
    [Fact]
    public void Tokenizes_the_file_as_is_without_normalizing_it()
    {
        var path = Path.Combine(Path.GetTempPath(), Path.GetRandomFileName());
        File.WriteAllText(path, "Ab1 ab", new UTF8Encoding(false));
        var report = new StringWriter();

        try
        {
            TokenizeStep.Run(path, report);
        }
        finally
        {
            File.Delete(path);
        }

        Assert.Contains("Corpus size:     6 characters", report.ToString());
        Assert.Contains("Vocabulary size: 5 tokens", report.ToString());
        Assert.Contains("Whole corpus round trip matches: True", report.ToString());
    }
}
