using LearningLlm;

namespace LearningLlm.Tests;

public class GridSearchTests
{
    [Fact]
    public void Finds_the_line_behind_the_points_exactly()
    {
        var result = GridSearch.FitLine(FitLineStep.TrainingPoints(), -5, 5, 1);

        Assert.Equal(2, result.K);
        Assert.Equal(3, result.B);
        Assert.Equal(0, result.Loss);
    }

    [Fact]
    public void Tries_every_pair_of_the_grid()
    {
        Assert.Equal(121, GridSearch.FitLine(FitLineStep.TrainingPoints(), -5, 5, 1).Tries);
        Assert.Equal(441, GridSearch.FitLine(FitLineStep.TrainingPoints(), -5, 5, 0.5).Tries);
    }

    [Fact]
    public void A_grid_that_misses_the_answer_returns_the_closest_pair()
    {
        var points = LineModel.Sample(2.4, 2.9, [-2, -1, 0, 1, 2, 3]);
        var result = GridSearch.FitLine(points, -5, 5, 1);

        Assert.Equal(2, result.K);
        Assert.Equal(3, result.B);
        Assert.True(result.Loss > 0);
    }

    [Fact]
    public void Step_must_be_positive()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => GridSearch.FitLine(FitLineStep.TrainingPoints(), -5, 5, 0));
    }
}
