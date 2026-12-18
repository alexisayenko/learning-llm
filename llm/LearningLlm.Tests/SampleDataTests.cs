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
    public void Committed_vocabulary_matches_the_normalized_sample()
    {
        var built = new Vocabulary(Read("sample.normalized.txt"));

        var committed = VocabularyFile.Load(PathTo("sample.vocab.tsv"));

        Assert.Equal(built.Characters, committed.Characters);
    }

    [Fact]
    public void Committed_bigram_model_uses_the_ids_of_the_committed_vocabulary()
    {
        var vocabulary = VocabularyFile.Load(PathTo("sample.vocab.tsv"));
        var model = BigramModelFile.Read(PathTo("sample.bigram.tsv"));

        Assert.Equal(vocabulary.Characters, model.Vocabulary.Characters);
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

    [Theory]
    [InlineData(2)]
    [InlineData(3)]
    [InlineData(5)]
    public void Committed_ngram_model_matches_the_training_part_of_the_normalized_sample(int order)
    {
        var vocabulary = VocabularyFile.Load(PathTo("sample.vocab.tsv"));
        var tokens = new CharTokenizer(vocabulary).Encode(Read("sample.normalized.txt"));
        var (training, _) = TrainValidationSplit.Split(tokens, NgramTrainOptions.DefaultValidationShare);
        var trained = NgramModel.Train(vocabulary, training, order, NgramTrainOptions.DefaultSmoothing);

        var committed = NgramModelFile.Read(PathTo($"sample.{order}gram.tsv"));

        Assert.Equal(order, committed.Order);
        Assert.Equal(trained.Smoothing, committed.Smoothing);
        Assert.Equal(vocabulary.Characters, committed.Vocabulary.Characters);
        Assert.Equal(
            trained.Counts.Select(ngram => (string.Join(' ', ngram.Context), ngram.Next, ngram.Count)),
            committed.Counts.Select(ngram => (string.Join(' ', ngram.Context), ngram.Next, ngram.Count)));
    }
}
