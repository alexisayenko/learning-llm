using LearningLlm;

namespace LearningLlm.Tests;

public class MeanSquaredErrorTests
{
    private static readonly Point[] Points = [new(0, 3), new(1, 5), new(2, 7)];

    [Theory]
    [InlineData(0, 0, 83.0 / 3)]
    [InlineData(2, 0, 27.0 / 3)]
    [InlineData(1, 3, 5.0 / 3)]
    [InlineData(2, 3, 0)]
    public void Averages_the_squared_differences(double k, double b, double expected)
    {
        Assert.Equal(expected, MeanSquaredError.Of(Points, x => LineModel.Predict(k, b, x)), precision: 12);
    }

    [Fact]
    public void Too_high_and_too_low_count_the_same()
    {
        Point[] point = [new(0, 1)];

        Assert.Equal(MeanSquaredError.Of(point, _ => 3), MeanSquaredError.Of(point, _ => -1), precision: 12);
    }

    [Fact]
    public void Needs_at_least_one_point()
    {
        Assert.Throws<ArgumentException>(() => MeanSquaredError.Of([], x => x));
    }
}
