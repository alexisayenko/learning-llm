namespace LearningLlm;

public static class LineModel
{
    public const int ParameterCount = 2;

    public static double Predict(double k, double b, double x) => k * x + b;

    public static double Predict(double[] parameters, double x) => Predict(parameters[0], parameters[1], x);

    public static Point[] Sample(double k, double b, IEnumerable<double> xs) =>
        xs.Select(x => new Point(x, Predict(k, b, x))).ToArray();
}
