using System.Text;
using LearningLlm;

namespace LearningLlm.Tests;

public class CorpusTests
{
    [Fact]
    public void Load_reads_utf8_text_and_reports_its_length()
    {
        var path = Path.Combine(Path.GetTempPath(), Path.GetRandomFileName());
        File.WriteAllText(path, "Caf\u00e9, 2 cups.\n", new UTF8Encoding(false));

        try
        {
            var corpus = Corpus.Load(path);

            Assert.Equal("Caf\u00e9, 2 cups.\n", corpus.Text);
            Assert.Equal(14, corpus.Length);
        }
        finally
        {
            File.Delete(path);
        }
    }
}
