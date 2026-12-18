namespace LearningLlm;

public sealed class Vocabulary
{
    private readonly char[] _characters;
    private readonly Dictionary<char, int> _ids = new();

    public Vocabulary(string text)
    {
        _characters = text.Distinct().ToArray();
        Array.Sort(_characters);

        for (var id = 0; id < _characters.Length; id++)
            _ids[_characters[id]] = id;
    }

    public int Size => _characters.Length;

    public IReadOnlyList<char> Characters => _characters;

    public bool TryGetId(char character, out int id) => _ids.TryGetValue(character, out id);

    public bool TryGetCharacter(int id, out char character)
    {
        var known = id >= 0 && id < _characters.Length;
        character = known ? _characters[id] : default;
        return known;
    }
}
