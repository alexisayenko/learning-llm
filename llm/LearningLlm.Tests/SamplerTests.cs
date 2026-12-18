using LearningLlm;

namespace LearningLlm.Tests;

public class SamplerTests
{
    private static readonly double[] Distribution = [0.1, 0.6, 0.3];

    [Fact]
    public void Temperature_one_leaves_the_distribution_unchanged()
    {
        var reshaped = Sampler.ApplyTemperature(Distribution, 1.0);

        for (var id = 0; id < Distribution.Length; id++)
            Assert.Equal(Distribution[id], reshaped[id], precision: 12);
    }

    [Fact]
    public void Temperature_raises_each_probability_to_one_over_t_and_renormalizes()
    {
        var reshaped = Sampler.ApplyTemperature([0.2, 0.8], 0.5);

        Assert.Equal(0.04 / 0.68, reshaped[0], precision: 12);
        Assert.Equal(0.64 / 0.68, reshaped[1], precision: 12);
    }

    [Theory]
    [InlineData(0.01)]
    [InlineData(0.5)]
    [InlineData(1.5)]
    [InlineData(100)]
    public void Reshaped_distribution_still_sums_to_one(double temperature)
    {
        Assert.Equal(1.0, Sampler.ApplyTemperature(Distribution, temperature).Sum(), precision: 12);
    }

    [Fact]
    public void Low_temperature_concentrates_on_the_most_likely_token()
    {
        var sharper = Sampler.ApplyTemperature(Distribution, 0.5);
        var sharpest = Sampler.ApplyTemperature(Distribution, 0.01);

        Assert.True(sharper[1] > Distribution[1]);
        Assert.True(sharpest[1] > 0.999999);
    }

    [Fact]
    public void High_temperature_approaches_uniform()
    {
        var flatter = Sampler.ApplyTemperature(Distribution, 2.0);
        var flattest = Sampler.ApplyTemperature(Distribution, 1000);

        Assert.True(flatter[1] < Distribution[1]);
        Assert.All(flattest, probability => Assert.Equal(1.0 / 3, probability, precision: 2));
    }

    [Fact]
    public void Impossible_tokens_stay_impossible_at_any_temperature()
    {
        Assert.Equal(0.0, Sampler.ApplyTemperature([0.0, 0.5, 0.5], 100)[0]);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(double.NaN)]
    public void Temperature_must_be_positive(double temperature)
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => Sampler.ApplyTemperature(Distribution, temperature));
    }

    [Fact]
    public void Greedy_picks_the_most_likely_token()
    {
        Assert.Equal(1, Sampler.Greedy(Distribution));
    }

    [Fact]
    public void Greedy_breaks_ties_by_the_lowest_id()
    {
        Assert.Equal(1, Sampler.Greedy([0.2, 0.4, 0.4]));
    }

    [Fact]
    public void Sampling_never_picks_an_impossible_token()
    {
        var random = new Random(1);

        for (var i = 0; i < 1000; i++)
            Assert.Equal(1, Sampler.Sample([0.0, 1.0, 0.0], random));
    }

    [Fact]
    public void Sampling_follows_the_distribution()
    {
        var random = new Random(7);
        var hits = new int[Distribution.Length];

        for (var i = 0; i < 20000; i++)
            hits[Sampler.Sample(Distribution, random)]++;

        for (var id = 0; id < Distribution.Length; id++)
            Assert.Equal(Distribution[id], hits[id] / 20000.0, precision: 1);
    }

    [Fact]
    public void Same_seed_gives_the_same_samples()
    {
        Assert.Equal(Draw(seed: 42), Draw(seed: 42));
    }

    [Fact]
    public void Different_seeds_give_different_samples()
    {
        Assert.NotEqual(Draw(seed: 42), Draw(seed: 43));
    }

    private static int[] Draw(int seed)
    {
        var random = new Random(seed);
        return Enumerable.Range(0, 200).Select(_ => Sampler.Sample(Distribution, 1.0, random)).ToArray();
    }
}
