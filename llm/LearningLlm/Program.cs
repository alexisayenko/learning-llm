using LearningLlm;

const string RawFlag = "--raw";

var raw = args.Contains(RawFlag);
var positional = args.Where(argument => argument != RawFlag).ToArray();
var corpusPath = ResolvePath(positional.Length > 0 ? positional[0] : Path.Combine("data", "sample.txt"));

var loaded = Corpus.Load(corpusPath);
var corpus = raw ? loaded : new Corpus(TextNormalizer.Normalize(loaded.Text));
var vocabulary = new Vocabulary(corpus.Text);
var tokenizer = new CharTokenizer(vocabulary);

Console.WriteLine($"Corpus:          {corpusPath}");

if (raw)
{
    Console.WriteLine($"Corpus size:     {corpus.Length} characters (raw, not normalized)");
}
else
{
    Console.WriteLine($"Corpus size:     {loaded.Length} characters before normalization");
    Console.WriteLine($"Normalized size: {corpus.Length} characters");
}

Console.WriteLine($"Vocabulary size: {vocabulary.Size} tokens");
Console.WriteLine($"Vocabulary:      {string.Join(' ', vocabulary.Characters.Select(Escape.Visible))}");
Console.WriteLine();

var sample = corpus.Text[..Math.Min(60, corpus.Length)];
var sampleIds = tokenizer.Encode(sample);

Console.WriteLine($"Sample text:     {Escape.Visible(sample)}");
Console.WriteLine($"Encoded:         {string.Join(' ', sampleIds)}");
Console.WriteLine($"Decoded:         {Escape.Visible(tokenizer.Decode(sampleIds))}");
Console.WriteLine();

var roundTrip = tokenizer.Decode(tokenizer.Encode(corpus.Text)) == corpus.Text;
Console.WriteLine($"Whole corpus round trip matches: {roundTrip}");

// `dotnet run --project` keeps the caller's working directory, so a relative
// path that is not found there falls back to the copy next to the binary.
static string ResolvePath(string path)
{
    if (File.Exists(path))
        return Path.GetFullPath(path);

    var besideBinary = Path.Combine(AppContext.BaseDirectory, path);
    return File.Exists(besideBinary) ? besideBinary : Path.GetFullPath(path);
}
