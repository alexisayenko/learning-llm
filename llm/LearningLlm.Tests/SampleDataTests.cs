using LearningLlm;

namespace LearningLlm.Tests;

public class SampleDataTests
{
    private static string PathTo(string name) => Path.Combine(AppContext.BaseDirectory, "data", name);

    private static string Read(string name) => Corpus.Load(PathTo(name)).Text;

    [Fact]
    public void Committed_normalized_sample_matches_the_normalized_raw_sample()
    {
        Assert.Equal(TextNormalizer.Normalize(Read("sample.txt")), Read("sample.normalized.txt"));
    }

    [Fact]
    public void Committed_bigram_model_matches_the_normalized_sample()
    {
        var text = Read("sample.normalized.txt");
        var vocabulary = new Vocabulary(text);
        var trained = BigramModel.Train(vocabulary, new CharTokenizer(vocabulary).Encode(text));

        var committed = BigramModelFile.Read(PathTo("sample.bigram.tsv"));

        Assert.Equal(trained.Vocabulary.Characters, committed.Vocabulary.Characters);

        for (var current = 0; current < vocabulary.Size; current++)
        for (var next = 0; next < vocabulary.Size; next++)
            Assert.Equal(trained.Count(current, next), committed.Count(current, next));
    }
}
