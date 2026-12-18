namespace LearningLlm;

public sealed record HillClimbingOptions(int MaxIterations, double Tolerance, int Seed)
{
    public double StepSize { get; init; } = 0.1;

    public int HistoryEvery { get; init; } = 1000;
}

public readonly record struct LossSample(int Iteration, double Loss);

public sealed record HillClimbingResult(
    double[] Parameters, double Loss, int Iterations, int Kept, bool Converged, IReadOnlyList<LossSample> History);

public static class HillClimbing
{
    public static HillClimbingResult Minimize(Func<double[], double> loss, double[] start, HillClimbingOptions options)
    {
        if (start.Length == 0)
            throw new ArgumentException("There must be at least one parameter to change.", nameof(start));

        if (options.MaxIterations < 0)
            throw new ArgumentOutOfRangeException(nameof(options), "The number of steps must be 0 or more.");

        if (!(options.StepSize > 0))
            throw new ArgumentOutOfRangeException(nameof(options), "The step size must be a positive number.");

        if (options.HistoryEvery < 1)
            throw new ArgumentOutOfRangeException(nameof(options), "The history interval must be 1 or more.");

        var random = new Random(options.Seed);
        var parameters = (double[])start.Clone();
        var best = loss(parameters);
        var history = new List<LossSample> { new(0, best) };
        var iteration = 0;
        var kept = 0;

        while (best > options.Tolerance && iteration < options.MaxIterations)
        {
            iteration++;

            var index = random.Next(parameters.Length);
            var before = parameters[index];

            parameters[index] += (random.NextDouble() * 2 - 1) * options.StepSize;

            var candidate = loss(parameters);

            if (candidate < best)
            {
                best = candidate;
                kept++;
            }
            else
            {
                parameters[index] = before;
            }

            if (iteration % options.HistoryEvery == 0)
                history.Add(new LossSample(iteration, best));
        }

        if (history[^1].Iteration != iteration)
            history.Add(new LossSample(iteration, best));

        return new HillClimbingResult(parameters, best, iteration, kept, best <= options.Tolerance, history);
    }
}
