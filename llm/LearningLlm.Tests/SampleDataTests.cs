using LearningLlm;

namespace LearningLlm.Tests;

public class SampleDataTests
{
    private static string Read(string name) =>
        Corpus.Load(Path.Combine(AppContext.BaseDirectory, "data", name)).Text;

    [Fact]
    public void Committed_normalized_sample_matches_the_normalized_raw_sample()
    {
        Assert.Equal(TextNormalizer.Normalize(Read("sample.txt")), Read("sample.normalized.txt"));
    }
}
