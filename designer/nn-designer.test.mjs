import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  addInput, addNeuron, connect, createNetwork, createNode, disconnect, evaluate, finalNode, format, formula, inputs,
  inputValue, moveNode, networkValues, nodeSize, outcome, outputName, parameters, removeInput, removeNeuron,
  MAX_INPUTS, MAX_NEURONS, TAIL_LENGTH, WIRE_LENGTH, mountTabs, neuronGraph, networkGraph, GRAPH_LIMIT,
} from "../web/assets/nn-designer.js";

test("a new neuron has two inputs on the left edge and one output on the right edge", () => {
  const node = createNode("a", 10, 20);
  assert.deepEqual(node.ports.map((p) => [p.kind, p.x]), [["in", 0], ["in", 0], ["out", nodeSize(node).width]]);
});

test("inputs can be added and removed, between one and ten", () => {
  const node = createNode("a", 0, 0);
  for (let i = 0; i < 20; i++) addInput(node);
  assert.equal(inputs(node).length, MAX_INPUTS);
  assert.deepEqual(parameters(createNetwork(), node).map((p) => p.label).slice(-3), ["w₁₀", "y", "b"]);
  for (let i = 0; i < 20; i++) removeInput(node);
  assert.deepEqual(inputs(node).map((p) => [p.value, p.weight, p.y]), [[2, 1.5, nodeSize(node).height / 2]]);
  assert.equal(node.ports.at(-1).kind, "out");
});

test("the box stays small and grows with the number of inputs", () => {
  const node = createNode("a", 0, 0);
  assert.deepEqual(nodeSize(node), { width: 130, height: 96 });
  while (inputs(node).length < MAX_INPUTS) addInput(node);
  assert.deepEqual(nodeSize(node), { width: 352, height: 242 });
  assert.equal(node.ports.at(-1).x, 352);
});

test("weights and bias are the learned parameters", () => {
  assert.deepEqual(parameters(createNetwork(), createNode("a", 0, 0)).filter((p) => p.learned).map((p) => p.label), ["w₁", "w₂", "b"]);
});

test("a moved node stays inside the canvas, lines included", () => {
  const node = createNode("a", 0, 0);
  const side = WIRE_LENGTH + 2;
  moveNode(node, -500, 900, 800, 400);
  assert.deepEqual([node.x, node.y], [side, 400 - nodeSize(node).height - TAIL_LENGTH - 2]);
  moveNode(node, 200, 40, 800, 400);
  assert.deepEqual([node.x, node.y], [200, 40]);
});

const neuron = (pairs, bias, activation = "none") => {
  const net = createNetwork();
  const node = addNeuron(net);
  while (inputs(node).length > pairs.length) removeInput(node);
  while (inputs(node).length < pairs.length) addInput(node);
  inputs(node).forEach((port, i) => Object.assign(port, { weight: pairs[i][0], value: pairs[i][1] }));
  Object.assign(node, { bias, activation });
  return net;
};
const result = (net) => ({ s: evaluate(net, net.nodes[0]).s, ...outcome(net) });

test("a neuron applies its activation to the weighted sum plus b", () => {
  const pairs = [[1.5, 2], [-0.5, 1], [2, -3]];
  assert.deepEqual(result(neuron(pairs, 1)), { s: -2.5, yHat: -2.5, error: -3.5, loss: 12.25 });
  assert.deepEqual(result(neuron(pairs, 1, "relu")), { s: -2.5, yHat: 0, error: -1, loss: 1 });
  assert.equal(result(neuron([[1, 0]], 0, "sigmoid")).yHat, 0.5);
});

const lines = (net) => formula(net).map((line) => line.map((piece) => piece.text).join(""));

test("the formula shows every term with the current numbers", () => {
  assert.deepEqual(lines(neuron([[1.5, 2], [-0.5, 1]], -1)), [
    "S = 1.5 · 2.0 + (−0.5) · 1.0 − 1.0 = 1.5",
    "ŷ = S = 1.5",
    "error = ŷ − y = 1.5 − 1.0 = 0.5",
    "loss = (ŷ − y)² = 0.5² = 0.25",
  ]);
  assert.deepEqual(lines(neuron([[1.5, -2]], 0.5, "relu")), [
    "S = 1.5 · (−2.0) + 0.5 = −2.5",
    "ŷ = max(0, −2.5) = 0.0",
    "error = ŷ − y = 0.0 − 1.0 = −1.0",
    "loss = (ŷ − y)² = (−1.0)² = 1.0",
  ]);
  assert.deepEqual(lines(neuron([[1.5, 2]], -1, "sigmoid")).slice(1), [
    "ŷ = 1 / (1 + e^(−2.0)) ≈ 0.881",
    "error = ŷ − y ≈ 0.881 − 1.0 = −0.119",
    "loss = (ŷ − y)² ≈ (−0.119)² = 0.0142",
  ]);
});

test("the formula marks the weights and the bias", () => {
  const marked = formula(neuron([[1.5, 2], [-0.5, 1]], -1))[0].filter((piece) => piece.kind);
  assert.deepEqual(marked, [{ text: "1.5", kind: "w" }, { text: "(−0.5)", kind: "w" }, { text: "− 1.0", kind: "b" }]);
});

test("numbers use a real minus sign and never show a negative zero", () => {
  assert.deepEqual([format(-1.25), format(3.4499999999999997), format(-0.0001)], ["−1.25", "3.45", "0.0"]);
});

test("the controls are grouped as data, hyperparameters and parameters", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  const groups = page.split("<fieldset").slice(1);
  assert.deepEqual(groups.map((g) => g.match(/<legend>([^<]*)/)[1]), ["Data", "Hyperparameters", "Parameters"]);
  assert.deepEqual(groups.map((g) => ["data-input", "nn-f", "nn-learned-rows"].filter((c) => g.includes(c))),
    [["data-input"], ["nn-f"], ["nn-learned-rows"]]);
});

test("f is chosen from a dropdown that says what each choice does", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  const options = [...page.matchAll(/<option value="(\w+)">(.*)<\/option>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(options, [
    ["none", "None: keep S as it is"],
    ["relu", "ReLU: replace negative with zero"],
    ["sigmoid", "Sigmoid: squash any number into 0…1"],
    ["step", "Step *: 0 or 1"],
  ]);
});

test("every weight and the bias of the reference model end in a knob", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  const knobs = [...page.matchAll(/class="nn-tail nn-knob nn-(w|b)"/g)].map((m) => m[1]);
  assert.deepEqual(knobs, ["w", "w", "w", "b"]);
});

test("the target is data set by hand, and a negative one is bracketed in the error", () => {
  const net = createNetwork();
  const node = addNeuron(net);
  const target = parameters(net, node).find((p) => p.key === "y");
  assert.deepEqual([target.prop, Boolean(target.learned), net[target.prop]], ["target", false, 1]);
  net.target = -1;
  assert.equal(lines(net)[2], "error = ŷ − y = 1.5 − (−1.0) = 2.5");
});

test("the reference model shows y and ŷ for the whole network, with no arrow for the target", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  assert.match(page, />ŷ \(prediction\)<\/text>\s*<text [^>]*>y \(target\)<\/text>/);
  assert.doesNotMatch(page, /nn-dashed/);
});

test("only weights, the bias and the prediction are marked for colour, never x or y", () => {
  const net = createNetwork();
  addNeuron(net);
  const marked = formula(net).map((line) => line.filter((piece) => piece.kind).map((piece) => piece.kind));
  assert.deepEqual(marked, [["w", "w", "b"], ["yhat", "yhat"], ["yhat", "yhat"], ["yhat"]]);
});

const pair = () => {
  const net = createNetwork();
  const [first, second] = [addNeuron(net), addNeuron(net)];
  return { net, first, second, port: inputs(second)[1] };
};

test("there are at most two neurons", () => {
  const { net } = pair();
  assert.equal(MAX_NEURONS, 2);
  assert.equal(addNeuron(net), null);
  assert.equal(net.nodes.length, 2);
});

test("a connected input takes the first neuron's result and keeps its own weight", () => {
  const { net, first, second, port } = pair();
  assert.equal(connect(net, first, port), null);
  assert.deepEqual([inputValue(net, port), port.weight, port.value], [1.5, -0.5, 1]);
  assert.equal(finalNode(net), second);
  assert.deepEqual(evaluate(net, second), { s: 1.25, yHat: 1.25 });
  disconnect(port);
  assert.equal(inputValue(net, port), 1);
});

test("there is one link, and it cannot make a loop", () => {
  const { net, first, second, port } = pair();
  assert.equal(connect(net, first, inputs(first)[0]), "A neuron cannot feed itself.");
  connect(net, first, inputs(second)[0]);
  connect(net, first, port);
  assert.deepEqual(inputs(second).map((p) => p.from), [undefined, first.id]);
  assert.equal(connect(net, second, inputs(first)[0]), "That would make a loop.");
  assert.equal(inputs(first)[0].from, undefined);
});

test("the error belongs to the neuron at the end of the chain, whichever that is", () => {
  const { net, first, second } = pair();
  const port = inputs(first)[0];
  connect(net, second, port);
  assert.deepEqual(net.nodes, [second, first]);
  assert.equal(finalNode(net), first);
  assert.equal(outcome(net).yHat, evaluate(net, first).yHat);
});

test("the calculation shows both steps and then the error of the second", () => {
  const { net, first, port } = pair();
  connect(net, first, port);
  assert.deepEqual(lines(net), [
    "S₁ = 1.5 · 2.0 + (−0.5) · 1.0 − 1.0 = 1.5",
    "a = max(0, 1.5) = 1.5",
    "S₂ = 1.5 · 2.0 + (−0.5) · 1.5 − 1.0 = 1.25",
    "ŷ = max(0, 1.25) = 1.25",
    "error = ŷ − y = 1.25 − 1.0 = 0.25",
    "loss = (ŷ − y)² = 0.25² = 0.0625",
  ]);
});

test("removing the first neuron gives the input its own x back", () => {
  const { net, first, second, port } = pair();
  connect(net, first, port);
  removeNeuron(net, first);
  assert.deepEqual([net.nodes, port.from, inputValue(net, port)], [[second], undefined, 1]);
  assert.equal(outputName(net, second), "ŷ");
});

test("only the final output is called ŷ; the inner neuron's output is its activation a", () => {
  const { net, first, second, port } = pair();
  connect(net, first, port);
  assert.deepEqual([outputName(net, first), outputName(net, second)], ["a", "ŷ"]);
});

test("the corner of the canvas names the prediction, the target, the error and the loss", () => {
  const net = createNetwork();
  addNeuron(net);
  net.target = 2;
  assert.deepEqual(networkValues(net).map(([name, value]) => `${name} = ${value}`),
    ["ŷ (prediction) = 1.5", "y (target) = 2.0", "error = −0.5", "loss = 0.25"]);
});

test("the reference box calls a neuron's output a", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  assert.match(page, /<tspan class="nn-yhat">a<\/tspan> = f\(S\)/);
  assert.match(page, /x="596" y="130">a<\/text>/);
  assert.equal([...page.matchAll(/<dd><span class="nn-yhat">a<\/span> = /g)].length, 4);
  assert.match(page, /and y belong to the whole network, not to one neuron\./);
});

test("the step function gives 1 above zero and 0 otherwise", () => {
  const out = (bias) => {
    const net = neuron([[0, 0]], bias, "step");
    return evaluate(net, net.nodes[0]).yHat;
  };
  assert.deepEqual([out(0.1), out(0), out(-3)], [1, 0, 0]);
});

test("the step function works for both neurons of a chain", () => {
  const { net, first, second, port } = pair();
  connect(net, first, port);
  first.activation = second.activation = "step";
  assert.deepEqual(lines(net), [
    "S₁ = 1.5 · 2.0 + (−0.5) · 1.0 − 1.0 = 1.5",
    "a = step(1.5) = 1.0",
    "S₂ = 1.5 · 2.0 + (−0.5) · 1.0 − 1.0 = 1.5",
    "ŷ = step(1.5) = 1.0",
    "error = ŷ − y = 1.0 − 1.0 = 0.0",
    "loss = (ŷ − y)² = 0.0² = 0.0",
  ]);
});

test("the drawn body of the reference model is named neuron (unit)", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  assert.match(page, />neuron \(unit\)<\/text>/);
  assert.match(page, /“Neuron” and “unit” are synonyms\./);
});

test("every listed activation function has a small graph, and the box says it adds nonlinearity", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  const graphed = [...page.matchAll(/<dt>([^<]+)<svg class="nn-curve"/g)].map((m) => m[1]);
  assert.deepEqual(graphed, ["None", "ReLU", "Sigmoid", "Step *"]);
  assert.match(page, /The activation function adds nonlinearity \(another name for it\)/);
});

test("the box says what a chain without activations and a single neuron amount to", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  assert.match(page, /collapses into one straight line\./);
  assert.match(page, /a line with one input, a plane with two, a hyperplane with more\./);
});

test("the page has a Designer tab, open by default, and a Theory tab", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  const tabs = [...page.matchAll(/role="tab" id="[^"]+" aria-controls="([^"]+)" aria-selected="(\w+)">([^<]+)</g)].map((m) => m.slice(1));
  assert.deepEqual(tabs, [["nn-designer", "true", "Designer"], ["nn-theory", "false", "Theory"]]);
  assert.match(page, /<div id="nn-theory"[^>]* hidden>/);
  assert.doesNotMatch(page.match(/<div id="nn-designer"[^>]*>/)[0], /hidden/);
});

test("clicking a tab shows its panel and hides the other", () => {
  const panels = { "nn-designer": { hidden: false }, "nn-theory": { hidden: true } };
  const tabs = Object.keys(panels).map((id) => {
    const attributes = { "aria-controls": id };
    const tab = {
      getAttribute: (name) => attributes[name],
      setAttribute: (name, value) => (attributes[name] = value),
      addEventListener: (_, listener) => (tab.click = listener),
    };
    return tab;
  });
  globalThis.document = { getElementById: (id) => panels[id] };
  try {
    mountTabs({ querySelectorAll: () => tabs });
    tabs[1].click();
    assert.deepEqual([panels["nn-designer"].hidden, panels["nn-theory"].hidden], [true, false]);
    assert.equal(tabs[1].getAttribute("aria-selected"), "true");
    tabs[0].click();
    assert.deepEqual([panels["nn-designer"].hidden, panels["nn-theory"].hidden], [false, true]);
    assert.equal(tabs[1].getAttribute("aria-selected"), "false");
  } finally {
    delete globalThis.document;
  }
});

test("the theory is a list of sections numbered by CSS", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  const theory = page.slice(page.indexOf('<div id="nn-theory"'), page.indexOf("<script"));
  assert.deepEqual([...theory.matchAll(/<section>\s*<h2>([^<]+)<\/h2>/g)].map((m) => m[1]), ["Function", "Linear dependency", "Approximation", "Neuron"]);
  const css = readFileSync(new URL("../web/assets/nn-designer.css", import.meta.url), "utf8");
  assert.match(css, /counter-increment: nn-section/);
  assert.match(css, /content: counter\(nn-section\)/);
});

test("the theory points say one output per input, equal steps, and approximation in text only", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  const theory = page.slice(page.indexOf('<div id="nn-theory"'), page.indexOf("<script"));
  assert.match(theory, /Each input gets exactly one output\./);
  assert.match(theory, /<h2>Linear dependency<\/h2>\s*<p>The simplest relationship is the linear one: equal steps in x give equal steps in y\.<\/p>\s*<\/section>/);
  assert.match(theory, /<section>\s*<h2>Approximation<\/h2>\s*<p>On a finite interval, any continuous function \(curve\) can be approximated as closely as you like by a chain of straight segments, a polygonal chain\.<\/p>\s*<\/section>/);
  assert.match(theory, /<section>\s*<h2>Neuron<\/h2>\s*<p>A neuron with one input is a composition of a linear function \(a straight line on a plane\) and a function that adds nonlinearity\. That second function is called the neuron's activation function\.<\/p>\s*<\/section>\s*<\/div>/);
});

// Two ReLU neurons in series with one input each: w1 = 1, b1 = 0, w2 = −1, b2 = 2.
function series() {
  const net = createNetwork();
  const [first, second] = [addNeuron(net), addNeuron(net)];
  for (const node of [first, second]) removeInput(node);
  connect(net, first, inputs(second)[0]);
  Object.assign(inputs(first)[0], { value: 1, weight: 1 });
  first.bias = 0;
  inputs(second)[0].weight = -1;
  second.bias = 2;
  return { net, first, second };
}
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);

test("the graph of a neuron is its output against its input, the network's is ŷ against x", () => {
  const { net, first, second } = series();
  const one = neuronGraph(net, first);
  const two = neuronGraph(net, second);
  const whole = networkGraph(net, first);
  assert.deepEqual([one.xName, one.yName, two.xName, two.yName, whole.xName, whole.yName], ["x₁", "a", "a", "ŷ", "x₁", "ŷ"]);
  assert.deepEqual([one.points[0][0], one.points.at(-1)[0]], [-GRAPH_LIMIT, GRAPH_LIMIT]);
  for (const [x, y] of one.points) near(y, Math.max(0, x));
  for (const [x, y] of two.points) near(y, Math.max(0, 2 - x));
  for (const [x, y] of whole.points) near(y, Math.max(0, 2 - Math.max(0, x)));
  assert.deepEqual([one.dot, two.dot, whole.dot], [[1, 1], [1, 1], [1, 1]]);
  // Probing changes nothing.
  assert.equal(inputs(first)[0].value, 1);
  assert.equal(evaluate(net, second).yHat, 1);
  second.bias = 3;
  near(networkGraph(net, first).points[0][1], 3);
});

test("the network graph marks where the selected neuron is at work and where it bends", () => {
  const { net, first, second } = series();
  const ofFirst = networkGraph(net, first);
  assert.equal(ofFirst.marks.length, 1);
  near(ofFirst.marks[0][0], 0);
  assert.equal(ofFirst.active.length, 1);
  near(ofFirst.active[0][0][0], 0);
  near(ofFirst.active[0].at(-1)[0], 5);
  const ofSecond = networkGraph(net, second);
  near(ofSecond.marks[0][0], 2);
  near(ofSecond.active[0][0][0], -5);
  near(ofSecond.active[0].at(-1)[0], 2);
  assert.match(ofSecond.note, /bend/);
  second.activation = "step";
  assert.match(networkGraph(net, second).note, /jump/);
  second.activation = "sigmoid";
  const sigmoid = networkGraph(net, second);
  assert.deepEqual([sigmoid.active, sigmoid.marks.length], [[], 1]);
  near(sigmoid.marks[0][1], 0.5);
  second.activation = "none";
  const none = networkGraph(net, second);
  assert.deepEqual([none.active, none.marks], [[], []]);
});

test("with several inputs the graph runs against the first and holds the others", () => {
  const net = createNetwork();
  const node = addNeuron(net);
  const graph = neuronGraph(net, node);
  assert.equal(graph.held, true);
  // 1.5·x − 0.5·1 − 1, through ReLU.
  for (const [x, y] of graph.points) near(y, Math.max(0, 1.5 * x - 1.5));
  assert.deepEqual(networkGraph(net, node).points, graph.points);
  removeInput(node);
  assert.equal(neuronGraph(net, node).held, false);
  const other = addNeuron(net);
  assert.match(networkGraph(net, node).note, /not connected/);
  assert.equal(networkGraph(net, other).held, true);
});

test("the side panel has the two graphs, labelled", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  const figures = [...page.matchAll(/<figure data-graph="(\w+)">\s*<figcaption>([^<]+)</g)].map((m) => m.slice(1));
  assert.deepEqual(figures, [["neuron", "Selected neuron"], ["network", "Network"]]);
});
