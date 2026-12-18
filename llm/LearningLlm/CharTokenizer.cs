using System.Text;

namespace LearningLlm;

public sealed class CharTokenizer
{
    private readonly Vocabulary _vocabulary;

    public CharTokenizer(Vocabulary vocabulary) => _vocabulary = vocabulary;

    public int[] Encode(string text)
    {
        var ids = new int[text.Length];

        for (var i = 0; i < text.Length; i++)
        {
            if (!_vocabulary.TryGetId(text[i], out ids[i]))
                throw new ArgumentException(
                    $"Character '{Escape.Visible(text[i])}' at position {i} is not in the vocabulary.", nameof(text));
        }

        return ids;
    }

    public string Decode(IEnumerable<int> ids)
    {
        var text = new StringBuilder();

        foreach (var id in ids)
        {
            if (!_vocabulary.TryGetCharacter(id, out var character))
                throw new ArgumentException(
                    $"Token id {id} is not in the vocabulary (valid ids: 0..{_vocabulary.Size - 1}).", nameof(ids));

            text.Append(character);
        }

        return text.ToString();
    }
}
