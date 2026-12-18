#:property PublishAot=false

class HelloNeuron
{
  static double[,] training_data = new double[,] { { 0, 3 }, { 1, 5 } };

  static void Main(string[] args)
  {
    var epoch_max = int.Parse(args[0]);

    var neuron = new Neuron();
    neuron.Weight = 0.0;
    neuron.Bias = 0.0;

    Optimizer.LearningRate = 0.01;

    for (int i = 0; i < epoch_max; i++)
    {
      for (int p = 0; p < training_data.GetLength(0); p++)
      {
        var x = training_data[p, 0];
        var expected = training_data[p, 1];
        var output = neuron.Predict(x);
        Optimizer.AdjustWeights(x, expected, output, neuron);
      }
    }

    Console.WriteLine($"Epoch max: {epoch_max}\tLearning rate: {Optimizer.LearningRate}\t\t[k: {neuron.Weight}, b: {neuron.Bias}].");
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
    // Error: how far the predicted output is from the expected one. The loss would be its square.
    var error = expected - output;

    // Gradient (what autograd would compute): error for the bias, error * x for the weight.
    // Update (the optimizer's own job): step each one by LearningRate in that direction.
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
}
