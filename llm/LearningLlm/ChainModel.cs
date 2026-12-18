namespace LearningLlm;

public sealed class ChainModel
{
    private readonly double[] _knots;

    public ChainModel(IEnumerable<double> knots)
    {
        _knots = knots.ToArray();

        if (_knots.Length == 0)
            throw new ArgumentException("A chain needs at least one knot.", nameof(knots));

        for (var i = 1; i < _knots.Length; i++)
        {
            if (!(_knots[i] > _knots[i - 1]))
                throw new ArgumentException("Knots must go from left to right.", nameof(knots));
        }
    }

    public IReadOnlyList<double> Knots => _knots;

    public int Segments => _knots.Length;

    public int ParameterCount => _knots.Length + 1;

    public static ChainModel Even(double from, double to, int segments)
    {
        if (segments < 1)
            throw new ArgumentOutOfRangeException(nameof(segments), "A chain needs at least one segment.");

        if (!(to > from))
            throw new ArgumentException("The chain must end to the right of where it starts.", nameof(to));

        var width = (to - from) / segments;
        return new ChainModel(Enumerable.Range(0, segments).Select(i => from + i * width));
    }

    public double Predict(double[] parameters, double x)
    {
        if (parameters.Length != ParameterCount)
            throw new ArgumentException(
                $"A chain of {Segments} segments has {ParameterCount} parameters, got {parameters.Length}.",
                nameof(parameters));

        var y = parameters[0];

        for (var i = 0; i < _knots.Length; i++)
            y += parameters[i + 1] * Math.Max(0, x - _knots[i]);

        return y;
    }

    public double[] ParametersThrough(double end, Func<double, double> curve)
    {
        if (!(end > _knots[^1]))
            throw new ArgumentException("The chain must end to the right of its last knot.", nameof(end));

        var parameters = new double[ParameterCount];
        parameters[0] = curve(_knots[0]);
        var previousSlope = 0.0;

        for (var i = 0; i < _knots.Length; i++)
        {
            var next = i + 1 < _knots.Length ? _knots[i + 1] : end;
            var slope = (curve(next) - curve(_knots[i])) / (next - _knots[i]);

            parameters[i + 1] = slope - previousSlope;
            previousSlope = slope;
        }

        return parameters;
    }
}
