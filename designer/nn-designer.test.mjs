import { test } from "node:test";
import assert from "node:assert/strict";
import { createNode, moveNode, NODE_SIZE, PORT_RADIUS } from "../web/assets/nn-designer.js";

test("a node has one input on the left edge and one output on the right edge", () => {
  const node = createNode("a", 10, 20);
  assert.deepEqual(node.ports.map((p) => [p.kind, p.x]), [["in", 0], ["out", NODE_SIZE]]);
});

test("a moved node stays inside the canvas, ports included", () => {
  const node = createNode("a", 0, 0);
  const margin = PORT_RADIUS + 2;
  moveNode(node, -500, 500, 300, 200);
  assert.deepEqual([node.x, node.y], [margin, 200 - NODE_SIZE - margin]);
  moveNode(node, 50, 40, 300, 200);
  assert.deepEqual([node.x, node.y], [50, 40]);
});
