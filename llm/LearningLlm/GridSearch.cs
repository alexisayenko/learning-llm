namespace LearningLlm;

public sealed record GridSearchResult(double K, double B, double Loss, int Tries);

public static class GridSearch
{
    public static GridSearchResult FitLine(IReadOnlyList<Point> points, double from, double to, double step)
    {
        if (!(step > 0))
            throw new ArgumentOutOfRangeException(nameof(step), "The grid step must be a positive number.");

        if (to < from)
            throw new ArgumentException("The grid must end at or after its start.", nameof(to));

        var valuesPerParameter = (int)Math.Round((to - from) / step) + 1;
        var best = new GridSearchResult(from, from, double.PositiveInfinity, 0);
        var tries = 0;

        for (var kIndex = 0; kIndex < valuesPerParameter; kIndex++)
        for (var bIndex = 0; bIndex < valuesPerParameter; bIndex++)
        {
            var k = from + kIndex * step;
            var b = from + bIndex * step;
            var loss = MeanSquaredError.Of(points, x => LineModel.Predict(k, b, x));

            tries++;

            if (loss < best.Loss)
                best = new GridSearchResult(k, b, loss, tries);
        }

        return best with { Tries = tries };
    }
}
