#:property PublishAot=false

class HelloNeuron
{
  static double[,] training_data = new double[,] { { 0, 3 }, { 1, 5 } };

  static void Main(string[] args)
  {
    int epoch_max = int.Parse(args[0]);

    double k = 0;
    double b = 0;

    for (int i = 0; i < epoch_max; i++)
    {
      for (int p = 0; p < training_data.GetLength(0); p++)
      {
        double x = training_data[p, 0];
        double expected = training_data[p, 1];

        double y = Predict(k, x, b);
        double error = expected - y;

        b += 0.01 * error;
        k += 0.01 * error * x;
      }
    }

    Console.WriteLine($"Epoch max: {epoch_max}\t\tk: {k}, b: {b}.");
  }

  static double Predict(double k, double x, double b)
  {
    return k * x + b;
  }
}

