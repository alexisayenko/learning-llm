import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  addInput, createNode, evaluate, format, formula, inputs, moveNode, nodeSize, parameters, removeInput,
  MAX_INPUTS, TAIL_LENGTH, WIRE_LENGTH,
} from "../web/assets/nn-designer.js";

test("a new neuron has two inputs on the left edge and one output on the right edge", () => {
  const node = createNode("a", 10, 20);
  assert.deepEqual(node.ports.map((p) => [p.kind, p.x]), [["in", 0], ["in", 0], ["out", nodeSize(node).width]]);
});

test("inputs can be added and removed, between one and ten", () => {
  const node = createNode("a", 0, 0);
  for (let i = 0; i < 20; i++) addInput(node);
  assert.equal(inputs(node).length, MAX_INPUTS);
  assert.deepEqual(parameters(node).map((p) => p.label).slice(-3), ["w₁₀", "y", "b"]);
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
  assert.deepEqual(parameters(createNode("a", 0, 0)).filter((p) => p.learned).map((p) => p.label), ["w₁", "w₂", "b"]);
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
  const node = createNode("a", 0, 0);
  while (inputs(node).length > pairs.length) removeInput(node);
  while (inputs(node).length < pairs.length) addInput(node);
  inputs(node).forEach((port, i) => Object.assign(port, { weight: pairs[i][0], value: pairs[i][1] }));
  return Object.assign(node, { bias, activation });
};

test("a neuron applies its activation to the weighted sum plus b", () => {
  const pairs = [[1.5, 2], [-0.5, 1], [2, -3]];
  assert.deepEqual(evaluate(neuron(pairs, 1)), { s: -2.5, yHat: -2.5, error: -3.5, loss: 12.25 });
  assert.deepEqual(evaluate(neuron(pairs, 1, "relu")), { s: -2.5, yHat: 0, error: -1, loss: 1 });
  assert.equal(evaluate(neuron([[1, 0]], 0, "sigmoid")).yHat, 0.5);
});

const lines = (node) => formula(node).map((line) => line.map((piece) => piece.text).join(""));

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
  assert.deepEqual(groups.map((g) => g.match(/<legend>(.*)<\/legend>/)[1]), ["Data", "Hyperparameters", "Parameters"]);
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
  ]);
});

test("every weight and the bias of the reference model end in a knob", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  const knobs = [...page.matchAll(/class="nn-tail nn-knob nn-(w|b)"/g)].map((m) => m[1]);
  assert.deepEqual(knobs, ["w", "w", "w", "b"]);
});

test("the target is data set by hand, and a negative one is bracketed in the error", () => {
  const node = createNode("a", 0, 0);
  const target = parameters(node).find((p) => p.key === "y");
  assert.deepEqual([target.prop, Boolean(target.learned), node[target.prop]], ["target", false, 1]);
  node.target = -1;
  assert.equal(lines(node)[2], "error = ŷ − y = 1.5 − (−1.0) = 2.5");
});

test("the reference model shows the target under the prediction", () => {
  const page = readFileSync(new URL("../web/lab/neural-network-designer.md", import.meta.url), "utf8");
  assert.match(page, /class="nn-wire nn-dashed" d="M552 208H652"/);
  assert.match(page, />prediction<\/text>\s*<text [^>]*>y<\/text>\s*<text [^>]*>target<\/text>/);
});

test("only weights, the bias and the prediction are marked for colour, never x or y", () => {
  const marked = formula(createNode("a", 0, 0)).map((line) => line.filter((piece) => piece.kind).map((piece) => piece.kind));
  assert.deepEqual(marked, [["w", "w", "b"], ["yhat", "yhat"], ["yhat", "yhat"], ["yhat"]]);
});
