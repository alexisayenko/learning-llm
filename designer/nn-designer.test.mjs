import { test } from "node:test";
import assert from "node:assert/strict";
import { createNode, evaluate, format, formula, moveNode, NODE_SIZE, PORT_RADIUS, WIRE_LENGTH } from "../web/assets/nn-designer.js";

test("a node has one input on the left edge and one output on the right edge", () => {
  const node = createNode("a", 10, 20);
  assert.deepEqual(node.ports.map((p) => [p.kind, p.x]), [["in", 0], ["out", NODE_SIZE]]);
});

test("a moved node stays inside the canvas, wires included", () => {
  const node = createNode("a", 0, 0);
  const side = WIRE_LENGTH + 2;
  moveNode(node, -500, 500, 400, 200);
  assert.deepEqual([node.x, node.y], [side, 200 - NODE_SIZE - PORT_RADIUS - 2]);
  moveNode(node, 150, 40, 400, 200);
  assert.deepEqual([node.x, node.y], [150, 40]);
});

const neuron = (value, weight, bias, activation = "none") => {
  const node = createNode("a", 0, 0);
  Object.assign(node.ports[0], { value, weight });
  return Object.assign(node, { bias, activation });
};

test("a neuron applies its activation to w times x plus b", () => {
  assert.deepEqual(evaluate(neuron(2, -1.5, 1)), { z: -2, y: -2 });
  assert.deepEqual(evaluate(neuron(2, -1.5, 1, "relu")), { z: -2, y: 0 });
  assert.equal(evaluate(neuron(0, 1, 0, "sigmoid")).y, 0.5);
});

test("the formula shows the current numbers", () => {
  assert.equal(formula(neuron(2, 1.5, -1)), "y = 1.5 · 2.0 − 1.0 = 2.0");
  assert.equal(formula(neuron(-2, 1.5, 0.5, "relu")), "y = ReLU(1.5 · (−2.0) + 0.5) = ReLU(−2.5) = 0.0");
  assert.equal(formula(neuron(2, 1.5, -1, "sigmoid")), "y = sigmoid(1.5 · 2.0 − 1.0) = sigmoid(2.0) ≈ 0.881");
});

test("numbers use a real minus sign and never show a negative zero", () => {
  assert.deepEqual([format(-1.25), format(3.4499999999999997), format(-0.0001)], ["−1.25", "3.45", "0.0"]);
});
