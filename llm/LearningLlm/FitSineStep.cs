using System.Globalization;

namespace LearningLlm;

public sealed record FitSineOptions(int Segments, int Steps, int Seed, double Tolerance)
{
    public static FitSineOptions Default { get; } = new(Segments: 8, Steps: 200000, Seed: 42, Tolerance: 0.01);

    public static FitSineOptions Parse(IReadOnlyDictionary<string, string> options)
    {
        var parsed = Default;

        foreach (var (name, value) in options)
        {
            parsed = name switch
            {
                "--segments" => parsed with { Segments = int.Parse(value, CultureInfo.InvariantCulture) },
                "--steps" => parsed with { Steps = int.Parse(value, CultureInfo.InvariantCulture) },
                "--seed" => parsed with { Seed = int.Parse(value, CultureInfo.InvariantCulture) },
                "--tolerance" => parsed with { Tolerance = double.Parse(value, CultureInfo.InvariantCulture) },
                _ => throw new FormatException($"Unknown option '{name}'.")
            };
        }

        if (parsed.Segments < 1)
            throw new FormatException("Option '--segments' must be 1 or more.");

        if (parsed.Steps < 0)
            throw new FormatException("Option '--steps' must be 0 or more.");

        return parsed;
    }
}

public sealed record SineFit(ChainModel Chain, HillClimbingResult Result, double HandMadeLoss, double FlatLineLoss);

public static class FitSineStep
{
    public const int DegreesBetweenPoints = 5;

    private const double End = 2 * Math.PI;

    public static Point[] TrainingPoints() =>
        Enumerable.Range(0, 360 / DegreesBetweenPoints + 1)
            .Select(i => i * DegreesBetweenPoints * Math.PI / 180)
            .Select(x => new Point(x, Math.Sin(x)))
            .ToArray();

    public static SineFit Fit(FitSineOptions options)
    {
        var points = TrainingPoints();
        var chain = ChainModel.Even(0, End, options.Segments);

        double Loss(double[] parameters) => MeanSquaredError.Of(points, x => chain.Predict(parameters, x));

        var result = HillClimbing.Minimize(
            Loss,
            new double[chain.ParameterCount],
            new HillClimbingOptions(options.Steps, options.Tolerance, options.Seed)
            {
                HistoryEvery = FitReport.HistoryInterval(options.Steps)
            });

        return new SineFit(
            chain,
            result,
            HandMadeLoss: Loss(chain.ParametersThrough(End, Math.Sin)),
            FlatLineLoss: MeanSquaredError.Of(points, _ => 0));
    }

    public static void Run(FitSineOptions options, TextWriter output)
    {
        var fit = Fit(options);
        var (chain, result) = (fit.Chain, fit.Result);

        output.WriteLine($"Target:          y = sin(x), x from 0 to 360 degrees ({TrainingPoints().Length} training points, one every {DegreesBetweenPoints} degrees)");
        output.WriteLine($"Model:           chain of {chain.Segments} segments, y = b + c1*max(0, x - a1) + ..., x in radians");
        output.WriteLine($"Knots:           fixed, every {Fixed(360.0 / chain.Segments, 1)} degrees from 0");
        output.WriteLine($"Parameters:      {chain.ParameterCount} (b and {chain.Segments} multipliers c), all starting at 0");
        output.WriteLine("Loss:            mean squared error");
        output.WriteLine($"Method:          hill climbing; seed {options.Seed}, nudges up to {Fixed(new HillClimbingOptions(0, 0, 0).StepSize, 1)}");
        output.WriteLine($"Stop when:       loss <= {options.Tolerance.ToString(CultureInfo.InvariantCulture)}, or after {options.Steps} iterations");
        output.WriteLine();
        FitReport.WriteHistory(result, output);
        output.WriteLine();
        FitReport.WriteOutcome(result, options.Tolerance, output);
        output.WriteLine();
        output.WriteLine($"b = {Fixed(result.Parameters[0], 4)}");
        output.WriteLine("Knot, degrees  Multiplier c  Chain height    sin(x)");

        for (var i = 0; i < chain.Segments; i++)
        {
            var knot = chain.Knots[i];
            output.WriteLine(
                $"{Fixed(knot * 180 / Math.PI, 1),13}  {Fixed(result.Parameters[i + 1], 4),12}  {Fixed(chain.Predict(result.Parameters, knot), 4),12}  {Fixed(Math.Sin(knot), 4),8}");
        }

        output.WriteLine(
            $"{Fixed(360, 1),13}  {"(end)",12}  {Fixed(chain.Predict(result.Parameters, End), 4),12}  {Fixed(Math.Sin(End), 4),8}");
        output.WriteLine();
        output.WriteLine($"Final loss:      {FitReport.Loss(result.Loss)}  (fitted by the search)");
        output.WriteLine($"Hand-made chain: {FitReport.Loss(fit.HandMadeLoss)}  (same knots, heights taken from the curve)");
        output.WriteLine($"Flat line y = 0: {FitReport.Loss(fit.FlatLineLoss)}  (the starting point)");
    }

    private static string Fixed(double value, int digits) => value.ToString("F" + digits, CultureInfo.InvariantCulture);
}
