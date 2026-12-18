using System.Globalization;

namespace LearningLlm;

public sealed record FitLineOptions(string Method, int Steps, int Seed, double Tolerance)
{
    public const string Grid = "grid";
    public const string Climb = "climb";

    public static FitLineOptions Default { get; } = new(Climb, Steps: 10000, Seed: 42, Tolerance: 0.0001);

    public static FitLineOptions Parse(IReadOnlyDictionary<string, string> options)
    {
        var parsed = Default;

        foreach (var (name, value) in options)
        {
            parsed = name switch
            {
                "--method" when value is Grid or Climb => parsed with { Method = value },
                "--method" => throw new FormatException($"Unknown method '{value}': use '{Grid}' or '{Climb}'."),
                "--steps" => parsed with { Steps = int.Parse(value, CultureInfo.InvariantCulture) },
                "--seed" => parsed with { Seed = int.Parse(value, CultureInfo.InvariantCulture) },
                "--tolerance" => parsed with { Tolerance = double.Parse(value, CultureInfo.InvariantCulture) },
                _ => throw new FormatException($"Unknown option '{name}'.")
            };
        }

        if (parsed.Steps < 0)
            throw new FormatException("Option '--steps' must be 0 or more.");

        return parsed;
    }
}

public static class FitLineStep
{
    public const double TrueK = 2;
    public const double TrueB = 3;
    public const double GridFrom = -5;
    public const double GridTo = 5;
    public const double GridStep = 1;

    private const int HistoryEvery = 25;

    public static Point[] TrainingPoints() =>
        LineModel.Sample(TrueK, TrueB, Enumerable.Range(-2, 6).Select(x => (double)x));

    public static void Run(FitLineOptions options, TextWriter output)
    {
        var points = TrainingPoints();

        output.WriteLine($"Target:          y = {Number(TrueK)}x + {Number(TrueB)} (hidden from the search; it sees only the points)");
        output.WriteLine($"Training points: {string.Join("  ", points.Select(p => $"({Number(p.X)}, {Number(p.Y)})"))}");
        output.WriteLine("Loss:            mean squared error");

        if (options.Method == FitLineOptions.Grid)
            RunGrid(points, output);
        else
            RunClimb(points, options, output);
    }

    private static void RunGrid(Point[] points, TextWriter output)
    {
        var result = GridSearch.FitLine(points, GridFrom, GridTo, GridStep);

        output.WriteLine($"Method:          grid search, k and b from {Number(GridFrom)} to {Number(GridTo)} in steps of {Number(GridStep)}");
        output.WriteLine($"Tries:           {result.Tries}");
        output.WriteLine($"Best:            k = {Number(result.K)}, b = {Number(result.B)}");
        output.WriteLine($"Loss:            {FitReport.Loss(result.Loss)}");
    }

    private static void RunClimb(Point[] points, FitLineOptions options, TextWriter output)
    {
        var climbing = new HillClimbingOptions(options.Steps, options.Tolerance, options.Seed)
        {
            HistoryEvery = HistoryEvery
        };

        var result = HillClimbing.Minimize(
            parameters => MeanSquaredError.Of(points, x => LineModel.Predict(parameters, x)),
            new double[LineModel.ParameterCount],
            climbing);

        output.WriteLine($"Method:          hill climbing from k = 0, b = 0; seed {options.Seed}, nudges up to {Number(climbing.StepSize)}");
        output.WriteLine($"Stop when:       loss <= {Number(options.Tolerance)}, or after {options.Steps} iterations");
        output.WriteLine();
        FitReport.WriteHistory(result, output);
        output.WriteLine();
        FitReport.WriteOutcome(result, options.Tolerance, output);
        output.WriteLine($"Found:           k = {result.Parameters[0].ToString("F4", CultureInfo.InvariantCulture)}, b = {result.Parameters[1].ToString("F4", CultureInfo.InvariantCulture)}");
        output.WriteLine($"Final loss:      {FitReport.Loss(result.Loss)}");
    }

    private static string Number(double value) => value.ToString(CultureInfo.InvariantCulture);
}
