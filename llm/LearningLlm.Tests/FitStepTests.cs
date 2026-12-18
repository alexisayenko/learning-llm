using LearningLlm;

namespace LearningLlm.Tests;

public class FitStepTests
{
    private static SineFit FitSine(int segments) =>
        FitSineStep.Fit(new FitSineOptions(segments, Steps: 20000, Seed: 42, Tolerance: 0));

    private static string Run(Action<TextWriter> step)
    {
        var output = new StringWriter();
        step(output);
        return output.ToString();
    }

    [Fact]
    public void Line_points_come_from_the_chart_of_the_journal()
    {
        Assert.Equal(
            [new Point(-2, -1), new Point(-1, 1), new Point(0, 3), new Point(1, 5), new Point(2, 7), new Point(3, 9)],
            FitLineStep.TrainingPoints());
    }

    [Fact]
    public void Sine_points_cover_one_full_wave()
    {
        var points = FitSineStep.TrainingPoints();

        Assert.Equal(73, points.Length);
        Assert.Equal(0, points[0].X);
        Assert.Equal(2 * Math.PI, points[^1].X, precision: 12);
        Assert.Equal(1, points[18].Y, precision: 12);
    }

    [Fact]
    public void Sine_fit_beats_a_flat_line()
    {
        var fit = FitSine(segments: 8);

        Assert.Equal(0.5, fit.FlatLineLoss, precision: 1);
        Assert.True(fit.Result.Loss < fit.FlatLineLoss / 10);
    }

    [Fact]
    public void Sine_fit_gets_better_with_more_segments()
    {
        var two = FitSine(segments: 2).Result.Loss;
        var four = FitSine(segments: 4).Result.Loss;
        var eight = FitSine(segments: 8).Result.Loss;

        Assert.True(four < two);
        Assert.True(eight < four);
    }

    [Fact]
    public void Hand_made_chain_gets_better_with_more_segments()
    {
        Assert.True(FitSine(segments: 8).HandMadeLoss < FitSine(segments: 4).HandMadeLoss);
    }

    [Fact]
    public void Fit_line_reports_the_grid_search()
    {
        var report = Run(output => FitLineStep.Run(FitLineOptions.Default with { Method = FitLineOptions.Grid }, output));

        Assert.Contains("Tries:           121", report);
        Assert.Contains("k = 2, b = 3", report);
    }

    [Fact]
    public void Fit_line_reports_the_hill_climbing_run()
    {
        var report = Run(output => FitLineStep.Run(FitLineOptions.Default, output));

        Assert.Contains("converged", report);
        Assert.Contains("Final loss:", report);
    }

    [Fact]
    public void Fit_sine_reports_the_fitted_and_the_hand_made_loss()
    {
        var report = Run(output => FitSineStep.Run(new FitSineOptions(Segments: 4, Steps: 500, Seed: 42, Tolerance: 0), output));

        Assert.Contains("chain of 4 segments", report);
        Assert.Contains("Final loss:", report);
        Assert.Contains("Hand-made chain:", report);
    }

    [Fact]
    public void Options_are_parsed_and_checked()
    {
        var line = FitLineOptions.Parse(new Dictionary<string, string> { ["--method"] = "grid", ["--steps"] = "5" });
        var sine = FitSineOptions.Parse(new Dictionary<string, string> { ["--segments"] = "16", ["--tolerance"] = "0.5" });

        Assert.Equal(FitLineOptions.Default with { Method = "grid", Steps = 5 }, line);
        Assert.Equal(FitSineOptions.Default with { Segments = 16, Tolerance = 0.5 }, sine);
        Assert.Throws<FormatException>(() => FitLineOptions.Parse(new Dictionary<string, string> { ["--method"] = "magic" }));
        Assert.Throws<FormatException>(() => FitSineOptions.Parse(new Dictionary<string, string> { ["--segments"] = "0" }));
    }
}
