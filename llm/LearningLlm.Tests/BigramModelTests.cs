using LearningLlm;

namespace LearningLlm.Tests;

public class BigramModelTests
{
    private static BigramModel Train(string text)
    {
        var vocabulary = new Vocabulary(text);
        return BigramModel.Train(vocabulary, new CharTokenizer(vocabulary).Encode(text));
    }

    [Fact]
    public void Counts_each_pair_of_neighbouring_tokens()
    {
        var model = Train("abab");

        Assert.Equal(2, model.Count(0, 1));
        Assert.Equal(1, model.Count(1, 0));
        Assert.Equal(0, model.Count(0, 0));
        Assert.Equal(0, model.Count(1, 1));
        Assert.Equal(2, model.DistinctBigrams);
    }

    [Fact]
    public void Probabilities_are_the_row_of_counts_divided_by_its_sum()
    {
        var model = Train("abacab");

        Assert.Equal(new[] { 0.0, 2.0 / 3, 1.0 / 3 }, model.NextTokenProbabilities(0));
    }

    [Fact]
    public void Probabilities_sum_to_one_for_every_token()
    {
        var model = Train("мама мыла раму, а папа мыл пол.");

        for (var token = 0; token < model.Vocabulary.Size; token++)
            Assert.Equal(1.0, model.NextTokenProbabilities(token).Sum(), precision: 12);
    }

    [Fact]
    public void Token_never_seen_with_a_successor_falls_back_to_uniform()
    {
        var model = Train("abc");

        Assert.Equal(new[] { 1.0 / 3, 1.0 / 3, 1.0 / 3 }, model.NextTokenProbabilities(2));
    }

    [Fact]
    public void Loss_is_the_average_negative_log_probability_of_each_next_token()
    {
        var model = Train("aab");
        var tokens = new[] { 0, 0, 1 };

        var expected = -(Math.Log(0.5) + Math.Log(0.5)) / 2;

        Assert.Equal(expected, model.AverageNegativeLogLikelihood(tokens), precision: 12);
        Assert.Equal(Math.Log(2), model.AverageNegativeLogLikelihood(tokens), precision: 12);
    }

    [Fact]
    public void Loss_is_zero_when_every_next_token_is_certain()
    {
        var model = Train("ababab");

        Assert.Equal(0.0, model.AverageNegativeLogLikelihood([0, 1, 0, 1]), precision: 12);
    }

    [Fact]
    public void Loss_is_infinite_for_a_bigram_the_model_never_saw()
    {
        var model = Train("abab");

        Assert.Equal(double.PositiveInfinity, model.AverageNegativeLogLikelihood([0, 0]));
    }

    [Fact]
    public void Loss_needs_at_least_one_bigram()
    {
        Assert.Throws<ArgumentException>(() => Train("ab").AverageNegativeLogLikelihood([0]));
    }

    [Fact]
    public void Generates_the_requested_number_of_tokens_from_the_start_token()
    {
        var model = Train("abcabc");

        Assert.Equal(new[] { 1, 2, 0, 1, 2 }, model.Generate(startToken: 1, length: 5, Sampler.Greedy));
    }

    [Fact]
    public void Greedy_generation_is_deterministic()
    {
        var model = Train("мама мыла раму, а папа мыл пол.");

        Assert.Equal(model.Generate(0, 40, Sampler.Greedy), model.Generate(0, 40, Sampler.Greedy));
    }
}
