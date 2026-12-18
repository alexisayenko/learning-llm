using System.Globalization;

namespace LearningLlm;

public static class FitReport
{
    private const int HistoryLines = 10;

    public static int HistoryInterval(int steps) => Math.Max(1, steps / HistoryLines);

    public static string Loss(double loss) => loss.ToString("F6", CultureInfo.InvariantCulture);

    public static void WriteHistory(HillClimbingResult result, TextWriter output)
    {
        output.WriteLine("Iteration        Loss");

        foreach (var sample in result.History)
            output.WriteLine($"{sample.Iteration,9}  {Loss(sample.Loss),10}");
    }

    public static void WriteOutcome(HillClimbingResult result, double tolerance, TextWriter output)
    {
        var reason = result.Converged
            ? $"converged: the loss reached the tolerance {tolerance.ToString(CultureInfo.InvariantCulture)}"
            : "out of iterations: the loss is still above the tolerance";
        var keptShare = result.Iterations == 0 ? 0 : 100.0 * result.Kept / result.Iterations;

        output.WriteLine($"Stopped:         {reason}");
        output.WriteLine($"Iterations:      {result.Iterations}");
        output.WriteLine($"Nudges kept:     {result.Kept} ({keptShare.ToString("F1", CultureInfo.InvariantCulture)}%); the rest were undone");
    }
}
