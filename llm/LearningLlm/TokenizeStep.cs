namespace LearningLlm;

public static class TokenizeStep
{
    public static void Run(string corpusPath, TextWriter output)
    {
        var corpus = Corpus.Load(corpusPath);
        var vocabulary = new Vocabulary(corpus.Text);
        var tokenizer = new CharTokenizer(vocabulary);

        output.WriteLine($"Corpus:          {Path.GetFullPath(corpusPath)}");
        output.WriteLine($"Corpus size:     {corpus.Length} characters");
        output.WriteLine($"Vocabulary size: {vocabulary.Size} tokens");
        output.WriteLine($"Vocabulary:      {string.Join(' ', vocabulary.Characters.Select(Escape.Visible))}");
        output.WriteLine();

        var sample = corpus.Text[..Math.Min(60, corpus.Length)];
        var sampleIds = tokenizer.Encode(sample);

        output.WriteLine($"Sample text:     {Escape.Visible(sample)}");
        output.WriteLine($"Encoded:         {string.Join(' ', sampleIds)}");
        output.WriteLine($"Decoded:         {Escape.Visible(tokenizer.Decode(sampleIds))}");
        output.WriteLine();

        var roundTrip = tokenizer.Decode(tokenizer.Encode(corpus.Text)) == corpus.Text;
        output.WriteLine($"Whole corpus round trip matches: {roundTrip}");
    }
}
