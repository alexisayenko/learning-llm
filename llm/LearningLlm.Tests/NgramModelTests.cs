using LearningLlm;

namespace LearningLlm.Tests;

public class NgramModelTests
{
    private const string Phrase = "мама мыла раму";

    private static NgramModel Train(string text, int order, double smoothing = 0) =>
        Train(text, order, smoothing, out _);

    private static NgramModel Train(string text, int order, double smoothing, out CharTokenizer tokenizer)
    {
        var vocabulary = new Vocabulary(text);
        tokenizer = new CharTokenizer(vocabulary);
        return NgramModel.Train(vocabulary, tokenizer.Encode(text), order, smoothing);
    }

    private static int Count(string text, int order, string context, char next)
    {
        var model = Train(text, order, 0, out var tokenizer);
        return model.Count(tokenizer.Encode(context), tokenizer.Encode(next.ToString())[0]);
    }

    [Fact]
    public void Unigram_counts_each_token_with_no_context()
    {
        Assert.Equal(4, Count(Phrase, 1, "", 'м'));
        Assert.Equal(4, Count(Phrase, 1, "", 'а'));
        Assert.Equal(2, Count(Phrase, 1, "", ' '));
        Assert.Equal(1, Count(Phrase, 1, "", 'у'));

        var model = Train(Phrase, 1);
        Assert.Equal(7, model.DistinctNgrams);
        Assert.Equal(1, model.DistinctContexts);
    }

    [Fact]
    public void Bigram_counts_each_pair_of_neighbours()
    {
        Assert.Equal(2, Count(Phrase, 2, "м", 'а'));
        Assert.Equal(2, Count(Phrase, 2, "а", 'м'));
        Assert.Equal(2, Count(Phrase, 2, "а", ' '));
        Assert.Equal(1, Count(Phrase, 2, "м", 'у'));
        Assert.Equal(0, Count(Phrase, 2, "у", 'м'));

        var model = Train(Phrase, 2);
        Assert.Equal(10, model.DistinctNgrams);
        Assert.Equal(6, model.DistinctContexts);
    }

    [Fact]
    public void Trigram_counts_each_token_after_its_two_predecessors()
    {
        Assert.Equal(1, Count(Phrase, 3, "ма", 'м'));
        Assert.Equal(1, Count(Phrase, 3, "ма", ' '));
        Assert.Equal(1, Count(Phrase, 3, "а ", 'м'));
        Assert.Equal(1, Count(Phrase, 3, "а ", 'р'));
        Assert.Equal(1, Count(Phrase, 3, "ам", 'а'));
        Assert.Equal(1, Count(Phrase, 3, "ам", 'у'));
        Assert.Equal(0, Count(Phrase, 3, "ма", 'у'));

        var model = Train(Phrase, 3);
        Assert.Equal(12, model.DistinctNgrams);
        Assert.Equal(9, model.DistinctContexts);
        Assert.Equal(6, model.ContextsSeenOnce);
    }

    [Fact]
    public void Repeated_ngrams_are_stored_once_with_their_count()
    {
        var model = Train("abababab", 3);

        Assert.Equal(2, model.DistinctNgrams);
        Assert.Equal(new[] { 3, 3 }, model.Counts.Select(ngram => ngram.Count));
    }

    [Theory]
    [InlineData("мама мыла раму, а папа мыл пол. мама мыла")]
    [InlineData("— да, — сказал он.\n\"нет!\" — и ушёл по-своему.\n—")]
    public void With_n_2_and_no_smoothing_the_probabilities_equal_the_bigram_model(string text)
    {
        var vocabulary = new Vocabulary(text);
        var tokens = new CharTokenizer(vocabulary).Encode(text);
        var bigram = BigramModel.Train(vocabulary, tokens);
        var ngram = NgramModel.Train(vocabulary, tokens, order: 2, smoothing: 0);

        for (var token = 0; token < vocabulary.Size; token++)
            Assert.Equal(bigram.NextTokenProbabilities(token), ngram.NextTokenProbabilities([token]));

        Assert.Equal(
            bigram.AverageNegativeLogLikelihood(tokens),
            ngram.AverageNegativeLogLikelihood(tokens, 1, tokens.Length),
            precision: 12);
    }

    [Theory]
    [InlineData(1, 0.0)]
    [InlineData(2, 0.0)]
    [InlineData(3, 0.01)]
    [InlineData(5, 0.5)]
    public void Probabilities_sum_to_one_for_seen_and_unseen_contexts(int order, double smoothing)
    {
        var model = Train(Phrase, order, smoothing, out var tokenizer);

        foreach (var history in new[] { "", "м", "мама", "мама мыла", "уууу", "ыыыыыыы", "раму" })
            Assert.Equal(1.0, model.NextTokenProbabilities(tokenizer.Encode(history)).Sum(), precision: 12);
    }

    [Fact]
    public void Seen_context_gets_add_k_probabilities()
    {
        var model = Train(Phrase, 3, 0.5, out var tokenizer);

        var probabilities = model.NextTokenProbabilities(tokenizer.Encode("ма"));

        Assert.Equal((1 + 0.5) / (2 + 0.5 * 7), probabilities[tokenizer.Encode("м")[0]], precision: 12);
        Assert.Equal((0 + 0.5) / (2 + 0.5 * 7), probabilities[tokenizer.Encode("у")[0]], precision: 12);
    }

    [Fact]
    public void Unseen_context_backs_off_by_dropping_its_oldest_tokens()
    {
        var model = Train(Phrase, 4, 0, out var tokenizer);

        Assert.Equal(3, model.UsedContextLength(tokenizer.Encode("мам")));
        Assert.Equal(2, model.UsedContextLength(tokenizer.Encode("ыам")));
        Assert.Equal(1, model.UsedContextLength(tokenizer.Encode("ыым")));
        Assert.Equal(0, model.UsedContextLength(tokenizer.Encode("мму")));
        Assert.Equal(3, model.UsedContextLength(tokenizer.Encode("мыла мам")));
        Assert.Equal(1, model.UsedContextLength(tokenizer.Encode("м")));
    }

    [Fact]
    public void Backed_off_probabilities_come_from_every_ngram_whose_context_ends_alike()
    {
        var model = Train("abcab bcabd", 4, 0, out var tokenizer);

        var probabilities = model.NextTokenProbabilities(tokenizer.Encode("dab"));

        Assert.Equal(2, model.UsedContextLength(tokenizer.Encode("dab")));
        Assert.Equal(1.0 / 2, probabilities[tokenizer.Encode(" ")[0]], precision: 12);
        Assert.Equal(1.0 / 2, probabilities[tokenizer.Encode("d")[0]], precision: 12);
        Assert.Equal(0.0, probabilities[tokenizer.Encode("c")[0]], precision: 12);
    }

    [Fact]
    public void Loss_is_zero_on_memorized_text_and_infinite_on_an_unseen_token_without_smoothing()
    {
        var model = Train("abcabcabc", 3);

        Assert.Equal(0.0, model.AverageNegativeLogLikelihood([0, 1, 2, 0, 1], 2, 5), precision: 12);
        Assert.Equal(double.PositiveInfinity, model.AverageNegativeLogLikelihood([0, 1, 1], 2, 3));
    }

    [Fact]
    public void Smoothing_keeps_the_loss_finite_on_an_unseen_token()
    {
        var model = Train("abcabcabc", 3, smoothing: 0.01);

        Assert.True(double.IsFinite(model.AverageNegativeLogLikelihood([0, 1, 1], 2, 3)));
    }

    [Fact]
    public void N_may_be_as_large_as_the_training_text_but_not_larger()
    {
        var whole = Train(Phrase, Phrase.Length);

        Assert.Equal(1, whole.DistinctContexts);
        Assert.Equal(1, whole.DistinctNgrams);

        var error = Assert.Throws<ArgumentException>(() => Train(Phrase, Phrase.Length + 1));
        Assert.Contains("larger than the 14 training tokens", error.Message);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    public void N_below_one_is_rejected(int order)
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => Train(Phrase, order));
    }

    [Fact]
    public void Negative_smoothing_is_rejected()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => Train(Phrase, 2, -0.1));
    }

    [Fact]
    public void Large_n_stores_no_more_contexts_than_there_are_tokens()
    {
        var text = string.Concat(Enumerable.Repeat("мама мыла раму, а папа мыл пол. ", 40));
        var model = Train(text, 500, 0.01);

        Assert.True(model.DistinctContexts <= text.Length - 500 + 1);
        Assert.Equal(1.0, model.NextTokenProbabilities(new int[600]).Sum(), precision: 12);
    }

    [Theory]
    [InlineData(1457, 0.1, 145)]
    [InlineData(10, 0.25, 2)]
    [InlineData(10, 0.0, 0)]
    public void Validation_part_is_the_given_share_rounded_down(int tokens, double share, int expected)
    {
        Assert.Equal(expected, TrainValidationSplit.ValidationSize(tokens, share));
    }

    [Fact]
    public void Split_holds_out_the_last_tokens()
    {
        var (training, validation) = TrainValidationSplit.Split([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 0.3);

        Assert.Equal(new[] { 0, 1, 2, 3, 4, 5, 6 }, training);
        Assert.Equal(new[] { 7, 8, 9 }, validation);
    }

    [Theory]
    [InlineData(1.0)]
    [InlineData(-0.1)]
    [InlineData(double.NaN)]
    public void Validation_share_must_be_at_least_zero_and_below_one(double share)
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => TrainValidationSplit.ValidationSize(100, share));
    }

    [Theory]
    [InlineData("мама мыла раму", "мама мыла раму", 14)]
    [InlineData("папа мыла пол", "мама мыла раму", 7)]
    [InlineData("xyz", "мама мыла раму", 0)]
    [InlineData("", "мама", 0)]
    [InlineData("ааа", "а", 1)]
    [InlineData("раму мама", "мама мыла раму", 4)]
    public void Longest_verbatim_run_is_the_longest_piece_found_in_the_corpus(string generated, string corpus, int expected)
    {
        Assert.Equal(expected, Memorization.LongestVerbatimRun(generated, corpus));
    }
}
