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
    neuron.LearningRate = 0.01;

    for (int i = 0; i < epoch_max; i++)
    {
      for (int p = 0; p < training_data.GetLength(0); p++)
      {
        var x = training_data[p, 0];
        var expected = training_data[p, 1];

        neuron.Predict(x, expected);
        neuron.AdjustWeights();
      }
    }

    Console.WriteLine($"Epoch max: {epoch_max}\tLearning rate: {neuron.LearningRate}\t\t[k: {neuron.Weight}, b: {neuron.Bias}].");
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
  /// Gets or sets the learning rate of the neuron, which determines the step size of the weight adjustments during training.
  /// </summary>
  public double LearningRate { get; set; }

  private double x;
  private double expected;
  private double output;

  public Neuron()
  {
  }

  /// <summary>
  /// Predicts the output of the neuron for a given input (x) and expected output, and stores the input and expected output for later use in weight adjustment.
  /// </summary>
  /// <param name="x"></param>
  /// <param name="expected"></param>
  public void Predict(double x, double expected)
  {
    output = Weight * x + Bias;
    this.x = x;
    this.expected = expected;
  }

  /// <summary>
  /// Adjusts the weights of the neuron based on the difference between the expected output and the predicted output, using gradient descent to minimize the error.
  /// </summary>
  public void AdjustWeights()
  {
    var error = expected - output;
    Bias += LearningRate * error;
    Weight += LearningRate * error * x;
  }
}
