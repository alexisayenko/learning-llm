using System.Globalization;
using System.Numerics;

namespace LearningLlm;

public sealed record NgramTrainOptions(int Order, double ValidationShare, double Smoothing)
{
    public const double DefaultValidationShare = 0.1;
    public const double DefaultSmoothing = 0.01;

    public static NgramTrainOptions Parse(IReadOnlyDictionary<string, string> options)
    {
        if (!options.TryGetValue("--n", out var order))
            throw new FormatException("Option '--n' is required: the n of the n-gram, 1 or more.");

        return new NgramTrainOptions(
            int.Parse(order, CultureInfo.InvariantCulture),
            options.TryGetValue("--validation", out var share)
                ? double.Parse(share, CultureInfo.InvariantCulture)
                : DefaultValidationShare,
            options.TryGetValue("--smoothing", out var smoothing)
                ? double.Parse(smoothing, CultureInfo.InvariantCulture)
                : DefaultSmoothing);
    }
}

public static class NgramTrainStep
{
    private const int VeryLargeOrder = 500;

    public static string DefaultModelPath(string corpusPath, int order) =>
        Corpus.ArtifactPath(corpusPath, $".{order.ToString(CultureInfo.InvariantCulture)}gram.tsv");

    public static string Run(
        string corpusPath, NgramTrainOptions options, string? vocabularyPath, string? modelPath, TextWriter output)
    {
        vocabularyPath ??= TokenizerTrainStep.DefaultVocabularyPath(corpusPath);
        modelPath ??= DefaultModelPath(corpusPath, options.Order);

        var corpus = Corpus.Load(corpusPath);
        var vocabulary = VocabularyFile.Load(vocabularyPath);
        var tokens = new CharTokenizer(vocabulary).Encode(corpus.Text);
        var (training, validation) = TrainValidationSplit.Split(tokens, options.ValidationShare);
        var model = NgramModel.Train(vocabulary, training, options.Order, options.Smoothing);

        if (model.Order >= VeryLargeOrder)
            output.WriteLine(
                $"Warning: n = {model.Order} is very large. Every line of the model file repeats a context of {model.ContextLength} tokens, and every unseen context is shortened one token at a time, so this will be slow.");

        NgramModelFile.Write(model, modelPath);

        var distinctContexts = model.DistinctContexts;
        var seenOnce = 100.0 * model.ContextsSeenOnce / distinctContexts;

        output.WriteLine($"Corpus:            {Path.GetFullPath(corpusPath)}");
        output.WriteLine($"Corpus size:       {tokens.Length} tokens");
        output.WriteLine($"Training part:     {training.Length} tokens");
        output.WriteLine($"Validation part:   {validation.Length} tokens (the last {Number(options.ValidationShare)} of the corpus, not counted)");
        output.WriteLine($"Vocabulary file:   {Path.GetFullPath(vocabularyPath)}");
        output.WriteLine($"Vocabulary size:   {vocabulary.Size} tokens");
        output.WriteLine($"Model:             {Path.GetFullPath(modelPath)}");
        output.WriteLine($"n:                 {model.Order} (context: the previous {model.ContextLength} tokens)");
        output.WriteLine($"Smoothing:         add-k, k = {Number(model.Smoothing)}");
        output.WriteLine($"Possible contexts: {PossibleContexts(vocabulary.Size, model.ContextLength)} (vocabulary size to the power {model.ContextLength})");
        output.WriteLine($"Contexts seen:     {distinctContexts} distinct");
        output.WriteLine($"Seen exactly once: {seenOnce.ToString("F1", CultureInfo.InvariantCulture)}% of the contexts seen");
        output.WriteLine($"Distinct n-grams:  {model.DistinctNgrams}");
        output.WriteLine($"Training loss:     {Loss(model.AverageNegativeLogLikelihood(tokens, model.ContextLength, training.Length))}");
        output.WriteLine(validation.Length == 0
            ? "Validation loss:   not measured (no validation part)"
            : $"Validation loss:   {Loss(model.AverageNegativeLogLikelihood(tokens, training.Length, tokens.Length))}");
        output.WriteLine($"Uniform guess:     {Math.Log(vocabulary.Size).ToString("F4", CultureInfo.InvariantCulture)} nats per token (ln of the vocabulary size)");

        return modelPath;
    }

    public static string PossibleContexts(int vocabularySize, int contextLength)
    {
        var digits = contextLength * Math.Log10(vocabularySize);

        if (digits < 15)
            return BigInteger.Pow(vocabularySize, contextLength).ToString(CultureInfo.InvariantCulture);

        var exponent = Math.Floor(digits);
        var mantissa = Math.Pow(10, digits - exponent);

        return $"{mantissa.ToString("F1", CultureInfo.InvariantCulture)}e+{exponent.ToString("F0", CultureInfo.InvariantCulture)}";
    }

    private static string Loss(double loss) => double.IsPositiveInfinity(loss)
        ? "infinite (a token that came next had probability 0)"
        : $"{loss.ToString("F4", CultureInfo.InvariantCulture)} nats per token";

    private static string Number(double value) => value.ToString(CultureInfo.InvariantCulture);
}
