#:property PublishAot=false

class HelloNeuron
{
  static double[,] trainingData = new double[,] { { 0, 3 }, { 1, 5 } };

  static void Main(string[] args)
  {
    var epochsCount = int.Parse(args[0]);

    var neuron = new Neuron();
    neuron.Weight = 0.0;
    neuron.Bias = 0.0;

    Optimizer.LearningRate = 0.01;

    Train(neuron, epochsCount, trainingData);

    Console.WriteLine($"Epochs: {epochsCount}");
    Console.WriteLine($"Learning rate: {Optimizer.LearningRate}");
    Console.WriteLine(neuron);
  }

  private static void Train(Neuron neuron, int epochsCount, double[,] trainingData)
  {
    for (int i = 0; i < epochsCount; i++)
    {
      for (int p = 0; p < trainingData.GetLength(0); p++)
      {
        var x = trainingData[p, 0];
        var expected = trainingData[p, 1];
        var output = neuron.Predict(x);
        Optimizer.AdjustWeights(x, expected, output, neuron);
      }
    }
  }
}

static class Optimizer
{
  public static double LearningRate { get; set; }

  /// <summary>
  /// Adjusts the weights of the neuron based on the difference between the expected output and the predicted output, using gradient descent to minimize the error.
  /// </summary>
  public static void AdjustWeights(double x, double expected, double output, Neuron neuron)
  {
    // Error: how far off the prediction is.
    var error = expected - output;

    // Move the bias and the weight a small step toward the right answer.
    neuron.Bias += LearningRate * error;
    neuron.Weight += LearningRate * error * x;
  }
}

/// <summary>
/// Represents a simple neuron that can learn a linear relationship between input and output using gradient descent.
/// </summary>
class Neuron
{
  // y = k * x + b
  // y - output
  // x - input
  // k - weight
  // b - bias

  /// <summary>
  /// Gets or sets the weight (k) of the neuron, which determines the slope of the linear relationship between input and output.
  /// </summary>
  public double Weight { get; set; }

  /// <summary>
  /// Gets or sets the bias (b) of the neuron, which determines the y-intercept of the linear relationship between input and output.
  /// </summary>
  public double Bias { get; set; }

  /// <summary>
  /// Predicts the output (y) of the neuron for a given input (x) using the linear equation y = k * x + b, where k is the weight and b is the bias.
  /// </summary>
  /// <param name="x"></param>
  /// <returns></returns>
  public double Predict(double x)
  {
    return Weight * x + Bias;
  }

  public override string ToString()
  {
    return $"Weight: {Weight}, Bias: {Bias}";
  }
}
