using LearningLlm;

namespace LearningLlm.Tests;

public class HillClimbingTests
{
    private static readonly Point[] Points = FitLineStep.TrainingPoints();

    private static double LineLoss(double[] parameters) =>
        MeanSquaredError.Of(Points, x => LineModel.Predict(parameters, x));

    private static HillClimbingResult FitLine(int seed, double tolerance = 0.0001, int steps = 10000) =>
        HillClimbing.Minimize(LineLoss, new double[2], new HillClimbingOptions(steps, tolerance, seed) { HistoryEvery = 10 });

    [Theory]
    [InlineData(1)]
    [InlineData(7)]
    [InlineData(42)]
    public void Fits_the_line_within_the_tolerance(int seed)
    {
        var result = FitLine(seed);

        Assert.True(result.Converged);
        Assert.True(result.Loss <= 0.0001);
        Assert.True(result.Iterations < 10000);
        Assert.Equal(2, result.Parameters[0], precision: 1);
        Assert.Equal(3, result.Parameters[1], precision: 1);
    }

    [Fact]
    public void Reported_loss_is_the_loss_of_the_returned_parameters()
    {
        var result = FitLine(seed: 42);

        Assert.Equal(LineLoss(result.Parameters), result.Loss, precision: 12);
    }

    [Fact]
    public void Loss_history_never_increases()
    {
        var history = FitLine(seed: 42, tolerance: 0, steps: 2000).History;

        Assert.Equal(0, history[0].Iteration);
        Assert.Equal(2000, history[^1].Iteration);
        Assert.Equal(201, history.Count);

        for (var i = 1; i < history.Count; i++)
            Assert.True(history[i].Loss <= history[i - 1].Loss);
    }

    [Fact]
    public void Stops_at_the_iteration_limit_when_the_tolerance_is_out_of_reach()
    {
        var result = FitLine(seed: 42, tolerance: 0, steps: 50);

        Assert.False(result.Converged);
        Assert.Equal(50, result.Iterations);
        Assert.True(result.Kept <= 50);
    }

    [Fact]
    public void Does_nothing_when_the_start_is_already_good_enough()
    {
        var result = HillClimbing.Minimize(LineLoss, [2, 3], new HillClimbingOptions(1000, 0.0001, Seed: 42));

        Assert.True(result.Converged);
        Assert.Equal(0, result.Iterations);
        Assert.Equal([2.0, 3.0], result.Parameters);
    }

    [Fact]
    public void Leaves_the_start_array_untouched()
    {
        var start = new double[2];

        FitLine(seed: 42);
        HillClimbing.Minimize(LineLoss, start, new HillClimbingOptions(100, 0, Seed: 42));

        Assert.Equal([0.0, 0.0], start);
    }

    [Fact]
    public void Same_seed_gives_the_same_run()
    {
        Assert.Equal(FitLine(seed: 42).Parameters, FitLine(seed: 42).Parameters);
        Assert.NotEqual(FitLine(seed: 42).Parameters, FitLine(seed: 43).Parameters);
    }
}
