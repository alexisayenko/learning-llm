namespace LearningLlm;

public static class Memorization
{
    public static int LongestVerbatimRun(string generated, string corpus)
    {
        var longest = 0;
        var runsEndingAtPreviousCharacter = new int[generated.Length + 1];

        foreach (var corpusCharacter in corpus)
        {
            var runsEndingHere = new int[generated.Length + 1];

            for (var i = 0; i < generated.Length; i++)
            {
                if (generated[i] != corpusCharacter)
                    continue;

                runsEndingHere[i + 1] = runsEndingAtPreviousCharacter[i] + 1;
                longest = Math.Max(longest, runsEndingHere[i + 1]);
            }

            runsEndingAtPreviousCharacter = runsEndingHere;
        }

        return longest;
    }
}
