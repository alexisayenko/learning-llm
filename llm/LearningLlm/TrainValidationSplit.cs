namespace LearningLlm;

public static class TrainValidationSplit
{
    public static int ValidationSize(int tokenCount, double validationShare)
    {
        if (!(validationShare >= 0) || validationShare >= 1)
            throw new ArgumentOutOfRangeException(
                nameof(validationShare), "The validation share must be at least 0 and less than 1.");

        return (int)(tokenCount * validationShare);
    }

    public static (int[] Training, int[] Validation) Split(int[] tokens, double validationShare)
    {
        var trainingSize = tokens.Length - ValidationSize(tokens.Length, validationShare);

        return (tokens[..trainingSize], tokens[trainingSize..]);
    }
}
