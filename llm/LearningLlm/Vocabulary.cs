namespace LearningLlm;

public sealed class Vocabulary
{
    private readonly char[] _characters;
    private readonly Dictionary<char, int> _ids = new();

    public Vocabulary(string text) : this(SortedDistinct(text))
    {
    }

    private Vocabulary(char[] characters)
    {
        _characters = characters;

        for (var id = 0; id < _characters.Length; id++)
        {
            if (!_ids.TryAdd(_characters[id], id))
                throw new ArgumentException(
                    $"Token '{Escape.Visible(_characters[id])}' is listed twice, with ids {_ids[_characters[id]]} and {id}.",
                    nameof(characters));
        }
    }

    public static Vocabulary FromTokens(IEnumerable<char> tokens) => new(tokens.ToArray());

    public int Size => _characters.Length;

    public IReadOnlyList<char> Characters => _characters;

    public bool TryGetId(char character, out int id) => _ids.TryGetValue(character, out id);

    public bool TryGetCharacter(int id, out char character)
    {
        var known = id >= 0 && id < _characters.Length;
        character = known ? _characters[id] : default;
        return known;
    }

    private static char[] SortedDistinct(string text)
    {
        var characters = text.Distinct().ToArray();
        Array.Sort(characters);
        return characters;
    }
}
