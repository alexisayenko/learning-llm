namespace LearningLlm;

public static class TokenizeStep
{
    public static void Run(string corpusPath, string? vocabularyPath, TextWriter output)
    {
        vocabularyPath ??= TokenizerTrainStep.DefaultVocabularyPath(corpusPath);

        var corpus = Corpus.Load(corpusPath);
        var vocabulary = VocabularyFile.Load(vocabularyPath);
        var tokenizer = new CharTokenizer(vocabulary);
        var ids = tokenizer.Encode(corpus.Text);

        output.WriteLine($"Corpus:          {Path.GetFullPath(corpusPath)}");
        output.WriteLine($"Corpus size:     {corpus.Length} characters");
        output.WriteLine($"Vocabulary file: {Path.GetFullPath(vocabularyPath)}");
        output.WriteLine($"Vocabulary size: {vocabulary.Size} tokens");
        output.WriteLine($"Vocabulary:      {string.Join(' ', vocabulary.Characters.Select(Escape.Visible))}");
        output.WriteLine();

        var sample = corpus.Text[..Math.Min(60, corpus.Length)];
        var sampleIds = ids[..sample.Length];

        output.WriteLine($"Sample text:     {Escape.Visible(sample)}");
        output.WriteLine($"Encoded:         {string.Join(' ', sampleIds)}");
        output.WriteLine($"Decoded:         {Escape.Visible(tokenizer.Decode(sampleIds))}");
        output.WriteLine();

        var roundTrip = tokenizer.Decode(ids) == corpus.Text;
        output.WriteLine($"Whole corpus round trip matches: {roundTrip}");
    }
}
