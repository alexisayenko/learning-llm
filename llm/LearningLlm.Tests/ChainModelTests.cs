using LearningLlm;

namespace LearningLlm.Tests;

public class ChainModelTests
{
    private static readonly ChainModel JournalChain = new([0, 2, 4, 6]);
    private static readonly double[] JournalParameters = [0, 6, -4, -4, -4];

    [Theory]
    [InlineData(0, 0)]
    [InlineData(2, 12)]
    [InlineData(3, 14)]
    [InlineData(4, 16)]
    [InlineData(6, 12)]
    [InlineData(7, 6)]
    [InlineData(8, 0)]
    public void Evaluates_the_four_segment_chain_of_the_journal(double x, double expected)
    {
        Assert.Equal(expected, JournalChain.Predict(JournalParameters, x), precision: 12);
    }

    [Fact]
    public void A_chain_of_n_segments_has_n_plus_one_parameters()
    {
        Assert.Equal(4, JournalChain.Segments);
        Assert.Equal(5, JournalChain.ParameterCount);
        Assert.Throws<ArgumentException>(() => JournalChain.Predict([0, 6, -4], 1));
    }

    [Fact]
    public void B_lifts_the_whole_chain()
    {
        Assert.Equal(15, JournalChain.Predict([1, 6, -4, -4, -4], 3), precision: 12);
    }

    [Fact]
    public void Even_knots_split_the_range_into_equal_segments()
    {
        Assert.Equal([0.0, 2.0, 4.0, 6.0], ChainModel.Even(0, 8, 4).Knots);
    }

    [Fact]
    public void Parameters_through_a_curve_put_every_knot_on_it()
    {
        var parameters = JournalChain.ParametersThrough(8, x => x * (8 - x));

        Assert.Equal(JournalParameters.Length, parameters.Length);

        for (var i = 0; i < parameters.Length; i++)
            Assert.Equal(JournalParameters[i], parameters[i], precision: 12);
    }

    [Fact]
    public void Knots_must_go_left_to_right()
    {
        Assert.Throws<ArgumentException>(() => new ChainModel([0, 2, 2]));
        Assert.Throws<ArgumentException>(() => new ChainModel([]));
        Assert.Throws<ArgumentOutOfRangeException>(() => ChainModel.Even(0, 8, 0));
    }
}
