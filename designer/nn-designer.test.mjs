import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  addInput as addBareInput, addNeuron as addBareNeuron, connect as connectBare, wireOutput, unwireOutput, createNetwork, createNode, disconnect, evaluate, finalNode, format, formula, formulaGroups, sides, inputs,
  inputValue, moveNode, networkValues, nodeSize, outcome, outputName, parameters, removeInput, removeNeuron,
  MAX_INPUTS, MAX_NEURONS, TAIL_LENGTH, NODE_LEFT, OUTPUT_ROOM, serialize, restore, addRow, removeRow, currentRow, linkAll, unlinkAll, toggleLink, mountTabs, neuronGraph, GRAPH_LIMIT,
  patch,
  feed,
  outputPath,
  addOutput, removeOutput, outputs, outputOutcome, MAX_OUTPUTS,
  dataBlock,
  clampView, zoomView, HOME_VIEW, MIN_HALF, MAX_HALF, MAX_PAN,
  nextCell, parseCell, DATA_LIMIT, tuned, scaleLabel, part, place, readPrefs, variables, THEMES, labelOf, setLabel, MAX_LABEL, nameOf, MAX_NAME, NAME_ROOM, arrange, fit, layoutWidth, overlapping, settle,
} from "../web/assets/nn-designer.js";

// Nothing is linked by default. Most tests want a working network: every x linked, and ŷ taken from
// the last neuron added or the last one fed.
function addNeuron(net) {
  const node = addBareNeuron(net);
  if (node) {
    for (const port of inputs(node)) delete port.cut;
    wireOutput(net, node);
  }
  return node;
}
function addInput(net) {
  addBareInput(net);
  for (const node of net.nodes) delete inputs(node).at(-1).cut;
}
function connect(net, source, port) {
  const problem = connectBare(net, source, port);
  if (!problem) wireOutput(net, net.nodes.at(-1));
  return problem;
}

test("a new neuron has two inputs on the left edge and one output on the right edge", () => {
  const node = createNode("a", 10, 20);
  assert.deepEqual(node.ports.map((p) => [p.kind, p.x]), [["in", 0], ["in", 0], ["out", nodeSize(node).width]]);
});

test("inputs can be added and removed, between one and ten, for the data and every neuron", () => {
  const net = createNetwork();
  const node = addNeuron(net);
  for (let i = 0; i < 20; i++) addInput(net);
  assert.equal(inputs(node).length, MAX_INPUTS);
  assert.ok(net.data.rows.every((row) => row.x.length === MAX_INPUTS));
  assert.deepEqual(parameters(net, node).map((p) => p.label).slice(-3), ["w₁₀", "y", "b"]);
  for (let i = 0; i < 20; i++) removeInput(net);
  assert.deepEqual(inputs(node).map((p) => [p.column, p.weight, p.y]), [[0, 1.5, nodeSize(node).height / 2]]);
  assert.ok(net.data.rows.every((row) => row.x.length === 1));
  assert.equal(node.ports.at(-1).kind, "out");
});

test("the box stays small and grows with the number of inputs", () => {
  const net = createNetwork();
  const node = addNeuron(net);
  assert.deepEqual(nodeSize(node), { width: 130, height: 96 });
  for (let i = 0; i < 20; i++) addInput(net);
  assert.deepEqual(nodeSize(node), { width: 242, height: 242 });
  assert.equal(node.ports.at(-1).x, 242);
});

test("weights and bias are the learned parameters", () => {
  assert.deepEqual(parameters(createNetwork(), createNode("a", 0, 0)).filter((p) => p.learned).map((p) => p.label), ["w₁", "w₂", "b"]);
});

test("a moved node stays inside the canvas, lines included", () => {
  const node = createNode("a", 0, 0);
  moveNode(node, 900, 900, 800, 400);
  assert.equal(node.x, 800 - nodeSize(node).width - OUTPUT_ROOM);
  moveNode(node, -500, 900, 800, 400);
  assert.deepEqual([node.x, node.y], [NODE_LEFT, 400 - nodeSize(node).height - TAIL_LENGTH - 2]);
  moveNode(node, 200, 40, 800, 400);
  assert.deepEqual([node.x, node.y], [200, 40]);
});

const neuron = (pairs, bias, activation = "none") => {
  const net = createNetwork();
  const node = addNeuron(net);
  while (inputs(node).length > pairs.length) removeInput(net);
  while (inputs(node).length < pairs.length) addInput(net);
  inputs(node).forEach((port, i) => {
    port.weight = pairs[i][0];
    currentRow(net).x[i] = pairs[i][1];
  });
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
    "h = a[S] = S = 1.5",
    "ŷ = h = 1.5",
    "error = ŷ − y = 1.5 − 1.0 = 0.5",
    "loss = (ŷ − y)² = 0.5² = 0.25",
  ]);
  assert.deepEqual(lines(neuron([[1.5, -2]], 0.5, "relu")), [
    "S = 1.5 · (−2.0) + 0.5 = −2.5",
    "h = a[S] = max(0, −2.5) = 0.0",
    "ŷ = h = 0.0",
    "error = ŷ − y = 0.0 − 1.0 = −1.0",
    "loss = (ŷ − y)² = (−1.0)² = 1.0",
  ]);
  assert.deepEqual(lines(neuron([[1.5, 2]], -1, "sigmoid")).slice(1), [
    "h = a[S] = 1 / (1 + e^(−2.0)) ≈ 0.881",
    "ŷ = h ≈ 0.881",
    "error = ŷ − y ≈ 0.881 − 1.0 = −0.119",
    "loss = (ŷ − y)² ≈ (−0.119)² = 0.0142",
  ]);
});

test("the formula marks the weights and the bias", () => {
  const marked = formula(neuron([[1.5, 2], [-0.5, 1]], -1))[0].filter((piece) => piece.kind);
  assert.deepEqual(marked.filter((piece) => piece.kind !== "xy"), [{ text: "1.5", kind: "w" }, { text: "(−0.5)", kind: "w" }, { text: "− 1.0", kind: "b" }]);
});

test("numbers use a real minus sign and never show a negative zero", () => {
  assert.deepEqual([format(-1.25), format(3.4499999999999997), format(-0.0001)], ["−1.25", "3.45", "0.0"]);
});

test("the neuron popup has metadata, hyperparameters and parameters; the data is left to its table", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  const groups = page.split("<fieldset").slice(1);
  assert.deepEqual(groups.map((g) => g.match(/<legend[^>]*>([^<]*)/)[1]), ["Metadata", "Hyperparameters", "Parameters"]);
  assert.deepEqual(groups.map((g) => ["nn-f", "nn-learned-rows"].filter((c) => g.includes(c))), [[], ["nn-f"], ["nn-learned-rows"]]);
  assert.doesNotMatch(page, /data-input|nn-data-rows/);
  assert.match(page, /<button type="button" id="nn-data-open">Data table<\/button>/);
});

test("a[·] is chosen from a dropdown that says what each choice does", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  const options = [...page.match(/<select id="nn-f">[\s\S]*?<\/select>/)[0].matchAll(/<option value="(\w+)">(.*)<\/option>/g)].map((m) => [m[1], m[2]]);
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
  assert.deepEqual([target.prop, Boolean(target.learned), currentRow(net).y[target.prop]], [0, false, 1]);
  currentRow(net).y = [-1];
  assert.equal(lines(net)[3], "error = ŷ − y = 1.5 − (−1.0) = 2.5");
});

test("the reference model shows y and ŷ for the whole network, with no arrow for the target", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  assert.match(page, />ŷ \(prediction\)<\/text>\s*<text [^>]*>y \(target\)<\/text>/);
  assert.doesNotMatch(page, /nn-dashed/);
});

test("data, weights, the bias and the prediction are each marked for their colour", () => {
  const net = createNetwork();
  addNeuron(net);
  const marked = formula(net).map((line) => line.filter((piece) => piece.kind).map((piece) => piece.kind));
  assert.deepEqual(marked, [["w", "xy", "w", "xy", "b"], ["yhat", "yhat"], ["yhat", "yhat", "yhat"], ["yhat", "xy", "yhat", "xy"], ["yhat", "xy"]]);
});

const pair = () => {
  const net = createNetwork();
  const [first, second] = [addNeuron(net), addNeuron(net)];
  return { net, first, second, port: inputs(second)[1] };
};

test("there are at most three neurons", () => {
  const { net } = pair();
  assert.equal(MAX_NEURONS, 3);
  assert.ok(addNeuron(net));
  assert.equal(addNeuron(net), null);
  assert.equal(net.nodes.length, 3);
});

test("a connected input takes the first neuron's result and keeps its own weight", () => {
  const { net, first, second, port } = pair();
  assert.equal(connect(net, first, port), null);
  assert.deepEqual([inputValue(net, port), port.weight, currentRow(net).x[1]], [1.5, -0.5, 1]);
  assert.equal(finalNode(net), second);
  assert.deepEqual(evaluate(net, second), { s: 1.25, yHat: 1.25 });
  disconnect(port);
  assert.equal(inputValue(net, port), 1);
});

test("an input takes one source, and links cannot make a loop", () => {
  const { net, first, second, port } = pair();
  assert.equal(connect(net, first, inputs(first)[0]), "A neuron cannot feed itself.");
  connect(net, first, inputs(second)[0]);
  connect(net, first, port);
  assert.deepEqual(inputs(second).map((p) => p.from), [first.id, first.id]);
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
    "h₁ = a[S₁] = max(0, 1.5) = 1.5",
    "S₂ = 1.5 · 2.0 + (−0.5) · 1.5 − 1.0 = 1.25",
    "h₂ = a[S₂] = max(0, 1.25) = 1.25",
    "ŷ = h₂ = 1.25",
    "error = ŷ − y = 1.25 − 1.0 = 0.25",
    "loss = (ŷ − y)² = 0.25² = 0.0625",
  ]);
});

test("removing the first neuron gives the input its own x back", () => {
  const { net, first, second, port } = pair();
  connect(net, first, port);
  removeNeuron(net, first);
  assert.deepEqual([net.nodes, port.from, inputValue(net, port)], [[second], undefined, 1]);
  assert.equal(outputName(net, second), "h");
});

test("every neuron's output is an h, numbered when there are two; ŷ is the last one's", () => {
  const { net, first, second, port } = pair();
  connect(net, first, port);
  assert.deepEqual([outputName(net, first), outputName(net, second)], ["h₁", "h₂"]);
  assert.equal(lines(net).at(-3), "ŷ = h₂ = 1.25");
});

test("the corner of the canvas names the prediction, the target, the error and the loss", () => {
  const net = createNetwork();
  addNeuron(net);
  currentRow(net).y = [2];
  assert.deepEqual(networkValues(net).map(([name, value]) => `${name} = ${value}`),
    ["ŷ (prediction) = 1.5", "y (target) = 2.0", "error = −0.5", "loss = 0.25"]);
});

test("the reference box calls a neuron's output h", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  assert.match(page, /<tspan class="nn-yhat">h<\/tspan> = a\[S\]/);
  assert.match(page, /x="596" y="130">h<\/text>/);
  assert.equal([...page.matchAll(/<dd><span class="nn-yhat">h<\/span> = /g)].length, 4);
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
    "h₁ = a[S₁] = step(1.5) = 1.0",
    "S₂ = 1.5 · 2.0 + (−0.5) · 1.0 − 1.0 = 1.5",
    "h₂ = a[S₂] = step(1.5) = 1.0",
    "ŷ = h₂ = 1.0",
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
  assert.deepEqual([...theory.matchAll(/<section>\s*<h2>([^<]+)<\/h2>/g)].map((m) => m[1]), ["Function", "Linear dependency", "Approximation", "Neuron", "Several outputs"]);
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
  assert.match(theory, /<section>\s*<h2>Neuron<\/h2>\s*<p>A neuron with one input is a composition of a linear function \(a straight line on a plane\) and a function that adds nonlinearity\. That second function is called the neuron's activation function, written a\[·\]; the neuron's output is h = a\[S\]\.<\/p>\s*<\/section>\s*<section>\s*<h2>Several outputs<\/h2>/);
});

// Two ReLU neurons in series with one input each: w1 = 1, b1 = 0, w2 = −1, b2 = 2.
function series() {
  const net = createNetwork();
  const [first, second] = [addNeuron(net), addNeuron(net)];
  removeInput(net);
  connect(net, first, inputs(second)[0]);
  currentRow(net).x[0] = 1;
  inputs(first)[0].weight = 1;
  first.bias = 0;
  inputs(second)[0].weight = -1;
  second.bias = 2;
  return { net, first, second };
}
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);

test("the graph of a neuron is its output against its input", () => {
  const { net, first, second } = series();
  const one = neuronGraph(net, first);
  const two = neuronGraph(net, second);
  assert.deepEqual([one.xName, one.yName, two.xName, two.yName], ["x₁", "h₁", "h₁", "h₂"]);
  assert.deepEqual([one.points[0][0], one.points.at(-1)[0]], [-GRAPH_LIMIT, GRAPH_LIMIT]);
  for (const [x, y] of one.points) near(y, Math.max(0, x));
  for (const [x, y] of two.points) near(y, Math.max(0, 2 - x));
  assert.deepEqual([one.dot, two.dot], [[1, 1], [1, 1]]);
  // Probing changes nothing.
  assert.equal(currentRow(net).x[0], 1);
  assert.equal(evaluate(net, second).yHat, 1);
});

test("with several inputs the graph runs against the first and holds the others", () => {
  const net = createNetwork();
  const node = addNeuron(net);
  const graph = neuronGraph(net, node);
  assert.equal(graph.held, true);
  // 1.5·x − 0.5·1 − 1, through ReLU.
  for (const [x, y] of graph.points) near(y, Math.max(0, 1.5 * x - 1.5));
  removeInput(net);
  assert.equal(neuronGraph(net, node).held, false);

});

test("the popup has the neuron's graph, named for screen readers only, and the side panel the network's", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  const figures = [...page.matchAll(/<figure data-graph="(\w+)">\s*<figcaption>([^<]+)</g)].map((m) => m.slice(1));
  assert.deepEqual(figures, [["network", "Network"]]);
  assert.match(page, /<figure data-graph="neuron">\s*<svg [^>]*aria-label="Output of the selected neuron/);
  const panel = page.slice(page.indexOf('<div id="nn-panel"'));
  assert.doesNotMatch(panel, /data-graph="neuron"/);
  assert.match(panel, /data-graph="network"/);
});

test("a selected row feeds its x into the network and its y is compared with ŷ", () => {
  const net = createNetwork();
  addNeuron(net);
  net.data.row = 1;
  // 1.5·1 − 0.5·3 − 1 through ReLU, against y = 0.
  assert.deepEqual(outcome(net), { yHat: 0, error: 0, loss: 0 });
  assert.equal(lines(net)[0], "S = 1.5 · 1.0 + (−0.5) · 3.0 − 1.0 = −1.0");
});

test("rows are added as a copy of the selected one, and at least one remains", () => {
  const net = createNetwork();
  addRow(net);
  assert.deepEqual([net.data.rows.length, net.data.row, currentRow(net)], [4, 1, net.data.rows[0]]);
  currentRow(net).x[0] = 9;
  assert.equal(net.data.rows[0].x[0], 2);
  for (let i = 0; i < 9; i++) removeRow(net);
  assert.deepEqual([net.data.rows.length, net.data.row], [1, 0]);
});

test("an input without a link is 0, and its weight is kept for later", () => {
  const net = createNetwork();
  const port = inputs(addNeuron(net))[0];
  toggleLink(port);
  assert.deepEqual([evaluate(net, net.nodes[0]).s, port.weight], [-1.5, 1.5]);
  assert.equal(lines(net)[0], "S = 1.5 · 0.0 + (−0.5) · 1.0 − 1.0 = −1.5");
  assert.equal(inputValue(net, port), 0);
  assert.equal(currentRow(net).x[0], 2);
  toggleLink(port);
  assert.equal(evaluate(net, net.nodes[0]).s, 1.5);
});

test("all data links can be removed and restored; the link between neurons stays", () => {
  const { net, first, second, port } = pair();
  connect(net, first, port);
  unlinkAll(net);
  assert.deepEqual([evaluate(net, first).s, evaluate(net, second).s], [-1, -1]);
  assert.deepEqual([port.from, port.cut], [first.id, undefined]);
  linkAll(net);
  assert.equal(evaluate(net, second).s, 1.25);
});

test("the page has the two link buttons and the data table", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  assert.match(page, />Connect all<\/button>/);
  assert.match(page, />Remove input links<\/button>/);
  assert.match(page, /<div id="nn-table" class="nn-table" hidden>/);
});

test("the whole state survives being saved and restored", () => {
  const { net, first, second, port } = pair();
  addInput(net);
  addRow(net);
  currentRow(net).x[2] = -3;
  connect(net, first, port);
  toggleLink(inputs(first)[0]);
  Object.assign(second, { bias: 2, activation: "sigmoid", x: 300, y: 40 });
  const again = restore(JSON.stringify(serialize(net)));
  assert.deepEqual(serialize(again), serialize(net));
  assert.deepEqual(outcome(again), outcome(net));
  assert.equal(again.nodes.length, 2);
});

test("missing, old or corrupt stored data is ignored", () => {
  const good = serialize(pair().net);
  const bad = [null, "", "{", "null", "[]", "{}", { ...good, version: 0 }, { ...good, data: { rows: [], row: 0 } },
    { ...good, data: { ...good.data, row: 7 } }, { ...good, nodes: [...good.nodes, good.nodes[0], good.nodes[0]] },
    { ...good, nodes: [{ ...good.nodes[0], activation: "toString" }] }, { ...good, nodes: [{ ...good.nodes[0], inputs: [] }] }];
  for (const value of bad) assert.equal(restore(typeof value === "object" && value ? JSON.stringify(value) : value), null);
});

test("the page has a Reset button", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  assert.match(page, /<button type="button" id="nn-reset">Reset<\/button>/);
});

test("the reference box is collapsed by default", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  assert.match(page, /<details class="nn-info">\s*<summary>Model of a neuron<\/summary>/);
});

test("by default nothing is linked: no input links, no output wire, no prediction", () => {
  const net = createNetwork();
  const node = addBareNeuron(net);
  addBareInput(net);
  assert.ok(inputs(node).every((p) => p.cut));
  assert.equal(evaluate(net, node).s, -1);
  assert.deepEqual(outcome(net), { yHat: null, error: null, loss: null });
  assert.deepEqual(networkValues(net).map(([, value]) => value), ["—", "1.0", "—", "—"]);
  assert.equal(lines(net).length, 2);
  assert.doesNotMatch(lines(net).join(), /—|ŷ|loss/);
});

test("an output is wired to ŷ by hand, and unwired again", () => {
  const net = createNetwork();
  const [first, second] = [addBareNeuron(net), addBareNeuron(net)];
  wireOutput(net, first);
  assert.equal(finalNode(net), first);
  wireOutput(net, second);
  assert.equal(finalNode(net), second);
  unwireOutput(net);
  assert.equal(finalNode(net), undefined);
  wireOutput(net, first);
  removeNeuron(net, first);
  assert.deepEqual(net.wired, [null]);
});

test("a state saved before the output wire was stored keeps its links", () => {
  const { net, first, second, port } = pair();
  connect(net, first, port);
  const { output, ...old } = serialize(net);
  const again = restore(JSON.stringify(old));
  assert.equal(finalNode(again).id, again.nodes[1].id);
  assert.deepEqual(outcome(again), outcome(net));
  unwireOutput(net);
  assert.equal(finalNode(restore(JSON.stringify(serialize(net)))), undefined);
  assert.equal(restore(JSON.stringify({ ...serialize(net), output: 5 })), null);
});

// Two ten-input neurons saved on the same spot.
const crowded = () => {
  const { net, first, second } = pair();
  for (let i = 0; i < 20; i++) addInput(net);
  for (const node of [first, second]) Object.assign(node, { x: 300, y: 80 });
  return { net, first, second };
};
const right = (node) => node.x + nodeSize(node).width;

test("neurons never overlap, whatever the canvas width, the x and output columns included", () => {
  for (const canvas of [490, 877, 1377]) {
    const { net, first, second } = crowded();
    const { world, scale } = fit(net, canvas);
    settle(net, world, 400 / scale);
    assert.ok(!overlapping(first, second), `at ${canvas}`);
    for (const node of net.nodes) assert.ok(node.x >= NODE_LEFT && right(node) <= world - OUTPUT_ROOM);
    assert.ok(Math.abs(scale * world - canvas) < 1e-9);
  }
});

test("a drawing that fits is not scaled, and one that does not is", () => {
  const { net } = crowded();
  assert.equal(fit(net, 1377).scale, 1);
  assert.equal(fit(net, 490).world, layoutWidth(net));
});

test("places that do not overlap are kept, and a linked pair stands in the order of the chain", () => {
  const { net, first, second } = crowded();
  Object.assign(first, { x: NODE_LEFT, y: 10 });
  Object.assign(second, { x: 700, y: 20 });
  settle(net, 1400, 500);
  assert.deepEqual([first.x, second.x], [NODE_LEFT, 700]);
  connect(net, second, inputs(first)[0]);
  arrange(net, 1400, 500);
  assert.ok(right(second) < first.x);
});

test("the data table is closed by an X labelled Close", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  assert.match(page, /data-table="close" aria-label="Close" title="Close">×<\/button>/);
});

test("Tab, Enter and the arrows move between cells as in a spreadsheet", () => {
  const move = (key, at, shift = false) => nextCell(key, shift, at, 3, 3);
  assert.deepEqual([move("Tab", [0, 2]), move("Tab", [1, 0], true)], [[1, 0], [0, 2]]);
  assert.deepEqual([move("Tab", [2, 2]), move("Tab", [0, 0], true)], [null, null]);
  assert.deepEqual([move("Enter", [0, 1]), move("Enter", [2, 1]), move("Enter", [1, 1], true)], [[1, 1], [2, 1], [0, 1]]);
  assert.deepEqual([move("ArrowUp", [0, 1]), move("ArrowLeft", [1, 0]), move("ArrowDown", [1, 1]), move("ArrowRight", [1, 1])],
    [[-1, 1], [1, -1], [2, 1], [1, 2]]);
  assert.equal(move("a", [0, 0]), null);
});

test("a cell takes a comma or a minus sign, keeps the limit and waits for a whole number", () => {
  assert.deepEqual(["1,5", "−2", "9", "-9", "", "-", "a"].map((text) => parseCell(text, 5)), [1.5, -2, 5, -5, null, null, null]);
});

test("any input column can be removed; the others keep their weights and links", () => {
  const net = createNetwork();
  const node = addNeuron(net);
  addInput(net);
  currentRow(net).x[2] = 3;
  inputs(node)[2].weight = 2;
  toggleLink(inputs(node)[1]);
  removeInput(net, 0);
  assert.deepEqual(currentRow(net).x, [1, 3]);
  assert.deepEqual(inputs(node).map((p) => [p.column, p.id, p.weight, Boolean(p.cut)]), [[0, "node1-in1", -0.5, true], [1, "node1-in2", 2, false]]);
});

test("removing a row above the selected one keeps the same example selected", () => {
  const net = createNetwork();
  net.data.row = 2;
  const selected = currentRow(net);
  removeRow(net, 0);
  assert.equal(currentRow(net), selected);
  removeRow(net, 1);
  assert.deepEqual([net.data.rows.length, net.data.row], [1, 0]);
});

test("the data window has no row or column buttons of its own in the page", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  assert.deepEqual([...page.matchAll(/data-table="([\w-]+)"/g)].map((m) => m[1]), ["close"]);
});

test("a column can be given a label; it goes with its column and is kept", () => {
  const net = createNetwork();
  setLabel(net, 0, "  price  ");
  setLabel(net, 1, "distance");
  setLabel(net, 2, "a".repeat(50));
  assert.deepEqual([labelOf(net, 0), labelOf(net, 1), labelOf(net, 2).length], ["price", "distance", MAX_LABEL]);
  addInput(net);
  assert.deepEqual([labelOf(net, 2), labelOf(net, 3).length], ["", MAX_LABEL]);
  removeInput(net, 0);
  assert.deepEqual(net.data.labels.x, ["distance", ""]);
  assert.deepEqual(restore(JSON.stringify(serialize(net))).data.labels, net.data.labels);
  setLabel(net, 0, "  ");
  assert.equal(labelOf(net, 0), "");
  assert.deepEqual(createNetwork().data.labels, { x: ["", ""], y: [""] });
});

test("a state without labels, or with unreadable ones, loads with them empty", () => {
  const saved = serialize(createNetwork());
  for (const labels of [undefined, null, 7, { x: [1, {}], y: [] }]) {
    const net = restore(JSON.stringify({ ...saved, data: { ...saved.data, labels } }));
    assert.deepEqual(net.data.labels, { x: ["", ""], y: [""] });
  }
});

test("a neuron is named by its place unless given a name, which is kept", () => {
  const { net, first, second } = pair();
  assert.deepEqual([nameOf(net, first), nameOf(net, second)], ["neuron 1", "neuron 2"]);
  second.name = "output";
  const again = restore(JSON.stringify(serialize(net)));
  assert.deepEqual(again.nodes.map((n) => nameOf(again, n)), ["neuron 1", "output"]);
  const saved = serialize(net);
  saved.nodes[0].name = "n".repeat(50);
  assert.equal(restore(JSON.stringify(saved)).nodes[0].name.length, MAX_NAME);
});

test("there is room above a neuron for its name", () => {
  const node = createNode("a", 0, 0);
  moveNode(node, 200, -50, 800, 400);
  assert.equal(node.y, NAME_ROOM);
});

test("the neuron's settings are in its popup, not in the side panel", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  const popup = page.slice(page.indexOf('<div id="nn-neuron"'), page.indexOf('<div id="nn-table"'));
  assert.match(popup, /data-neuron="close" aria-label="Close"/);
  assert.match(popup, /id="nn-name"[^>]* readonly[\s\S]*data-neuron="rename" aria-label="Edit name"/);
  assert.match(popup, /id="nn-name"[\s\S]*The activation function a\[·\][\s\S]*id="nn-f"[\s\S]*class="nn-learned-rows"/);
  assert.doesNotMatch(page.slice(page.indexOf('<div id="nn-panel"')), /id="nn-f"|nn-learned-rows/);
});

test("an input added between two columns moves the later values, weights, links and labels on", () => {
  const net = createNetwork();
  const node = addBareNeuron(net);
  delete inputs(node)[1].cut;
  setLabel(net, 0, "price");
  setLabel(net, 1, "distance");
  addBareInput(net, 1);
  assert.deepEqual(net.data.rows[0].x, [2, 1, 1]);
  assert.deepEqual(net.data.labels.x, ["price", "", "distance"]);
  assert.deepEqual(inputs(node).map((p) => [p.column, p.id, p.weight, Boolean(p.cut)]),
    [[0, `${node.id}-in1`, 1.5, true], [1, `${node.id}-in2`, 0.5, true], [2, `${node.id}-in3`, -0.5, false]]);
  for (let i = 0; i < 20; i++) addBareInput(net, 0);
  assert.equal(inputs(node).length, MAX_INPUTS);
});

test("the neuron's graph shows what its second input, or another one, does", () => {
  const net = createNetwork();
  const node = addNeuron(net);
  node.activation = "none";
  // h = 1.5·x₁ − 0.5·x₂ − 1, with x₂ = 1.
  const graph = neuronGraph(net, node);
  near(graph.zero.at(-1)[1], 1.5 * 5 - 1);
  near(graph.points.at(-1)[1], 1.5 * 5 - 1.5);
  near(graph.shift.to[1] - graph.shift.from[1], -0.5);
  assert.equal(graph.shift.label, "w₂·x₂ = −0.5");
  node.activation = "relu";
  assert.match(neuronGraph(net, node).shift.label, /^Δh = /);
  assert.match(neuronGraph(net, node).note, /w₂·x₂ = −0\.5, added to S/);
  addInput(net);
  assert.match(neuronGraph(net, node, 2).legend[1][1], /x₃ = 0/);
  assert.match(neuronGraph(net, node).note, /Point at a weight/);
  inputs(node)[1].cut = true;
  const apart = neuronGraph(net, node);
  assert.deepEqual([apart.zero, apart.shift], [undefined, undefined]);
  assert.match(apart.note, /not connected/);
  removeInput(net);
  removeInput(net);
  assert.equal(neuronGraph(net, node).legend, undefined);
});

test("the data rows are marked on the neuron graph's axis while its first input takes a column", () => {
  const net = createNetwork();
  const node = addNeuron(net);
  net.data.row = 1;
  assert.deepEqual(neuronGraph(net, node).rows.map((r) => [r.row, r.x, r.selected]), [[0, 2, false], [1, 1, true], [2, -1, false]]);
  inputs(node)[0].cut = true;
  assert.equal(neuronGraph(net, node).rows, undefined);
});

test("the popup's gear is the drawing's own outline gear, not a character", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  const script = readFileSync(new URL("../web/assets/nn-designer.js", import.meta.url), "utf8");
  const shape = script.match(/const GEAR = "([^"]+)";/)[1];
  assert.ok(page.includes(`<path d="${shape}"/>`));
  assert.doesNotMatch(page + script, /⚙/);
});

test("a neuron fed by another has each row's h marked on its axis", () => {
  const { net, first, second } = series();
  first.activation = "none";
  net.data.row = 1;
  const rows = neuronGraph(net, second).rows;
  const expected = net.data.rows.map((_, i) => evaluate({ ...net, data: { ...net.data, row: i } }, first).yHat);
  assert.deepEqual(rows.map((r) => [r.row, r.x]), expected.map((a, i) => [i, a]).filter(([, a]) => Math.abs(a) <= GRAPH_LIMIT));
  assert.deepEqual(rows.filter((r) => r.selected).map((r) => r.row), [1]);
});

test("a row or a column offers to be removed only once it is selected", () => {
  const css = readFileSync(new URL("../web/assets/nn-designer.css", import.meta.url), "utf8");
  assert.match(css, /th:not\(\.is-col\) \.nn-remove-column,\s*\.nn-table tbody tr:not\(\.is-row\) \.nn-remove-one \{ visibility: hidden; \}/);
  assert.doesNotMatch(css, /tr:hover \.nn-remove-one/);
});

test("patching an element writes only what differs", () => {
  const writes = [];
  const node = (nodeName, attributes, ...childNodes) => ({
    nodeName,
    childNodes,
    get attributes() { return Object.entries(attributes).map(([name, value]) => ({ name, value })); },
    hasAttribute: (name) => name in attributes,
    getAttribute: (name) => attributes[name],
    setAttribute: (name, value) => { writes.push(`${name}=${value}`); attributes[name] = value; },
    removeAttribute: (name) => { delete attributes[name]; },
    remove() {},
  });
  const words = (data) => ({ nodeName: "#text", nodeType: 3, data });
  const shown = words("1");
  const parent = node("svg", {}, node("path", { d: "M0" }), node("line", { x: "1", y: "2" }), node("p", {}, shown));
  const [path] = parent.childNodes;
  patch(parent, node("path", { d: "M0" }), node("line", { x: "3" }), node("p", {}, "2"));
  assert.equal(parent.childNodes[0], path);
  assert.deepEqual(writes, ["x=3"]);
  assert.equal(parent.childNodes[1].hasAttribute("y"), false);
  assert.equal(shown.data, "2");
});

test("over the x cells stand the gear and \"Training data\", under them the row count", () => {
  const node = (name, attributes = {}) => ({ name, attributes, children: [], setAttribute(key, value) { attributes[key] = value; }, append(...list) { this.children.push(...list); } });
  globalThis.document = { createElementNS: (_, name) => node(name) };
  try {
    const net = createNetwork();
    const block = dataBlock(net, 300);
    const [label, gear, title] = block.children;
    // The gear, then the words, over the cells.
    assert.deepEqual(title.children, ["training data"]);
    assert.ok(gear.children.find((child) => child.name === "circle").attributes.cx < title.attributes.x);
    const cells = block.children.slice(3).map((cell) => cell.children[0].attributes);
    const bottom = Math.max(...cells.map((cell) => cell.y + cell.height));
    assert.ok(label.attributes.y - 13 >= bottom);
    assert.ok(gear.children.find((child) => child.name === "circle").attributes.cy < cells[0].y);
    // Only the gear is a button: the cells are there to link from.
    assert.equal(block.attributes.role, undefined);
    assert.deepEqual([gear.attributes.role, gear.attributes.tabindex], ["button", 0]);
  } finally {
    delete globalThis.document;
  }
});

test("the neuron's graph zooms about a point and stays within its limits", () => {
  const near = zoomView(HOME_VIEW, 0.5, [4, 2]);
  assert.deepEqual(near, { x: 2, y: 1, half: 2.5 });
  assert.equal(zoomView(HOME_VIEW, 0.001, [0, 0]).half, MIN_HALF);
  assert.equal(zoomView(HOME_VIEW, 1000, [0, 0]).half, MAX_HALF);
  assert.deepEqual(clampView({ x: 900, y: -900, half: 5 }), { x: MAX_PAN, y: -MAX_PAN, half: 5 });
});

test("the neuron's graph is worked out for the range in sight", () => {
  const net = createNetwork();
  const node = addNeuron(net);
  const graph = neuronGraph(net, node, 1, { x: 20, y: 0, half: 10 });
  assert.deepEqual([graph.points[0][0], graph.points.at(-1)[0]], [10, 30]);
  assert.deepEqual(graph.rows ?? [], []);
});

const two = () => {
  const net = createNetwork();
  const first = addBareNeuron(net);
  const second = addBareNeuron(net);
  addOutput(net);
  linkAll(net);
  currentRow(net).y = [1, -1];
  return { net, first, second };
};

test("y columns are added and removed, between one and ten, with their targets and labels", () => {
  const net = createNetwork();
  for (let i = 0; i < 20; i++) addOutput(net);
  assert.equal(outputs(net), MAX_OUTPUTS);
  assert.ok(net.data.rows.every((row) => row.y.length === MAX_OUTPUTS));
  setLabel(net, 2 + 9, "last");
  setLabel(net, 2, "price");
  addOutput(net);
  removeOutput(net, 0);
  assert.equal(labelOf(net, 2 + 8), "last");
  for (let i = 0; i < 20; i++) removeOutput(net);
  assert.equal(outputs(net), 1);
  assert.deepEqual([net.wired, net.data.labels.y], [[null], [""]]);
});

test("each ŷ takes one neuron and each neuron gives one ŷ", () => {
  const { net, first, second } = two();
  wireOutput(net, first, 0);
  wireOutput(net, second, 1);
  assert.deepEqual(net.wired, [first.id, second.id]);
  wireOutput(net, first, 1);
  assert.deepEqual(net.wired, [null, first.id]);
  removeNeuron(net, first);
  assert.deepEqual(net.wired, [null, null]);
});

test("the loss adds up the squared errors of the wired outputs; an unwired one shows a dash", () => {
  const { net, first, second } = two();
  assert.equal(outcome(net).loss, null);
  wireOutput(net, second, 1);
  const own = evaluate(net, second).yHat;
  assert.equal(outcome(net).loss, (own + 1) ** 2);
  assert.doesNotMatch(lines(net).join(), /ŷ₁|error₁|—/);
  assert.ok(lines(net).some((l) => l.startsWith("ŷ₂ = ")));
  wireOutput(net, first, 0);
  const errors = [evaluate(net, first).yHat - 1, own + 1];
  assert.equal(outcome(net).loss, errors[0] ** 2 + errors[1] ** 2);
  assert.match(lines(net).at(-1), /^loss = \(ŷ₁ − y₁\)² \+ \(ŷ₂ − y₂\)² [=≈] /);
});

test("the loss changes with a weight as the chain rule over both outputs says", () => {
  const { net, first, second } = two();
  for (const node of [first, second]) node.activation = "sigmoid";
  wireOutput(net, first, 0);
  wireOutput(net, second, 1);
  connectBare(net, first, inputs(second)[0]);
  const port = inputs(first)[1];
  const slope = (node) => { const h = evaluate(net, node).yHat; return h * (1 - h); };
  const e1 = outputOutcome(net, 0).error;
  const e2 = outputOutcome(net, 1).error;
  const dh1 = slope(first) * inputValue(net, port);
  const expected = 2 * e1 * dh1 + 2 * e2 * slope(second) * inputs(second)[0].weight * dh1;
  const at = (w) => { port.weight = w; return outcome(net).loss; };
  const w = port.weight;
  const measured = (at(w + 1e-6) - at(w - 1e-6)) / 2e-6;
  assert.ok(Math.abs(measured - expected) < 1e-6, `${measured} ${expected}`);
});

test("several outputs survive a reload, and a state saved with one y still loads", () => {
  const { net, first, second } = two();
  wireOutput(net, second, 0);
  wireOutput(net, first, 1);
  assert.deepEqual(serialize(restore(JSON.stringify(serialize(net)))), serialize(net));
  const one = createNetwork();
  const node = addNeuron(one);
  const saved = serialize(one);
  const old = { ...saved, output: 0, data: { ...saved.data, rows: saved.data.rows.map(({ x, y }) => ({ x, y: y[0] })), labels: { x: ["", ""], y: "price" } } };
  const again = restore(JSON.stringify(old));
  assert.deepEqual(again.data.rows.map((row) => row.y), [[1], [0], [0]]);
  assert.deepEqual([again.data.labels.y, finalNode(again).activation], [["price"], node.activation]);
  assert.equal(restore(JSON.stringify({ ...saved, output: [0, 0] })), null);
});

test("an output wire goes over a neuron standing in its way", () => {
  const net = createNetwork();
  const first = addBareNeuron(net);
  const second = addBareNeuron(net);
  Object.assign(first, { x: 200, y: 100 });
  Object.assign(second, { x: 500, y: 100 });
  const end = { x: 900, y: 200 };
  assert.match(outputPath(net, first, end), /C[^C]* 72H638C/);
  assert.doesNotMatch(outputPath(net, second, end), /H/);
});

test("any x goes to any input, the same one to several, and it is kept", () => {
  const net = createNetwork();
  const first = addBareNeuron(net);
  const second = addBareNeuron(net);
  const [a, b] = inputs(second);
  connectBare(net, first, b);
  feed(a, 1);
  feed(inputs(first)[0], 1);
  assert.equal(inputValue(net, a), currentRow(net).x[1]);
  assert.equal(evaluate(net, second).s, a.weight * 1 + b.weight * evaluate(net, first).yHat + second.bias);
  assert.equal(neuronGraph(net, second).xName, "x₂");
  assert.deepEqual(serialize(restore(JSON.stringify(serialize(net)))), serialize(net));
  linkAll(net);
  assert.deepEqual([a.column, inputs(first)[1].column, b.from], [1, 1, first.id]);
  feed(b, 0);
  assert.equal(b.from, undefined);
  unlinkAll(net);
  assert.deepEqual([a.column, b.column], [0, 1]);
});

test("adding and removing columns keeps each input on its x", () => {
  const net = createNetwork();
  const node = addBareNeuron(net);
  const [a, b] = inputs(node);
  feed(a, 1);
  feed(b, 1);
  addBareInput(net, 0);
  assert.deepEqual([a.column, b.column, inputs(node)[0].column, inputs(node)[0].cut], [2, 2, 0, true]);
  removeInput(net, 2);
  assert.deepEqual(inputs(node).map((p) => [p.column, Boolean(p.cut)]), [[0, true], [1, true]]);
});

test("a graph moves every input of the neuron that takes its x", () => {
  const net = createNetwork();
  const node = addBareNeuron(net);
  const [a, b] = inputs(node);
  node.activation = "none";
  feed(a, 0);
  feed(b, 0);
  const graph = neuronGraph(net, node);
  const at = (x) => graph.points.find(([value]) => value === x)[1];
  assert.equal(at(1) - at(0), a.weight + b.weight);
  assert.equal(graph.held, false);
});

test("a state saved before inputs could take any x loads with each on its own", () => {
  const net = createNetwork();
  const node = addNeuron(net);
  const saved = serialize(net);
  for (const port of saved.nodes[0].inputs) delete port.column;
  assert.deepEqual(serialize(restore(JSON.stringify(saved))), serialize(net));
  saved.nodes[0].inputs[0].column = 9;
  assert.equal(restore(JSON.stringify(saved)), null);
  assert.equal(inputs(node).length, 2);
});

const three = () => {
  const net = createNetwork();
  const nodes = [addNeuron(net), addNeuron(net), addNeuron(net)];
  return { net, nodes };
};

test("three neurons go in series, never in a loop, and are numbered along the links", () => {
  const { net, nodes: [a, b, c] } = three();
  assert.equal(connect(net, c, inputs(b)[0]), null);
  assert.equal(connect(net, b, inputs(a)[0]), null);
  assert.deepEqual(net.nodes, [c, b, a]);
  assert.equal(connect(net, a, inputs(c)[0]), "That would make a loop.");
  assert.ok(lines(net)[0].startsWith("S₁ = "));
  assert.deepEqual(serialize(restore(JSON.stringify(serialize(net)))), serialize(net));
});

test("two neurons fan in to a third; a saved loop is refused", () => {
  const { net, nodes: [a, b, c] } = three();
  connect(net, a, inputs(c)[0]);
  connect(net, b, inputs(c)[1]);
  wireOutput(net, c);
  assert.equal(evaluate(net, c).s, inputs(c)[0].weight * evaluate(net, a).yHat + inputs(c)[1].weight * evaluate(net, b).yHat + c.bias);
  const saved = serialize(restore(JSON.stringify(serialize(net))));
  assert.deepEqual(saved, serialize(net));
  saved.nodes[0].inputs[0].from = 2;
  assert.equal(restore(JSON.stringify(saved)), null);
});

test("three neurons are set out without overlapping at any canvas width", () => {
  const { net } = three();
  for (let i = 0; i < 8; i++) addInput(net);
  for (const width of [1000, 1400, 1900]) {
    const { world } = fit(net, width);
    for (const node of net.nodes) Object.assign(node, { x: 300, y: 80 });
    settle(net, world, 800);
    net.nodes.forEach((a, i) => net.nodes.slice(i + 1).forEach((b) => assert.ok(!overlapping(a, b), `at ${width}`)));
  }
});

test("a wire bends round a neuron only when it would run behind it", () => {
  const net = createNetwork();
  const [first, second] = [addNeuron(net), addNeuron(net)];
  Object.assign(first, { x: 200, y: 60 });
  Object.assign(second, { x: 600, y: 420 });
  const end = { x: 1100, y: 130 };
  assert.doesNotMatch(outputPath(net, first, end), /H/);
  second.y = 60;
  assert.match(outputPath(net, first, end), /H/);
});

test("the network's plane can be moved back", () => {
  assert.match(readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8"), /data-graph="network">[\s\S]*?class="nn-home"/);
});

test("the table takes data far beyond the graph's first view", () => {
  assert.equal(DATA_LIMIT, 1000);
  assert.equal(parseCell("250", DATA_LIMIT), 250);
  assert.equal(parseCell("-7,5", DATA_LIMIT), -7.5);
  assert.equal(parseCell("5000", DATA_LIMIT), 1000);
});

test("a weight or the bias dragged on the drawing steps by 0.1 within the slider's range", () => {
  assert.equal(tuned(0.5, 3, 3), 0.8);
  assert.equal(tuned(0.5, -12, 3), -0.7);
  assert.equal(tuned(2.9, 40, 3), 3);
  assert.equal(tuned(-4, -40, 5), -5);
  assert.equal(tuned(1.234, 0, 3), 1.234);
});

test("the working comes in a group to a neuron and one for the outputs, each line cut at its =", () => {
  const net = createNetwork();
  const [a] = [addNeuron(net), addNeuron(net)];
  assert.deepEqual(formulaGroups(net).map((g) => g.length), [2, 2, 3]);
  unwireOutput(net, 0);
  assert.deepEqual(formulaGroups(net).map((g) => g.length), [2, 2]);
  for (const line of formula(net)) {
    const [left, right] = sides(line).map((side) => side.map((p) => p.text).join(""));
    assert.match(left, /^[Sh][₁₂]$/);
    assert.match(right, /^[=≈] /);
  }
  assert.ok(a);
});

test("the network graph has a button that enlarges it, after the graph itself", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  assert.match(page, /data-graph="network">[\s\S]*?<svg viewBox="0 0 180 180"[\s\S]*?class="nn-enlarge" aria-expanded="false"/);
});

test("a weight knob gets no dashed box, unlike a place to connect to", () => {
  const styles = readFileSync(new URL("../web/assets/nn-designer.css", import.meta.url), "utf8");
  assert.match(styles, /\.nn-tune rect\.nn-hit:hover \{ stroke: none; \}/);
});

test("the page says what violet and yellow mean", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  assert.match(page, /class="nn-colours"><span class="nn-xy">Violet<\/span>: given data \(x, y\)\. <span class="nn-yhat">Yellow<\/span>: computed by the network \(h, ŷ\)\./);
});

test("the scale under the network graph follows zoom and pan", () => {
  assert.equal(scaleLabel(HOME_VIEW), "×1.0, −5 … 5");
  assert.equal(scaleLabel({ x: 0, y: 0, half: 10 }), "×0.5, −10 … 10");
  assert.equal(scaleLabel({ x: 2, y: 0, half: 2.5 }), "×2.0, x −0.5 … 4.5, y −2.5 … 2.5");
});

test("the network graph's zoom and place are saved; older states and bad ones load without", () => {
  const net = createNetwork();
  addNeuron(net);
  assert.equal("view" in JSON.parse(JSON.stringify(serialize(net))), false);
  net.view = { x: 2, y: -1, half: 8 };
  const text = JSON.stringify(serialize(net));
  assert.deepEqual(restore(text).view, net.view);
  assert.equal(restore(JSON.stringify({ ...JSON.parse(text), view: { x: "a" } })).view, undefined);
  assert.equal(restore(JSON.stringify({ ...JSON.parse(text), view: { x: 0, y: 0, half: 999 } })).view.half, 50);
});

test("the gears of the data columns show only on the selected or focused column", () => {
  const node = (name, attributes = {}) => ({ name, attributes, children: [], setAttribute(key, value) { attributes[key] = value; }, append(...list) { this.children.push(...list); } });
  globalThis.document = { createElementNS: (_, name) => node(name) };
  try {
    const net = createNetwork();
    assert.doesNotMatch(dataBlock(net, 600).attributes.class, /is-selected/);
    assert.match(dataBlock(net, 600, null, "x").attributes.class, /is-selected/);
    assert.doesNotMatch(dataBlock(net, 600, null, "y").attributes.class, /is-selected/);
  } finally {
    delete globalThis.document;
  }
  const css = readFileSync(new URL("../web/assets/nn-designer.css", import.meta.url), "utf8");
  assert.match(css, /\.nn-data-block \.nn-gear \{ opacity: 0; pointer-events: none; \}/);
  assert.match(css, /\.nn-data-block\.is-selected \.nn-gear,\s*\.nn-data-block \.nn-gear:focus-visible \{ opacity: 1;/);
});

test("a neuron dropped against another moves aside alone; the other stays", () => {
  const net = createNetwork();
  const [first, second] = [addNeuron(net), addNeuron(net)];
  Object.assign(first, { x: 300, y: 200 });
  for (const [x, y] of [[300, 200], [380, 230], [240, 150]]) {
    Object.assign(second, { x, y });
    part(net, second, 1400, 700);
    assert.ok(!overlapping(first, second), `${x},${y}`);
    assert.deepEqual([first.x, first.y], [300, 200]);
    assert.ok(Math.hypot(second.x - x, second.y - y) < 320);
  }
  Object.assign(second, { x: 900, y: 80 });
  part(net, second, 1400, 700);
  assert.deepEqual([second.x, second.y], [900, 80]);
});

test("dragging the second neuron under the first never moves the first", () => {
  const net = createNetwork();
  const [first, second] = [addNeuron(net), addNeuron(net)];
  for (let y = 40; y <= 700; y += 20) {
    Object.assign(first, { x: 300, y: 200 });
    Object.assign(second, { x: 300, y });
    part(net, second, 1243, 700);
    settle(net, 1243, 700, false);
    assert.deepEqual([first.x, first.y], [300, 200], `dropped at ${y}`);
  }
  // Even with no room to part them.
  Object.assign(second, { x: 300, y: 200 });
  settle(net, 1243, 700, false);
  assert.deepEqual([first.x, first.y, second.x, second.y], [300, 200, 300, 200]);
});

test("an added neuron takes a free place and the others stay", () => {
  const net = createNetwork();
  const first = addNeuron(net);
  Object.assign(first, { x: 420, y: 250 });
  const second = addNeuron(net);
  place(net, second, 1243, 700);
  assert.deepEqual([first.x, first.y], [420, 250]);
  assert.ok(!overlapping(first, second));
});

test("the theme and the language of the theory are read back, and anything else is the first of each", () => {
  assert.deepEqual(readPrefs(JSON.stringify({ theme: "academic", lang: "ru" })), { theme: "academic", lang: "ru" });
  for (const bad of [null, "", "x", "{}", JSON.stringify({ theme: "dark", lang: "de" })]) {
    assert.deepEqual(readPrefs(bad), { theme: "original", lang: "en" });
  }
});

test("every theme is offered and styled, and the theory is written in both languages", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  const css = readFileSync(new URL("../web/assets/nn-designer.css", import.meta.url), "utf8");
  for (const theme of THEMES) assert.ok(page.includes(`<option value="${theme}">`));
  for (const theme of THEMES.slice(1)) assert.match(css, new RegExp(`:root\\[data-nn-theme="${theme}"\\] \\{[^}]*--nn-xy:[^}]*--nn-yhat:`));
  const theory = page.slice(page.indexOf('<div id="nn-theory"'), page.indexOf("<script"));
  assert.equal(theory.match(/<section class="nn-ru">/g).length, theory.match(/<section>/g).length);
});

test("variables are told apart from words and numbers", () => {
  const marked = (content) => variables(content, (part) => `<${part}>`).join("");
  assert.equal(marked("h₁ = a[S₁] = max(0, 1.5)"), "<h>₁ = <a>[<S>₁] = max(0, 1.5)");
  assert.equal(marked("loss = (ŷ − y)² + b"), "loss = (<ŷ> − <y>)² + <b>");
  assert.equal(marked("training data, Sigmoid, Step *"), "training data, Sigmoid, Step *");
});

test("in the Original theme the yellow text reads on either ground, and the lines stay bright", () => {
  const css = readFileSync(new URL("../web/assets/nn-designer.css", import.meta.url), "utf8");
  const site = readFileSync(new URL("../web/assets/style.css", import.meta.url), "utf8");
  const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  const grounds = [...site.matchAll(/--bg: (#\w{6});/g)].map((m) => m[1]);
  const texts = [...css.matchAll(/--nn-yhat: #fab215; --nn-yhat-text: (#\w{6});/g)].map((m) => m[1]);
  assert.deepEqual([grounds.length, texts.length], [2, 2]);
  texts.forEach((text, i) => {
    const [low, high] = [light(text), light(grounds[i])].sort((a, b) => a - b);
    assert.ok((high + 0.05) / (low + 0.05) >= 4.5, `${text} on ${grounds[i]}`);
  });
});

test("the Professional theme stands on navy, and its colours read on it", () => {
  const css = readFileSync(new URL("../web/assets/nn-designer.css", import.meta.url), "utf8");
  const theme = css.match(/:root\[data-nn-theme="professional"\] \{[^}]*\}/)[0];
  const colour = (name) => theme.match(new RegExp(`--${name}: (#\\w{6});`))[1];
  const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const light = (hex) => channels(hex).map((c) => c / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  const [red, green, blue] = channels(colour("bg"));
  assert.ok(blue > green && green > red);
  for (const name of ["fg", "muted", "accent", "nn-xy", "nn-w", "nn-b", "nn-yhat-text"]) {
    assert.ok((light(colour(name)) + 0.05) / (light(colour("bg")) + 0.05) >= 4.5, name);
  }
  assert.notEqual(colour("nn-xy"), colour("nn-yhat-text"));
});
