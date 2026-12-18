namespace LearningLlm;

public static class TokenizerTrainStep
{
    public static string DefaultVocabularyPath(string corpusPath) => Corpus.ArtifactPath(corpusPath, ".vocab.tsv");

    public static string Run(string corpusPath, string? vocabularyPath, TextWriter output)
    {
        vocabularyPath ??= DefaultVocabularyPath(corpusPath);

        var corpus = Corpus.Load(corpusPath);
        var vocabulary = new Vocabulary(corpus.Text);

        VocabularyFile.Save(vocabulary, vocabularyPath);

        output.WriteLine($"Corpus:          {Path.GetFullPath(corpusPath)}");
        output.WriteLine($"Corpus size:     {corpus.Length} characters");
        output.WriteLine($"Vocabulary file: {Path.GetFullPath(vocabularyPath)}");
        output.WriteLine($"Vocabulary size: {vocabulary.Size} tokens");
        output.WriteLine($"Vocabulary:      {string.Join(' ', vocabulary.Characters.Select(Escape.Visible))}");

        return vocabularyPath;
    }
}
