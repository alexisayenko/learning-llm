namespace LearningLlm;

public static class BigramTrainStep
{
    private const string IllustrativeTokens = " о.";

    public static string DefaultModelPath(string corpusPath)
    {
        var withoutExtension = Path.ChangeExtension(corpusPath, null);

        if (withoutExtension.EndsWith(".normalized", StringComparison.Ordinal))
            withoutExtension = withoutExtension[..^".normalized".Length];

        return withoutExtension + ".bigram.tsv";
    }

    public static string Run(string corpusPath, string? modelPath, TextWriter output)
    {
        modelPath ??= DefaultModelPath(corpusPath);

        var corpus = Corpus.Load(corpusPath);
        var vocabulary = new Vocabulary(corpus.Text);
        var tokens = new CharTokenizer(vocabulary).Encode(corpus.Text);
        var model = BigramModel.Train(vocabulary, tokens);

        BigramModelFile.Write(model, modelPath);

        var possibleBigrams = vocabulary.Size * vocabulary.Size;

        output.WriteLine($"Corpus:           {Path.GetFullPath(corpusPath)}");
        output.WriteLine($"Corpus size:      {tokens.Length} tokens");
        output.WriteLine($"Vocabulary size:  {vocabulary.Size} tokens");
        output.WriteLine($"Model:            {Path.GetFullPath(modelPath)}");
        output.WriteLine($"Distinct bigrams: {model.DistinctBigrams} seen out of {possibleBigrams} possible");

        if (tokens.Length >= 2)
        {
            output.WriteLine($"Loss:             {model.AverageNegativeLogLikelihood(tokens):F4} nats per token (average negative log-likelihood)");
            output.WriteLine($"Uniform guess:    {Math.Log(vocabulary.Size):F4} nats per token (ln of the vocabulary size)");
        }

        foreach (var character in IllustrativeTokens)
        {
            if (!vocabulary.TryGetId(character, out var token))
                continue;

            var probabilities = model.NextTokenProbabilities(token);
            var top = Enumerable.Range(0, vocabulary.Size)
                .Where(next => probabilities[next] > 0)
                .OrderByDescending(next => probabilities[next])
                .Take(5)
                .Select(next => $"'{Escape.Visible(vocabulary.Characters[next])}' {probabilities[next]:F3}");

            output.WriteLine();
            output.WriteLine($"Most likely after '{Escape.Visible(character)}': {string.Join("  ", top)}");
        }

        return modelPath;
    }
}
