namespace LearningLlm;

public static class MeanSquaredError
{
    public static double Of(IReadOnlyList<Point> points, Func<double, double> model)
    {
        if (points.Count == 0)
            throw new ArgumentException("At least one point is needed to measure the error.", nameof(points));

        var total = 0.0;

        foreach (var point in points)
        {
            var difference = model(point.X) - point.Y;
            total += difference * difference;
        }

        return total / points.Count;
    }
}
