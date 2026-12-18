#:property PublishAot=false

class HelloNeuron
{
  static double[,] data = new double[,] { { 0, 3 }, { 1, 5 } };

  static void Main()
  {
    double k = 0;
    double b = 0;

    int max_iteration = 1000;

    for (int i = 0; i < max_iteration; i++)
    {
      for (int p = 0; p < data.GetLength(0); p++)
      {
        double x = data[p, 0];
        double expected = data[p, 1];

        double y = Predict(k, x, b);
        double error = expected - y;

        b += 0.01 * error;
        k += 0.01 * error * x;
      }
    }

    Console.WriteLine($"k: {k}, b: {b}");
  }

  static double Predict(double k, double x, double b)
  {
    return k * x + b;
  }
}

