namespace LearningLlm;

public sealed record NgramCount(int[] Context, int Next, int Count);

public sealed class NgramModel
{
    // Every distinct n-gram that occurs is n neighbouring tokens of _tokens,
    // starting at _starts[i]: the first n - 1 are the context, the last one
    // is the next token. Nothing is stored for n-grams that never occur.
    //
    // The n-grams are kept sorted by their context read backwards, newest
    // token first. All contexts that end with the same tokens are then
    // neighbours, so "every n-gram whose context ends with ..." is one
    // unbroken range - which is exactly what backing off to a shorter
    // context has to add up.
    private readonly int[] _tokens;
    private readonly int[] _starts;
    private readonly int[] _counts;

    public NgramModel(Vocabulary vocabulary, int order, double smoothing, int[] tokens, int[] starts, int[] counts)
    {
        if (order < 1)
            throw new ArgumentOutOfRangeException(nameof(order), "n must be at least 1.");

        if (!(smoothing >= 0) || double.IsInfinity(smoothing))
            throw new ArgumentOutOfRangeException(nameof(smoothing), "Smoothing must be zero or a positive number.");

        if (starts.Length == 0 || starts.Length != counts.Length)
            throw new ArgumentException("A model needs at least one n-gram, each with its count.", nameof(starts));

        if (starts.Any(start => start < 0 || start + order > tokens.Length))
            throw new ArgumentException($"Every n-gram must be {order} tokens long.", nameof(starts));

        if (counts.Any(count => count < 1))
            throw new ArgumentException("Every count must be at least 1.", nameof(counts));

        Vocabulary = vocabulary;
        Order = order;
        Smoothing = smoothing;
        _tokens = tokens;

        var sortedStarts = (int[])starts.Clone();
        var sortedCounts = (int[])counts.Clone();
        Array.Sort(sortedStarts, sortedCounts, Comparer<int>.Create(CompareNgrams));

        var distinct = 0;

        for (var i = 0; i < sortedStarts.Length; i++)
        {
            if (distinct > 0 && CompareNgrams(sortedStarts[distinct - 1], sortedStarts[i]) == 0)
            {
                sortedCounts[distinct - 1] += sortedCounts[i];
                continue;
            }

            sortedStarts[distinct] = sortedStarts[i];
            sortedCounts[distinct] = sortedCounts[i];
            distinct++;
        }

        _starts = sortedStarts[..distinct];
        _counts = sortedCounts[..distinct];
    }

    public Vocabulary Vocabulary { get; }

    public int Order { get; }

    public double Smoothing { get; }

    public int ContextLength => Order - 1;

    public int DistinctNgrams => _starts.Length;

    public int DistinctContexts => ContextTotals().Count();

    public int ContextsSeenOnce => ContextTotals().Count(total => total == 1);

    public IEnumerable<NgramCount> Counts =>
        Enumerable.Range(0, _starts.Length).Select(i =>
            new NgramCount(_tokens[_starts[i]..(_starts[i] + ContextLength)], NextOf(i), _counts[i]));

    public static NgramModel Train(Vocabulary vocabulary, int[] tokens, int order, double smoothing)
    {
        if (order > tokens.Length)
            throw new ArgumentException(
                $"n = {order} is larger than the {tokens.Length} training tokens, so there is not a single n-gram to count.");

        var starts = Enumerable.Range(0, Math.Max(0, tokens.Length - Math.Max(order, 1) + 1)).ToArray();
        var counts = Enumerable.Repeat(1, starts.Length).ToArray();

        return new NgramModel(vocabulary, order, smoothing, tokens, starts, counts);
    }

    public int Count(ReadOnlySpan<int> context, int next)
    {
        if (context.Length != ContextLength)
            throw new ArgumentException($"The context must be {ContextLength} tokens long.", nameof(context));

        var (first, end) = NgramsWhoseContextEndsWith(context);

        for (var i = first; i < end; i++)
        {
            if (NextOf(i) == next)
                return _counts[i];
        }

        return 0;
    }

    public int UsedContextLength(ReadOnlySpan<int> history)
    {
        LongestSeenContext(history, out var context);
        return context.Length;
    }

    public double[] NextTokenProbabilities(ReadOnlySpan<int> history)
    {
        var (first, end) = LongestSeenContext(history, out _);
        var size = Vocabulary.Size;
        var counts = new long[size];
        var contextTotal = 0L;

        for (var i = first; i < end; i++)
        {
            counts[NextOf(i)] += _counts[i];
            contextTotal += _counts[i];
        }

        var probabilities = new double[size];

        for (var next = 0; next < size; next++)
            probabilities[next] = (counts[next] + Smoothing) / (contextTotal + Smoothing * size);

        return probabilities;
    }

    public double AverageNegativeLogLikelihood(int[] tokens, int from, int to)
    {
        if (from < 0 || to > tokens.Length || from >= to)
            throw new ArgumentException("At least one token is needed to measure the loss.", nameof(tokens));

        var total = 0.0;

        for (var i = from; i < to; i++)
            total -= Math.Log(NextTokenProbabilities(tokens.AsSpan(0, i))[tokens[i]]);

        return total / (to - from);
    }

    public int[] Generate(int[] start, int length, Func<double[], int> pickNext)
    {
        if (length < start.Length)
            throw new ArgumentOutOfRangeException(nameof(length), "Length must cover the start tokens.");

        var tokens = new int[length];
        start.CopyTo(tokens, 0);

        for (var i = start.Length; i < length; i++)
            tokens[i] = pickNext(NextTokenProbabilities(tokens.AsSpan(0, i)));

        return tokens;
    }

    // Backoff: take the last n - 1 tokens; while no n-gram has a context
    // ending that way, drop the oldest token. The empty context always ends
    // the search - every n-gram "ends with" it.
    private (int First, int End) LongestSeenContext(ReadOnlySpan<int> history, out ReadOnlySpan<int> context)
    {
        context = history[^Math.Min(history.Length, ContextLength)..];

        while (true)
        {
            var range = NgramsWhoseContextEndsWith(context);

            if (range.First < range.End)
                return range;

            context = context[1..];
        }
    }

    private (int First, int End) NgramsWhoseContextEndsWith(ReadOnlySpan<int> ending) =>
        (FirstNgram(ending, pastTheMatches: false), FirstNgram(ending, pastTheMatches: true));

    private int FirstNgram(ReadOnlySpan<int> ending, bool pastTheMatches)
    {
        var low = 0;
        var high = _starts.Length;

        while (low < high)
        {
            var middle = (low + high) / 2;
            var comparison = CompareContextEnding(_starts[middle], ending);

            if (comparison < 0 || (pastTheMatches && comparison == 0))
                low = middle + 1;
            else
                high = middle;
        }

        return low;
    }

    private int CompareContextEnding(int start, ReadOnlySpan<int> ending)
    {
        for (var back = 1; back <= ending.Length; back++)
        {
            var comparison = _tokens[start + ContextLength - back].CompareTo(ending[^back]);

            if (comparison != 0)
                return comparison;
        }

        return 0;
    }

    private int CompareContexts(int firstStart, int secondStart)
    {
        for (var position = ContextLength - 1; position >= 0; position--)
        {
            var comparison = _tokens[firstStart + position].CompareTo(_tokens[secondStart + position]);

            if (comparison != 0)
                return comparison;
        }

        return 0;
    }

    private int CompareNgrams(int firstStart, int secondStart)
    {
        var comparison = CompareContexts(firstStart, secondStart);

        return comparison != 0
            ? comparison
            : _tokens[firstStart + ContextLength].CompareTo(_tokens[secondStart + ContextLength]);
    }

    private int NextOf(int index) => _tokens[_starts[index] + ContextLength];

    private IEnumerable<long> ContextTotals()
    {
        var total = (long)_counts[0];

        for (var i = 1; i < _starts.Length; i++)
        {
            if (CompareContexts(_starts[i - 1], _starts[i]) == 0)
            {
                total += _counts[i];
                continue;
            }

            yield return total;
            total = _counts[i];
        }

        yield return total;
    }
}
