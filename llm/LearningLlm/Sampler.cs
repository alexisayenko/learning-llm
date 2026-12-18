namespace LearningLlm;

public static class Sampler
{
    public static double[] ApplyTemperature(double[] probabilities, double temperature)
    {
        if (!(temperature > 0) || double.IsInfinity(temperature))
            throw new ArgumentOutOfRangeException(nameof(temperature), "Temperature must be a positive number.");

        // Dividing by the largest probability first changes nothing after
        // renormalizing, but keeps a tiny temperature from underflowing
        // every entry to zero.
        var largest = probabilities.Max();
        var reshaped = probabilities.Select(p => Math.Pow(p / largest, 1 / temperature)).ToArray();
        var total = reshaped.Sum();

        return reshaped.Select(p => p / total).ToArray();
    }

    public static int Greedy(double[] probabilities)
    {
        var best = 0;

        for (var id = 1; id < probabilities.Length; id++)
        {
            if (probabilities[id] > probabilities[best])
                best = id;
        }

        return best;
    }

    public static int Sample(double[] probabilities, Random random)
    {
        var target = random.NextDouble();
        var cumulative = 0.0;
        var lastPossible = 0;

        for (var id = 0; id < probabilities.Length; id++)
        {
            if (probabilities[id] <= 0)
                continue;

            cumulative += probabilities[id];
            lastPossible = id;

            if (target < cumulative)
                return id;
        }

        return lastPossible;
    }

    public static int Sample(double[] probabilities, double temperature, Random random) =>
        Sample(ApplyTemperature(probabilities, temperature), random);
}
