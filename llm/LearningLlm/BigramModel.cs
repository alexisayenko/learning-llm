namespace LearningLlm;

public sealed class BigramModel
{
    private readonly int[,] _counts;

    public BigramModel(Vocabulary vocabulary, int[,] counts)
    {
        if (counts.GetLength(0) != vocabulary.Size || counts.GetLength(1) != vocabulary.Size)
            throw new ArgumentException(
                $"Count table must be {vocabulary.Size} x {vocabulary.Size} to match the vocabulary.", nameof(counts));

        Vocabulary = vocabulary;
        _counts = counts;
    }

    public Vocabulary Vocabulary { get; }

    public static BigramModel Train(Vocabulary vocabulary, int[] tokens)
    {
        var counts = new int[vocabulary.Size, vocabulary.Size];

        for (var i = 0; i + 1 < tokens.Length; i++)
            counts[tokens[i], tokens[i + 1]]++;

        return new BigramModel(vocabulary, counts);
    }

    public int Count(int current, int next) => _counts[current, next];

    public int DistinctBigrams => _counts.Cast<int>().Count(count => count > 0);

    public double[] NextTokenProbabilities(int token)
    {
        var size = Vocabulary.Size;
        var probabilities = new double[size];
        var rowTotal = 0L;

        for (var next = 0; next < size; next++)
            rowTotal += _counts[token, next];

        for (var next = 0; next < size; next++)
            probabilities[next] = rowTotal == 0 ? 1.0 / size : (double)_counts[token, next] / rowTotal;

        return probabilities;
    }

    public double AverageNegativeLogLikelihood(int[] tokens)
    {
        if (tokens.Length < 2)
            throw new ArgumentException("At least two tokens are needed to have one bigram.", nameof(tokens));

        var total = 0.0;

        for (var i = 0; i + 1 < tokens.Length; i++)
            total -= Math.Log(NextTokenProbabilities(tokens[i])[tokens[i + 1]]);

        return total / (tokens.Length - 1);
    }

    public int[] Generate(int startToken, int length, Func<double[], int> pickNext)
    {
        if (length < 1)
            throw new ArgumentOutOfRangeException(nameof(length), "Length must be at least 1.");

        var tokens = new int[length];
        tokens[0] = startToken;

        for (var i = 1; i < length; i++)
            tokens[i] = pickNext(NextTokenProbabilities(tokens[i - 1]));

        return tokens;
    }
}
