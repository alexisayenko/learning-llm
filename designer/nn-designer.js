// How far a neuron's lines reach outside its box: arrows left and right, parameter lines below.
export const WIRE_LENGTH = 80;
export const TAIL_LENGTH = 102;
// Every other parameter line is longer, so that neighbours' labels do not meet and the box can be narrow.
const STAGGER = 34;
export const MAX_INPUTS = 10;
// Three neurons, wired in any way without a loop, is as far as the network goes for now.
export const MAX_NEURONS = 3;

export const activations = {
  none: (s) => s,
  relu: (s) => Math.max(0, s),
  sigmoid: (s) => 1 / (1 + Math.exp(-s)),
  // The perceptron's activation. Outdated: its slope is zero, so gradient training cannot use it.
  step: (s) => (s > 0 ? 1 : 0),
};

export const inputs = (node) => node.ports.filter((p) => p.kind === "in");

// The training data is its own object: one row per example, x1…xn and the targets y1…ym.
export const createData = () => ({ rows: [{ x: [2, 1], y: [1] }, { x: [1, 3], y: [0] }, { x: [-1, 1], y: [0] }], row: 0, labels: { x: ["", ""], y: [""] } });
export const currentRow = (net) => net.data.rows[net.data.row];
export const columns = (net) => net.data.rows[0].x.length;
// The number of outputs: every one has its own ŷ and its own target.
export const outputs = (net) => net.data.rows[0].y.length;
export const MAX_OUTPUTS = 10;
export const MAX_LABEL = 30;
export const MAX_NAME = 20;
// A neuron's name is only a label: its own if given one, else its place in the network.
export const nameOf = (net, node) => node.name || `neuron ${net.nodes.indexOf(node) + 1}`;
// What a column stands for, in the user's words; the y columns come after the x. Empty for none.
const labelAt = (net, column) => (column < columns(net) ? [net.data.labels.x, column] : [net.data.labels.y, column - columns(net)]);
export const labelOf = (net, column) => {
  const [list, i] = labelAt(net, column);
  return list[i];
};
export function setLabel(net, column, text) {
  const [list, i] = labelAt(net, column);
  list[i] = text.trim().slice(0, MAX_LABEL);
}

// The box is small and grows only as far as the labels of its inputs and weights need.
export function nodeSize(node) {
  const count = inputs(node).length;
  return { width: Math.max(130, (count + 1) * 22), height: Math.max(96, (count + 1) * 22) };
}

// Port coordinates are relative to the node's top-left corner.
function layoutPorts(node) {
  const { width, height } = nodeSize(node);
  const list = inputs(node);
  list.forEach((port, i) => Object.assign(port, { x: 0, y: (height * (i + 1)) / (list.length + 1) }));
  Object.assign(node.ports.find((p) => p.kind === "out"), { x: width, y: height / 2 });
}

// An input is a slot of the neuron; `column` is the x it takes, any one, its own number until linked
// elsewhere. A new input has no link to the data: the user makes it.
const inputPort = (node, slot, weight) => ({ id: `${node.id}-in${slot + 1}`, kind: "in", slot, column: slot, weight, cut: true });

// A node is one neuron. Each weight belongs to its input port, the bias to the neuron itself.
// An input takes its x from the data, or, once connected, the result of the neuron named in `from`.
export function createNode(id, x, y, count = 2) {
  const node = { id, x, y, bias: -1, activation: "relu", ports: [] };
  for (let i = 0; i < count; i++) node.ports.push(inputPort(node, i, [1.5, -0.5][i] ?? 0.5));
  node.ports.push({ id: `${id}-out`, kind: "out" });
  layoutPorts(node);
  return node;
}

// `wired` holds, for each ŷ, the neuron whose h it takes; none at first.
export const createNetwork = () => ({ nodes: [], data: createData(), wired: [null], lastId: 0 });

export function addNeuron(net) {
  if (net.nodes.length >= MAX_NEURONS) return null;
  const node = createNode(`node${++net.lastId}`, 0, 0, columns(net));
  net.nodes.push(node);
  return node;
}

export function removeNeuron(net, node) {
  net.nodes = net.nodes.filter((n) => n !== node);
  net.wired = net.wired.map((id) => (id === node.id ? null : id));
  for (const port of net.nodes.flatMap(inputs)) if (port.from === node.id) delete port.from;
}

// Whether what `node` takes comes, directly or through others, from `source`.
const dependsOn = (net, node, source) => inputs(node).some((p) => p.from === source.id || (p.from && dependsOn(net, sourceOf(net, p), source)));
// The neurons with every feeding one before those it feeds, else in the order they had.
function inOrder(net) {
  const left = [...net.nodes];
  const done = [];
  while (left.length) {
    const next = left.findIndex((node) => inputs(node).every((p) => !p.from || done.some((n) => n.id === p.from)));
    done.push(...left.splice(Math.max(0, next), 1));
  }
  return done;
}

// Feeds the result of one neuron into an input of another. Returns why not, or null once connected.
export function connect(net, source, port) {
  const target = net.nodes.find((n) => n.ports.includes(port));
  if (target === source) return "A neuron cannot feed itself.";
  if (dependsOn(net, source, target)) return "That would make a loop.";
  port.from = source.id;
  // Numbered along the links.
  net.nodes = inOrder(net);
  return null;
}

export const disconnect = (port) => void delete port.from;

// The neuron that gives output k: the one wired to its ŷ, if any. Without k, that of the first wired ŷ.
export const finalNode = (net, k = net.wired.findIndex((id) => id !== null)) => net.nodes.find((n) => n.id === net.wired[k]);
// A ŷ takes one neuron and a neuron gives one ŷ: wiring either again moves the wire.
export function wireOutput(net, node, k = 0) {
  net.wired = net.wired.map((id, i) => (i === k ? node.id : id === node.id ? null : id));
}
export const unwireOutput = (net, k = 0) => void (net.wired[k] = null);
const isFed = (node) => inputs(node).some((p) => p.from);

// A new or removed column of the data gives or takes an input slot of every neuron, at its place.
// The new column takes the place `column`; the later ones move on, with their weights and links.
export function addInput(net, column = columns(net)) {
  if (columns(net) >= MAX_INPUTS) return;
  for (const row of net.data.rows) row.x.splice(column, 0, 1);
  net.data.labels.x.splice(column, 0, "");
  for (const node of net.nodes) {
    for (const port of inputs(node)) if (port.column >= column) port.column++;
    node.ports.splice(column, 0, inputPort(node, column, 0.5));
    renumber(node);
  }
}

function renumber(node) {
  inputs(node).forEach((port, i) => {
    Object.assign(port, { slot: i, id: `${node.id}-in${i + 1}` });
    if (port.cut) port.column = i;
  });
  layoutPorts(node);
}

// Any column can go; the later ones move up, with their weights and links.
export function removeInput(net, column = columns(net) - 1) {
  if (columns(net) <= 1) return;
  for (const row of net.data.rows) row.x.splice(column, 1);
  net.data.labels.x.splice(column, 1);
  for (const node of net.nodes) {
    node.ports.splice(column, 1);
    // An input elsewhere that took the removed x is left unlinked.
    for (const port of inputs(node)) {
      if (port.column === column) {
        port.cut = true;
      } else if (port.column > column) port.column--;
    }
    renumber(node);
  }
}

// A new output has no neuron: the user wires it. Its targets start at 0.
export function addOutput(net, k = outputs(net)) {
  if (outputs(net) >= MAX_OUTPUTS) return;
  for (const row of net.data.rows) row.y.splice(k, 0, 0);
  net.data.labels.y.splice(k, 0, "");
  net.wired.splice(k, 0, null);
}
export function removeOutput(net, k = outputs(net) - 1) {
  if (outputs(net) <= 1) return;
  for (const row of net.data.rows) row.y.splice(k, 1);
  net.data.labels.y.splice(k, 1);
  net.wired.splice(k, 1);
}

export function addRow(net) {
  const { x, y } = currentRow(net);
  net.data.rows.splice(++net.data.row, 0, { x: [...x], y: [...y] });
}

export function removeRow(net, index = net.data.row) {
  if (net.data.rows.length <= 1) return;
  net.data.rows.splice(index, 1);
  if (index < net.data.row) net.data.row--;
  net.data.row = Math.min(net.data.row, net.data.rows.length - 1);
}

// Where a key takes the cursor from cell [r, c] of the data table, as in a spreadsheet. Row −1 is the
// column headers, column −1 the row numbers; null leaves the key to the browser.
export function nextCell(key, shift, [r, c], rows, cols) {
  if (key === "Enter") return [Math.max(0, Math.min(rows - 1, r + (shift ? -1 : 1))), c];
  if (key === "ArrowUp") return [r - 1, c];
  if (key === "ArrowDown") return [r + 1, c];
  if (key === "ArrowLeft") return [r, c - 1];
  if (key === "ArrowRight") return [r, c + 1];
  if (key !== "Tab") return null;
  const at = r * cols + c + (shift ? -1 : 1);
  return at >= 0 && at < rows * cols ? [Math.floor(at / cols), at % cols] : null;
}

// The largest x or y the table takes, either side of zero.
export const DATA_LIMIT = 1000;

// A typed number, with a comma or a real minus sign allowed; null while it is not one yet.
export function parseCell(text, limit) {
  const number = Number(text.trim().replace(",", ".").replace("−", "-"));
  return text.trim() && Number.isFinite(number) ? Math.max(-limit, Math.min(limit, number)) : null;
}

const dataPorts = (net) => net.nodes.flatMap(inputs).filter((p) => !p.from);
// Links one x to one input, in place of whatever fed it.
export function feed(port, column = port.slot) {
  delete port.from;
  delete port.cut;
  port.column = column;
}
const cut = (port) => void Object.assign(port, { cut: true, column: port.slot });
// Each free input takes the x of its own number; the others keep what they have.
export const linkAll = (net) => dataPorts(net).filter((p) => p.cut).forEach((port) => feed(port));
export const unlinkAll = (net) => dataPorts(net).forEach(cut);
export const toggleLink = (port) => (port.cut ? feed(port) : cut(port));

const sourceOf = (net, port) => net.nodes.find((n) => n.id === port.from);

// A probe puts another value on one input, or on one x column, to see what the neurons would answer;
// nothing is changed.
export function inputValue(net, port, probe) {
  if (port.cut && !port.from) return 0;
  // `probe.zero` is one input to take as 0.
  if (probe?.zero === port) return 0;
  if (probe && (probe.port === port || probe.ports?.includes(port) || (!port.from && probe.column === port.column))) return probe.value;
  const source = sourceOf(net, port);
  return source ? evaluate(net, source, probe).yHat : currentRow(net).x[port.column];
}

export function evaluate(net, node, probe) {
  const s = inputs(node).reduce((sum, p) => sum + p.weight * inputValue(net, p, probe), node.bias);
  return { s, yHat: activations[node.activation](s) };
}

// With no neuron wired to a ŷ there is no prediction for it, and so no error.
export function outputOutcome(net, k) {
  const final = finalNode(net, k);
  if (!final) return { final, yHat: null, error: null };
  const { yHat } = evaluate(net, final);
  return { final, yHat, error: yHat - currentRow(net).y[k] };
}
// The loss adds up the squared errors of the wired outputs; `yHat` and `error` are those of the first ŷ.
export function outcome(net) {
  const all = Array.from({ length: outputs(net) }, (_, k) => outputOutcome(net, k));
  const errors = all.filter((o) => o.final).map((o) => o.error);
  const { yHat, error } = all[0];
  return { yHat, error, loss: errors.length ? errors.reduce((sum, e) => sum + e ** 2, 0) : null };
}

export function format(number, decimals = 2) {
  const text = Math.abs(number).toFixed(decimals).replace(/(\.\d+?)0+$/, "$1");
  return number < 0 && Number(text) !== 0 ? `−${text}` : text;
}

const places = (node) => (node.activation === "sigmoid" ? 3 : 2);
const resultText = (node, value) => format(value, places(node));
// "=" when the shown digits are the whole number, "≈" when they are rounded.
const equals = (value, digits) => (Math.abs(Number(format(value, digits).replace("−", "-")) - value) < 1e-9 ? "=" : "≈");

const subscript = (number) => String(number).replace(/\d/g, (digit) => "₀₁₂₃₄₅₆₇₈₉"[digit]);
// With several neurons their sums are told apart by number.
const numberOf = (net, node) => (net.nodes.length > 1 ? subscript(net.nodes.indexOf(node) + 1) : "");
// Every neuron's output is its activation h; ŷ is the h that is wired to the network's output.
export const outputName = (net, node) => `h${numberOf(net, node)}`;
// ŷ and y are numbered only when there are several outputs.
const outputNumber = (net, k) => (outputs(net) > 1 ? subscript(k + 1) : "");
const hatName = (net, k) => `ŷ${outputNumber(net, k)}`;
const targetName = (net, k) => `y${outputNumber(net, k)}`;

// The lines under the drawing: sum and activation of each neuron in the order of the chain, then the
// error and the loss. Each line is a list of pieces; the kind marks a weight, the bias or a neuron's output.
// A line cut at its first "=" or "≈", so that the lines of a group can be set one under another there.
export function sides(line) {
  const at = line.findIndex((p) => /[=≈]/.test(p.text));
  const { text, kind } = line[at];
  const cut = text.search(/[=≈]/);
  const part = (value) => (value ? [{ text: value, kind }] : []);
  return [[...line.slice(0, at), ...part(text.slice(0, cut).trimEnd())], [...part(text.slice(cut)), ...line.slice(at + 1)]];
}

export const formula = (net) => formulaGroups(net).flat();

// The working, group by group: each neuron, then the outputs that have a source with the loss.
export function formulaGroups(net) {
  const piece = (text, kind) => ({ text, kind });
  const factor = (n, digits = 2) => (n < 0 ? `(${format(n, digits)})` : format(n, digits));
  const chain = inOrder(net);
  const steps = chain.flatMap((node) => {
    const terms = inputs(node).flatMap((p, i) => {
      const source = sourceOf(net, p);
      const value = factor(inputValue(net, p), source ? places(source) : 2);
      return [piece(i ? " + " : ""), piece(factor(p.weight), "w"), piece(" · "), piece(value, source ? "yhat" : "xy")];
    });
    const bias = `${node.bias < 0 ? "−" : "+"} ${format(Math.abs(node.bias))}`;
    const { s, yHat } = evaluate(net, node);
    const work = { none: "S", relu: `max(0, ${format(s)})`, sigmoid: `1 / (1 + e^(${format(-s)}))`, step: `step(${format(s)})` }[node.activation];
    return [
      [piece(`S${numberOf(net, node)} = `), ...terms, piece(" "), piece(bias, "b"), piece(` ${equals(s, 2)} ${format(s)}`)],
      [piece(outputName(net, node), "yhat"), piece(` = a[S${numberOf(net, node)}] = ${work.replace("S", `S${numberOf(net, node)}`)} ${equals(yHat, places(node))} `), piece(resultText(node, yHat), "yhat")],
    ];
  });
  const all = Array.from({ length: outputs(net) }, (_, k) => {
    const { final, yHat, error } = outputOutcome(net, k);
    const hat = piece(hatName(net, k), "yhat");
    const y = piece(targetName(net, k), "xy");
    const name = `error${outputNumber(net, k)}`;
    if (!final) return { lines: [] };
    const shown = resultText(final, error);
    return {
      final, hat, y, error,
      squared: shown.startsWith("−") ? `(${shown})` : shown,
      lines: [
        [hat, piece(" = "), piece(outputName(net, final), "yhat"), piece(` ${equals(yHat, places(final))} `), piece(resultText(final, yHat), "yhat")],
        [piece(`${name} = `), hat, piece(" − "), y, piece(` ${equals(yHat, places(final))} `), piece(resultText(final, yHat), "yhat"), piece(" − "), piece(factor(currentRow(net).y[k]), "xy"), piece(` = ${shown}`)],
      ],
    };
  });
  const wired = all.filter((o) => o.final);
  const sum = () => {
    const plus = (list) => list.flatMap((pieces, i) => [...(i ? [piece(" + ")] : []), ...pieces]);
    const names = plus(wired.map((o) => [piece("("), o.hat, piece(" − "), o.y, piece(")²")]));
    const exact = wired.every((o) => equals(o.error, places(o.final)) === "=");
    const numbers = wired.map((o) => `${o.squared}²`).join(" + ");
    return [piece("loss = "), ...names, piece(` ${exact ? "=" : "≈"} ${numbers} = ${format(outcome(net).loss, 4)}`)];
  };
  const groups = [];
  for (let i = 0; i < steps.length; i += 2) groups.push(steps.slice(i, i + 2));
  if (wired.length) groups.push([...all.flatMap((o) => o.lines), sum()]);
  return groups;
}

// What is kept across reloads: the data and the neurons; a link from a neuron is its index.
export const STORAGE_KEY = "nnDesigner";

export const serialize = (net) => ({
  version: 1,
  data: net.data,
  // Only once moved or zoomed.
  view: net.view,
  output: net.wired.map((_, k) => (finalNode(net, k) ? net.nodes.indexOf(finalNode(net, k)) : null)),
  nodes: net.nodes.map((node) => ({
    x: node.x,
    y: node.y,
    name: node.name,
    bias: node.bias,
    activation: node.activation,
    inputs: inputs(node).map((p) => ({ weight: p.weight, column: p.column, cut: Boolean(p.cut), from: p.from ? net.nodes.findIndex((n) => n.id === p.from) : null })),
  })),
});

// Labels came later and are optional: what cannot be read is left empty.
function savedLabels(labels, count, m) {
  const text = (value) => (typeof value === "string" ? value.slice(0, MAX_LABEL) : "");
  return { x: Array.from({ length: count }, (_, i) => text(labels?.x?.[i])), y: Array.from({ length: m }, (_, i) => text(list(labels?.y)[i])) };
}
// A state saved with one output holds its y, its label and its wire bare, not in lists.
const list = (value) => (Array.isArray(value) ? value : [value]);

// Returns null for anything that is not a whole, sound state, so that the page then starts afresh.
export function restore(text) {
  const check = (sound) => {
    if (!sound) throw new Error("not a saved network");
  };
  try {
    const { version, data, output, nodes, view } = JSON.parse(text);
    check(version === 1 && Array.isArray(data.rows) && data.rows.length && Array.isArray(nodes) && nodes.length <= MAX_NEURONS);
    check(Number.isInteger(data.row) && data.row >= 0 && data.row < data.rows.length);
    const count = data.rows[0].x.length;
    check(count >= 1 && count <= MAX_INPUTS);
    const m = list(data.rows[0].y).length;
    check(m >= 1 && m <= MAX_OUTPUTS);
    for (const { x, y } of data.rows) check(Array.isArray(x) && x.length === count && list(y).length === m && [...x, ...list(y)].every(Number.isFinite));
    const net = { nodes: [], data: { rows: data.rows.map(({ x, y }) => ({ x: [...x], y: [...list(y)] })), row: data.row, labels: savedLabels(data.labels, count, m) }, wired: Array(m).fill(null), lastId: nodes.length };
    net.nodes = nodes.map((saved, i) => {
      check(saved.inputs.length === count && [saved.x, saved.y, saved.bias].every(Number.isFinite));
      check(Object.hasOwn(activations, saved.activation));
      const node = Object.assign(createNode(`node${i + 1}`, saved.x, saved.y, count), { bias: saved.bias, activation: saved.activation });
      if (typeof saved.name === "string" && saved.name) node.name = saved.name.slice(0, MAX_NAME);
      inputs(node).forEach((port, k) => {
        check(Number.isFinite(saved.inputs[k].weight));
        port.weight = saved.inputs[k].weight;
        // A state saved before any x could go to any input has no column: each took its own.
        const column = saved.inputs[k].column ?? k;
        check(Number.isInteger(column) && column >= 0 && column < count);
        if (!saved.inputs[k].cut) feed(port, column);
      });
      return node;
    });
    nodes.forEach((saved, i) => saved.inputs.forEach(({ from }, k) => {
      if (from === null) return;
      // Links come one by one, so the one that would close a loop is refused.
      check(Number.isInteger(from) && from !== i && net.nodes[from] && !dependsOn(net, net.nodes[from], net.nodes[i]));
      inputs(net.nodes[i])[k].from = net.nodes[from].id;
    }));
    // A state saved without `output` showed the fed neuron, or else the last one, wired to ŷ.
    const legacy = output === undefined && m === 1 ? (net.nodes.find(isFed) ?? net.nodes.at(-1)) : null;
    const saved = output === undefined ? [legacy ? net.nodes.indexOf(legacy) : null] : list(output);
    check(saved.length === m && saved.every((i) => i === null || (Number.isInteger(i) && net.nodes[i])));
    const used = saved.filter((i) => i !== null);
    check(new Set(used).size === used.length);
    net.wired = saved.map((i) => net.nodes[i]?.id ?? null);
    // Added later and only a matter of looks: what cannot be read is left out.
    if (view && [view.x, view.y, view.half].every(Number.isFinite)) net.view = clampView(view);
    return net;
  } catch {
    return null;
  }
}

// The column of x cells stands at the left edge of the canvas; neurons stay to the right of it.
export const DATA_WIDTH = 84;
export const NAME_ROOM = 24;
const DATA_X = 8;
const CELL_HEIGHT = 30;
export const NODE_LEFT = DATA_X + DATA_WIDTH + 68;
// The ŷ and y cells stand at the right edge, with room for the wire and label of an output before them.
const OUTPUT_WIDTH = 76;
// The computed ŷ cells stand apart from the given y.
const OUTPUT_GAP = 16;
export const OUTPUT_ROOM = DATA_X + 2 * OUTPUT_WIDTH + OUTPUT_GAP + WIRE_LENGTH + 36;

// Keeps the whole drawing, lines included, inside a canvas of the given size.
export function moveNode(node, x, y, width, height) {
  const box = nodeSize(node);
  node.x = Math.max(NODE_LEFT, Math.min(x, width - box.width - OUTPUT_ROOM));
  // The name stands above the box.
  node.y = Math.max(NAME_ROOM, Math.min(y, height - box.height - TAIL_LENGTH - 2));
}

// Room between two boxes for the output of one and the input labels of the other.
export const NODE_GAP = WIRE_LENGTH + 24;

// The narrowest drawing that holds the x cells, the neurons side by side and the output cells.
export const layoutWidth = (net) =>
  NODE_LEFT + OUTPUT_ROOM + net.nodes.reduce((sum, n) => sum + nodeSize(n).width, 0) + Math.max(0, net.nodes.length - 1) * NODE_GAP;

// A canvas narrower than that shows the whole drawing scaled down.
export function fit(net, width) {
  const world = Math.max(width, layoutWidth(net));
  return { world, scale: width / world };
}

// Whether two neurons, parameter lines included, are on top of each other or too close side by side.
export function overlapping(a, b) {
  const [first, second] = [nodeSize(a), nodeSize(b)];
  return a.x < b.x + second.width + NODE_GAP && b.x < a.x + first.width + NODE_GAP
    && a.y < b.y + second.height + TAIL_LENGTH && b.y < a.y + first.height + TAIL_LENGTH;
}

// Side by side, the spare width shared out, a little apart in height. A linked pair keeps the feeding
// neuron on the left; otherwise the two keep the order they stand in.
export function arrange(net, width, height) {
  const linked = net.nodes.some((n) => inputs(n).some((p) => p.from));
  const row = linked ? net.nodes : [...net.nodes].sort((a, b) => a.x - b.x);
  const spare = width - layoutWidth(net);
  let x = NODE_LEFT + spare / (2 * row.length);
  row.forEach((node, i) => {
    const box = nodeSize(node);
    const step = (i - (row.length - 1) / 2) * 60;
    moveNode(node, x, (height - box.height - TAIL_LENGTH) / 2 + step, width, height);
    x += box.width + NODE_GAP + spare / row.length;
  });
}

// Keeps every neuron inside the drawing. With `apart`, for saved positions and a canvas of a new
// width, overlapping ones are also set out afresh; a neuron is otherwise moved by nothing but a drag.
export function settle(net, width, height, apart = true) {
  for (const node of net.nodes) moveNode(node, node.x, node.y, width, height);
  if (apart && net.nodes.some((a, i) => net.nodes.slice(i + 1).some((b) => overlapping(a, b)))) arrange(net, width, height);
}

// A neuron dropped onto or against another moves to the nearest free place; the others stay. Where
// there is none, it is left for `settle` to set them all out.
export function part(net, node, width, height) {
  const covers = () => net.nodes.some((other) => other !== node && overlapping(node, other));
  if (!covers()) return;
  const at = { x: node.x, y: node.y };
  const { width: w, height: h } = nodeSize(node);
  const others = net.nodes.filter((other) => other !== node);
  const xs = [at.x, ...others.flatMap((o) => [o.x - w - NODE_GAP, o.x + nodeSize(o).width + NODE_GAP])];
  const ys = [at.y, ...others.flatMap((o) => [o.y - h - TAIL_LENGTH - NAME_ROOM, o.y + nodeSize(o).height + TAIL_LENGTH + NAME_ROOM])];
  let best = at;
  let least = Infinity;
  for (const x of xs) {
    for (const y of ys) {
      moveNode(node, x, y, width, height);
      const far = Math.hypot(node.x - at.x, node.y - at.y);
      if (far < least && !covers()) [best, least] = [{ x: node.x, y: node.y }, far];
    }
  }
  Object.assign(node, best);
}

// Places a neuron just added where it would stand if all were set out, or as near as is free; the
// others stay. Only without any free place are all set out.
export function place(net, node, width, height) {
  const nodes = net.nodes.map((each) => ({ ...each }));
  nodes.at(-1).x = Number.MAX_SAFE_INTEGER;
  arrange({ ...net, nodes }, width, height);
  const { x, y } = nodes[net.nodes.indexOf(node)];
  Object.assign(node, { x, y });
  part(net, node, width, height);
  if (net.nodes.some((other) => other !== node && overlapping(node, other))) arrange(net, width, height);
}

// Every adjustable number of one neuron, and where it lives: x and y in the selected row of the data.
// A weight or the bias dragged on the drawing or nudged by the arrow keys: the popup slider's step and range.
export const TUNE_PIXELS = 4;
export const tuned = (value, steps, limit) => (steps ? Math.max(-limit, Math.min(limit, Math.round((value + steps * 0.1) * 10) / 10)) : value);
const ARROW_STEPS = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 };

// Thin dashed lines set off what goes in, at the left, and what comes out, at the right.
function zones(width, height) {
  const zone = (side, x, anchor, label, ...parts) => [
    svgElement("path", { class: `nn-zone nn-zone-${side}`, d: `M${x} 8V${height - 8}` }),
    svgElement("text", { class: `nn-zone-label ${anchor}`, x: label, y: height - 10 }, ...parts),
  ];
  const part = (content, kind) => svgElement("tspan", { class: `nn-${kind}` }, content);
  const right = outputLeft(width) - 14;
  return [
    ...zone("in", DATA_X + DATA_WIDTH + 14, "nn-end", DATA_X + DATA_WIDTH + 8, part("inputs", "xy")),
    ...zone("out", right, "nn-start", right + 6, part("computed ŷ", "yhat"), " · ", part("given y", "xy")),
  ];
}

export function parameters(net, node) {
  const row = currentRow(net);
  const list = inputs(node).flatMap((port, i) => [
    { key: `x${i + 1}`, label: `x${subscript(port.column + 1)}`, port, target: row.x, prop: port.column, limit: 5, kind: "x" },
    { key: `w${i + 1}`, label: `w${subscript(i + 1)}`, port, target: port, prop: "weight", limit: 3, kind: "w", learned: true },
  ]);
  list.push(...row.y.map((_, k) => ({ key: outputs(net) > 1 ? `y${k + 1}` : "y", label: targetName(net, k), target: row.y, prop: k, limit: 10, kind: "y" })));
  list.push({ key: "b", label: "b", target: node, prop: "bias", limit: 5, kind: "b", learned: true });
  return list;
}

// Both graphs run from −GRAPH_LIMIT to GRAPH_LIMIT on each axis, so that a change of w or b shows.
export const GRAPH_LIMIT = 5;
// The neuron's graph can be moved and zoomed: its centre and the half of the range it shows.
export const HOME_VIEW = Object.freeze({ x: 0, y: 0, half: GRAPH_LIMIT });
export const MIN_HALF = 1;
export const MAX_HALF = 50;
export const MAX_PAN = 50;
const within = (value, low, high) => Math.max(low, Math.min(high, value));
export const clampView = ({ x, y, half }) => ({ x: within(x, -MAX_PAN, MAX_PAN), y: within(y, -MAX_PAN, MAX_PAN), half: within(half, MIN_HALF, MAX_HALF) });
// A factor above 1 shows more; the point (px, py) of the data keeps its place.
export function zoomView(view, factor, [px, py]) {
  const half = within(view.half * factor, MIN_HALF, MAX_HALF);
  const k = half / view.half;
  return clampView({ x: px + (view.x - px) * k, y: py + (view.y - py) * k, half });
}
const SAMPLES = 100;

// What an input takes: the h of a neuron, or an x.
const sourceName = (net, port) => (port.from ? outputName(net, sourceOf(net, port)) : `x${subscript(port.column + 1)}`);

// The answer of a neuron against one input, the other inputs held at their values.
function response(net, node, port, probe, view = HOME_VIEW) {
  const point = (x) => [x, evaluate(net, node, probe(x)).yHat];
  const xName = sourceName(net, port);
  const points = Array.from({ length: 2 * SAMPLES + 1 }, (_, i) => point(view.x + ((i - SAMPLES) * view.half) / SAMPLES));
  return { xName, yName: outputName(net, node), points, dot: point(inputValue(net, port)), point };
}

// The neuron against its first input. With more inputs, input `k` (the second, unless another is
// asked for) is also shown by what it does: `zero` is the curve with that input at 0, and `shift` the
// step from there to the current point.
export function neuronGraph(net, node, k = 1, view = HOME_VIEW) {
  const list = inputs(node);
  const [axis] = list;
  // Every input of this neuron that takes the same x moves with it.
  const same = axis.from || axis.cut ? [axis] : list.filter((p) => !p.from && !p.cut && p.column === axis.column);
  const probe = (value) => ({ ports: same, value });
  const graph = { ...response(net, node, axis, probe, view), held: list.length > same.length };
  // What the axis input takes in each data row, from the column or from the neuron feeding it, has its
  // place on the axis; values beyond the graph have none.
  if (axis.from || !axis.cut) {
    graph.rows = net.data.rows
      .map((_, i) => ({ row: i, x: inputValue({ ...net, data: { ...net.data, row: i } }, axis), selected: i === net.data.row }))
      .filter(({ x }) => Math.abs(x - view.x) <= view.half);
  }
  const port = list[k] ?? list[1];
  if (!port) return graph;
  const index = list.indexOf(port);
  const source = sourceOf(net, port);
  const x = sourceName(net, port);
  const h = graph.yName;
  const hint = list.length > 2 ? " Point at a weight to see its input." : "";
  if (port.cut && !source) {
    return { ...graph, legend: [["yhat", h]], note: `${x} is not connected: it shifts nothing.${hint}` };
  }
  const without = (value) => evaluate(net, node, { ...probe(value), zero: port }).yHat;
  const from = [graph.dot[0], without(graph.dot[0])];
  const product = `w${subscript(index + 1)}·${x} = ${format(port.weight * inputValue(net, port))}`;
  const linear = node.activation === "none";
  return {
    ...graph,
    zero: graph.points.map(([value]) => [value, without(value)]),
    shift: { from, to: graph.dot, label: linear ? product : `Δ${h} = ${format(graph.dot[1] - from[1])}` },
    legend: [["yhat", `${h} as it is`], ["zero", `${h} with ${x} = 0`]],
    note: `${linear ? "" : `${product}, added to S.`}${hint}`.trim(),
  };
}

// How far the graph is zoomed, against its first view, and what it shows; one range while both axes
// show the same.
export function scaleLabel({ x, y, half }) {
  const end = (value) => format(value, 1).replace(/\.0$/, "");
  const range = (at) => `${end(at - half)} … ${end(at + half)}`;
  const shown = range(x) === range(y) ? range(x) : `x ${range(x)}, y ${range(y)}`;
  return `×${(GRAPH_LIMIT / half).toFixed(1)}, ${shown}`;
}

function svgElement(name, attributes, ...children) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  element.append(...children);
  return element;
}

// Makes the children of an element equal to the new ones, writing only what differs, so the rest is not repainted.
export function patch(parent, ...children) {
  const old = [...parent.childNodes];
  children.forEach((next, i) => {
    const now = old[i];
    if (typeof next !== "string" && now?.isEqualNode?.(next)) return;
    const plain = typeof next === "string" || next.nodeType === 3;
    if (!now) return parent.append(next);
    if (now.nodeName !== (plain ? "#text" : next.nodeName)) return now.replaceWith(next);
    if (plain) {
      const value = typeof next === "string" ? next : next.data;
      if (now.data !== value) now.data = value;
      return;
    }
    for (const { name } of [...now.attributes]) if (!next.hasAttribute(name)) now.removeAttribute(name);
    for (const { name, value } of [...next.attributes]) if (now.getAttribute(name) !== value) now.setAttribute(name, value);
    patch(now, ...next.childNodes);
  });
  for (const extra of old.slice(children.length)) extra.remove();
}

const replace = (parent, ...children) => parent.replaceChildren(...children);

// The names of variables, apart from the words and numbers around them, so that a theme can slant them.
const VARIABLE = /(ŷ|(?<![A-Za-z])(?:[xwyhbS](?![A-Za-z])|a(?=\[)))/;
export function variables(content, mark) {
  const parts = content.split(new RegExp(VARIABLE, "g"));
  return parts.length === 1 ? parts : parts.map((part, i) => (i % 2 ? mark(part) : part)).filter((part) => part !== "");
}
const tspan = (content) => svgElement("tspan", { class: "nn-var" }, content);
const span = (content) => Object.assign(document.createElement("span"), { className: "nn-var", textContent: content });

// The same for the words written into the page itself.
function markStatic(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const found = [];
  while (walker.nextNode()) if (VARIABLE.test(walker.currentNode.data)) found.push(walker.currentNode);
  for (const node of found) {
    const drawn = node.parentElement.namespaceURI === "http://www.w3.org/2000/svg";
    node.replaceWith(...variables(node.data, drawn ? tspan : span));
  }
}

const text = (x, y, content, className = "nn-label") => svgElement("text", { class: className, x, y }, ...variables(content, tspan));

// A square of 180 units: the axes cross in the middle, 16 units to one.
function plot({ xName, yName, points, dot, rows = [], zero = [], shift, }, view = HOME_VIEW) {
  const scale = 80 / view.half;
  const at = ([x, y]) => [90 + (x - view.x) * scale, 90 - (y - view.y) * scale];
  const [left, right, bottom, top] = [view.x - view.half, view.x + view.half, view.y - view.half, view.y + view.half];
  const onPlot = (v) => v >= 10 && v <= 170;
  // Where the axes are, or the edge they have left by.
  const [zeroX, zeroY] = at([0, 0]);
  const [axisX, axisY] = [within(zeroX, 10, 170), within(zeroY, 10, 170)];
  const line = (className, list) => svgElement("polyline", { class: className, points: list.map((p) => at(p).join()).join(" ") });
  const end = (value) => format(value).replace(/\.0$/, "");
  // At most a dozen grid lines each way.
  const unit = [0.2, 0.5, 1, 2, 5, 10].find((u) => (2 * view.half) / u <= 12) ?? 20;
  const ticks = (low, high) => Array.from({ length: Math.floor(high / unit) - Math.ceil(low / unit) + 1 }, (_, i) => (Math.ceil(low / unit) + i) * unit);
  const grid = [...ticks(left, right).map((x) => `M${at([x, 0])[0]} 10V170`), ...ticks(bottom, top).map((y) => `M10 ${at([0, y])[1]}H170`)].join("");
  const axis = `${onPlot(zeroY) ? `M10 ${zeroY}H170` : ""}${onPlot(zeroX) ? `M${zeroX} 10V170` : ""}`;
  const [dotX, dotY] = dot ? at(dot) : [];
  const inside = dot && onPlot(dotX) && onPlot(dotY);
  const step = [];
  if (shift) {
    const [x, y0] = at(shift.from);
    const [, y1] = at(shift.to);
    const before = x > 90;
    step.push(
      svgElement("path", { class: "nn-shift", d: `M${x} ${y0}V${y1}` }),
      // Its label only while some of the step is in sight.
      ...(onPlot(x) && Math.max(y0, y1) >= 10 && Math.min(y0, y1) <= 170
        ? [text(x + (before ? -5 : 5), within((y0 + y1) / 2 + 3, 30, 164), shift.label, `nn-shift-label ${before ? "nn-end" : "nn-start"}`)]
        : []),
    );
  }
  // The data on the x axis, the selected row last so that it lies on top, with a guide up to the line.
  const data = [...rows].sort((a, b) => a.selected - b.selected).flatMap(({ row, x, selected }) => {
    const [px] = at([x, 0]);
    const name = `Example ${row + 1}: ${xName} = ${format(x)}`;
    const mark = svgElement("g", { class: `nn-datum${selected ? " is-selected" : ""}`, "data-row": row, tabindex: 0, role: "button", "aria-label": name, "aria-pressed": selected },
      svgElement("title", {}, name),
      svgElement("circle", { class: "nn-datum-hit", cx: px, cy: axisY, r: 6 }),
      svgElement("circle", { class: "nn-datum-dot", cx: px, cy: axisY, r: selected ? 3.5 : 2 }));
    if (!selected) return [mark];
    const py = within(at([x, dot[1]])[1], 10, 170);
    return [svgElement("path", { class: "nn-guide", d: `M${px} ${axisY}V${py}` }), mark, text(within(px, 18, 162), (py > axisY && axisY > 24) || axisY > 156 ? axisY - 6 : axisY + 11, format(x), "nn-datum-value")];
  });
  return [
    svgElement("path", { class: "nn-grid", d: grid }),
    svgElement("path", { class: "nn-axis", d: axis }),
    text(10, axisY > 160 ? axisY - 4 : axisY + 11, end(left), "nn-start"),
    text(170, axisY > 160 ? axisY - 4 : axisY + 11, end(right), "nn-end"),
    text(axisX < 30 ? axisX + 4 : axisX - 4, 18, end(top), axisX < 30 ? "nn-start" : "nn-end"),
    text(axisX < 30 ? axisX + 4 : axisX - 4, 169, end(bottom), axisX < 30 ? "nn-start" : "nn-end"),
    text(170, axisY < 24 ? axisY + 22 : axisY - 6, xName, "nn-end"),
    text(axisX < 30 ? axisX + 24 : axisX + 5, 18, yName, "nn-start"),
    // A nested svg cuts off whatever leaves the square.
    svgElement("svg", { x: 10, y: 10, width: 160, height: 160, viewBox: "10 10 160 160" },
      line("nn-graph", points), line("nn-zero", zero), ...step.slice(0, 1)),
    ...(inside ? [svgElement("circle", { class: "nn-dot", cx: dotX, cy: dotY, r: 4 })] : []),
    ...data,
    ...step.slice(1),
  ];
}

const activationNames = { none: "none", relu: "ReLU", sigmoid: "Sigmoid", step: "Step *" };

const HEAD = "m-9 -4l9 4l-9 4";
// Removing a row or a column: a trash can, unlike any letter or the × that only closes.
const trash = () => svgElement("svg", { class: "nn-trash", viewBox: "0 0 16 16", "aria-hidden": "true" },
  svgElement("path", { d: "M2 4h12M6 4V2h4v2M3.5 4l1 10h7l1-10M6.5 7v4M9.5 7v4" }));
// The longest pause, in milliseconds, between the presses of a double click.
const DOUBLE_PRESS = 500;

// An outline gear on a 24 by 24 square (the Feather "settings" shape).
const GEAR = "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z";

// Settings, at (x, y): the selected neuron's popup, or the data table. The circle is what a finger hits.
// `button` makes it reachable by keyboard; a neuron is already a button of its own.
const gear = (x, y, name, r = 16, button = {}) => svgElement("g", { class: "nn-gear", ...button },
  svgElement("title", {}, name),
  svgElement("circle", { cx: x, cy: y, r }),
  svgElement("svg", { x: x - 8, y: y - 8, width: 16, height: 16, viewBox: "0 0 24 24" },
    svgElement("path", { d: GEAR }), svgElement("circle", { cx: 12, cy: 12, r: 3 })));
// The length of a line that leads nowhere.
const STUB = 24;
// The data table has no other control on the canvas than its gears.
const dataGear = (x, y, side) => gear(x, y, "Data table", 11, { "data-gear": side, tabindex: 0, role: "button", "aria-label": "Data table" });

function drawing(net, node, pending, connecting, feeding) {
  const { yHat } = evaluate(net, node);
  const list = inputs(node);
  const { width, height } = nodeSize(node);
  const middle = height / 2;
  const feeds = net.nodes.some((n) => inputs(n).some((p) => p.from === node.id));
  const linked = feeds || net.wired.includes(node.id);
  const parts = [
    svgElement("path", { class: "nn-wire nn-yhat", d: `M${width} ${middle}h${linked ? WIRE_LENGTH : STUB}` }),
    svgElement("rect", { class: "nn-body", width, height, rx: 14 }),
    text(22, -8, nameOf(net, node), "nn-label nn-title nn-start"),
    text(width / 2, middle + 5, `a[·]: ${activationNames[node.activation]}`),
    text(linked ? width + WIRE_LENGTH / 2 : width + 4, middle - 7, `${outputName(net, node)} = ${resultText(node, yHat)}`, `nn-label nn-yhat${linked ? "" : " nn-start"}`),
  ];
  list.forEach((port, i) => {
    const source = sourceOf(net, port);
    if (source) parts.push(text(-WIRE_LENGTH / 2 - 4, port.y - 5, `${outputName(net, source)} = ${resultText(source, inputValue(net, port))}`, "nn-label nn-yhat"));
    else if (!port.cut) parts.push(text(-13, port.y - 5, sourceName(net, port), "nn-label nn-xy"));
    else {
      // Not connected: a short stub in the air, and the 0 it gives.
      const d = `M${-STUB} ${port.y}H0`;
      parts.push(svgElement("g", { class: "nn-link nn-stub", "data-toggle": port.id },
        svgElement("path", { class: "nn-hit", d }),
        svgElement("path", { class: "nn-wire", d }),
        text(-2, port.y - 4, "0", "nn-label nn-xy nn-end")));
    }
  });
  // Learned parameters hang below the box as lines ending in a knob, the bias last.
  const learned = parameters(net, node).filter((p) => p.learned);
  learned.forEach((parameter, i) => {
    const x = (width * (i + 0.5)) / learned.length;
    const drop = i % 2 ? STAGGER : 0;
    const under = `nn-label nn-${parameter.kind}`;
    // As in the popup, the weight of an unconnected input cannot be set.
    const value = parameter.target[parameter.prop];
    const off = parameter.kind === "w" && parameter.port.cut && !parameter.port.from;
    const slot = width / learned.length;
    const attributes = off
      ? { class: "nn-tune is-off", "data-tune": parameter.key }
      : { class: "nn-tune", "data-tune": parameter.key, tabindex: 0, role: "slider", "aria-label": parameter.label, "aria-valuemin": -parameter.limit, "aria-valuemax": parameter.limit, "aria-valuenow": value };
    parts.push(svgElement("g", attributes,
      svgElement("rect", { class: "nn-hit", x: x - slot / 2, y: height + 2, width: slot, height: 68 + drop }),
      svgElement("path", { class: `nn-tail nn-${parameter.kind}`, d: `M${x} ${height}v${26 + drop}` }),
      svgElement("circle", { class: `nn-tail nn-knob nn-${parameter.kind}`, cx: x, cy: height + 31 + drop, r: 5 }),
      text(x, height + 49 + drop, parameter.label, under),
      text(x, height + 64 + drop, format(value), under),
    ));
  });
  // Areas to connect with: the output of a neuron and each free input.
  {
    const out = `nn-hit${pending === node ? " is-pending" : ""}`;
    parts.push(svgElement("rect", { class: out, "data-out": node.id, x: width, y: middle - 22, width: WIRE_LENGTH, height: 29 }));
    // An x may go to any input; an h to one of the other neuron that no neuron feeds.
    for (const port of feeding ? list : connecting && net.nodes.length > 1 ? list.filter((p) => !p.from) : []) {
      parts.push(svgElement("rect", { class: "nn-hit", "data-in": port.id, x: -WIRE_LENGTH, y: port.y - 16, width: WIRE_LENGTH, height: 20 }));
    }
  }
  return parts;
}

const outputTip = (node) => ({ x: node.x + nodeSize(node).width + WIRE_LENGTH, y: node.y + nodeSize(node).height / 2 });

function curve(from, to) {
  // A link running backwards bends only a little, so that it stays on the canvas.
  const dx = to.x - from.x;
  const bend = dx > 0 ? Math.max(Math.min(40, dx), dx / 2) : 60;
  return `M${from.x} ${from.y}C${from.x + bend} ${from.y} ${to.x - bend} ${to.y} ${to.x} ${to.y}`;
}

function links(net) {
  return net.nodes.flatMap((node) => inputs(node).filter((p) => p.from).map((port) => {
    const end = { x: node.x, y: node.y + port.y };
    // The last stretch is the input's own straight line, so its label stays clear of the link.
    const source = sourceOf(net, port);
    // The target itself is not in the way: the route ends short of it.
    const d = `${route(net, source, outputTip(source), { x: Math.max(end.x - WIRE_LENGTH, Math.min(outputTip(source).x + 24, end.x)), y: end.y })}H${end.x}`;
    return svgElement("g", { class: "nn-link", "data-link": port.id },
      svgElement("path", { class: "nn-hit", d }),
      svgElement("path", { class: "nn-wire nn-yhat", d }),
      svgElement("path", { class: "nn-wire nn-yhat", d: `M${end.x} ${end.y}${HEAD}` }));
  }));
}

const cellsTop = (net, height) => Math.max(22, (height - columns(net) * CELL_HEIGHT) / 2);

// From each x cell to the neuron inputs that take it. A removed link stays, faint, to be clicked back.
function dataLinks(net, height) {
  const top = cellsTop(net, height);
  return net.nodes.flatMap((node) => inputs(node).filter((p) => !p.from && !p.cut).map((port) => {
    const start = { x: DATA_X + DATA_WIDTH, y: top + (port.column + 0.5) * CELL_HEIGHT };
    const end = { x: node.x, y: node.y + port.y };
    const d = `${curve(start, { x: end.x - 30, y: end.y })}H${end.x}`;
    return svgElement("g", { class: "nn-link nn-feed", "data-toggle": port.id },
      svgElement("path", { class: "nn-hit", d }),
      svgElement("path", { class: "nn-wire", d }),
      svgElement("path", { class: "nn-wire", d: `M${end.x} ${end.y}${HEAD}` }));
  }));
}

// The x of the selected row, to link from.
export function dataBlock(net, height, picked = null, chosen = null) {
  const top = cellsTop(net, height);
  const cells = currentRow(net).x.map((value, i) => svgElement("g", { "data-column": i, ...(i === picked && { class: "is-pending" }) },
    svgElement("rect", { class: "nn-cell", x: DATA_X, y: top + i * CELL_HEIGHT, width: DATA_WIDTH, height: CELL_HEIGHT }),
    text(DATA_X + DATA_WIDTH / 2, top + i * CELL_HEIGHT + 20, `x${subscript(i + 1)} = ${format(value)}`, "nn-label nn-xy")));
  return dataGroup("x", chosen,
    // The example count stands under the cells: beside the gear, two-digit numbers ran into it.
    text(DATA_X, top + cells.length * CELL_HEIGHT + 16, `example ${net.data.row + 1} of ${net.data.rows.length}`, "nn-label nn-start"),
    dataGear(DATA_X + 8, top - 13, "x"), text(DATA_X + 22, top - 9, "training data", "nn-label nn-xy nn-start nn-data-title"), ...cells);
}

// A column of data with its caption; its gear shows while the column is the selected one.
const dataGroup = (side, chosen, ...children) => svgElement("g", { class: `nn-data-block${side === chosen ? " is-selected" : ""}`, "data-side": side }, ...children);

const outputLeft = (width) => width - DATA_X - 2 * OUTPUT_WIDTH - OUTPUT_GAP;
const targetLeft = (width) => outputLeft(width) + OUTPUT_WIDTH + OUTPUT_GAP;
// The ŷ and y cells, one row per output.
const outputTop = (net, height) => Math.max(72, (height - outputs(net) * CELL_HEIGHT) / 2);

const outputCell = (x, top, name, value, kind) => [
  svgElement("rect", { class: `nn-cell nn-${kind}`, x, y: top, width: OUTPUT_WIDTH, height: CELL_HEIGHT }),
  text(x + OUTPUT_WIDTH / 2, top + 20, `${name} = ${value}`, `nn-label nn-${kind}`),
];

// Whether the plain curve would touch a neuron: its box, its name above or its parameter lines below.
function crosses(from, to, node) {
  const { width, height } = nodeSize(node);
  const p = curve(from, to).match(/-?\d+(\.\d+)?/g).map(Number);
  return Array.from({ length: 101 }, (_, i) => i / 100).some((t) => {
    const [x, y] = [0, 1].map((k) => (1 - t) ** 3 * p[k] + 3 * (1 - t) ** 2 * t * p[k + 2] + 3 * (1 - t) * t ** 2 * p[k + 4] + t ** 3 * p[k + 6]);
    return x > node.x - 8 && x < node.x + width + 8 && y > node.y - NAME_ROOM && y < node.y + height + TAIL_LENGTH;
  });
}

// A wire that would run behind another neuron, and seem to leave it, goes over its top instead; wires
// of different neurons go over at different heights.
function route(net, node, from, to) {
  const right = node.x + nodeSize(node).width;
  const inTheWay = net.nodes.filter((n) => n !== node && n.x >= right && n.x + nodeSize(n).width <= to.x + 1 && crosses(from, to, n));
  if (!inTheWay.length) return curve(from, to);
  const over = Math.max(6, Math.min(...inTheWay.map((n) => n.y)) - 28 - net.nodes.indexOf(node) * 8);
  const before = { x: Math.max(from.x + 16, Math.min(...inTheWay.map((n) => n.x)) - 8), y: over };
  const after = { x: Math.max(...inTheWay.map((n) => n.x + nodeSize(n).width)) + 8, y: over };
  return `${curve(from, before)}H${after.x}${curve(after, to).replace(/^M[^C]*/, "")}`;
}
export const outputPath = (net, node, end) => route(net, node, outputTip(node), end);

// The wires from neurons into their ŷ; none until wired.
function outputWires(net, width, height) {
  return net.wired.flatMap((_, k) => {
    const final = finalNode(net, k);
    if (!final) return [];
    const end = { x: outputLeft(width), y: outputTop(net, height) + (k + 0.5) * CELL_HEIGHT };
    const d = outputPath(net, final, end);
    return [svgElement("g", { class: "nn-link", "data-unwire": k },
      svgElement("path", { class: "nn-hit", d }),
      svgElement("path", { class: "nn-wire nn-yhat", d }),
      svgElement("path", { class: "nn-wire nn-yhat", d: `M${end.x} ${end.y}${HEAD}` }))];
  });
}

// Each output ŷ of the network, and its target y beside it.
function outputBlock(net, width, height, pending, chosen) {
  const left = outputLeft(width);
  const top = outputTop(net, height);
  const rows = net.wired.map((_, k) => ({ k, y: top + k * CELL_HEIGHT, ...outputOutcome(net, k) }));
  return [
    ...rows.map(({ k, y, final, yHat }) => svgElement("g", { class: `nn-target${pending ? " is-pending" : ""}`, "data-yhat": k },
      ...outputCell(left, y, hatName(net, k), final ? resultText(final, yHat) : "—", "yhat"))),
    dataGroup("y", chosen,
      ...rows.flatMap(({ k, y }) => outputCell(targetLeft(width), y, targetName(net, k), format(currentRow(net).y[k]), "xy")),
      dataGear(targetLeft(width) + 8, top - 13, "y"),
      text(targetLeft(width) + 22, top - 9, "target", "nn-label nn-xy nn-start nn-data-title")),
    text(left + OUTPUT_WIDTH / 2, top - 9, "prediction", "nn-label nn-yhat nn-data-title"),
  ];
}

// The values of the whole network as [name, value, kind]: each output, then the loss of them all.
export function networkValues(net) {
  const { loss } = outcome(net);
  return [
    ...net.wired.flatMap((_, k) => {
      const { final, yHat, error } = outputOutcome(net, k);
      const n = outputNumber(net, k);
      return [
        [`${hatName(net, k)} (prediction)`, final ? resultText(final, yHat) : "—", "yhat"],
        [`${targetName(net, k)} (target)`, format(currentRow(net).y[k]), "xy"],
        [`error${n}`, final ? resultText(final, error) : "—", ""],
      ];
    }),
    ["loss", loss === null ? "—" : format(loss, 4), ""],
  ];
}

// ŷ and y have their cells; the error of a single output and the loss stand in the top right corner,
// equals signs under one another. With several outputs the errors are left to the formulas below.
function summary(net, width) {
  const equalsAt = width - 72;
  const shown = networkValues(net).filter(([name]) => name === "loss" || name === "error");
  return svgElement("g", { class: "nn-summary" }, ...shown.flatMap(([name, value, kind], i) => {
    const colour = kind && ` nn-${kind}`;
    const y = 20 + i * 17;
    return [text(equalsAt - 4, y, name, `nn-label nn-end${colour}`), text(equalsAt, y, `= ${value}`, `nn-label nn-start${colour}`)];
  }));
}

// One line, like the other hints, so the canvas does not jump between the two clicks of a connection.
// The side panel and the gap before it, and how small the drawing may get beside them.
// Enlarged, the network's graph gets this share of the row, within these bounds and the window's
// height; small, as it stands beside the canvas, half of that.
const PANEL_SHARE = 0.36;
const PANEL_MIN = 360;
const PANEL_HEIGHT = 0.68;
const SMALL_MIN = 200;
const PANEL_GAP = 28;
const MIN_SCALE = 0.8;

const HELP = "Connect x: click or drag an x cell to any input. Click a link to remove it.";
// With several neurons; kept short so the hint stays on one line.
const HELP_TWO = "Connect: x or h to an input, h to ŷ. Click a link to remove it.";
const UNWIRED = "No ŷ yet: click h, then ŷ (or drag).";
const UNLINKED = " Connect x cells to inputs.";
const START = "Press Add neuron to start.";

export function mount({ canvas, result, hint, addButton, removeButton, linkButton, unlinkButton, resetButton, dataButton, table, popup, panel }) {
  // Storage may be blocked or full; the page then works without keeping anything.
  const stored = (action) => {
    try {
      return action(globalThis.localStorage);
    } catch {
      return null;
    }
  };
  let net = restore(stored((storage) => storage.getItem(STORAGE_KEY))) ?? createNetwork();
  const save = () => stored((storage) => storage.setItem(STORAGE_KEY, JSON.stringify(serialize(net))));
  // None after a click on the empty canvas, or a second one on the selected neuron.
  let selected = net.nodes.at(-1) ?? null;
  // The selected column of data, "x" or "y"; never at the same time as a neuron.
  let chosen = null;
  let settledWidth = null;
  // The neuron whose output was clicked, waiting for an input to feed.
  let pending = null;
  // The x cell that was clicked, waiting for an input to take it.
  let picked = null;
  // A neuron being moved, or a link being dragged out of an output.
  let gesture = null;
  let rowsFor = "";
  // The input whose influence the neuron's graph shows; the first one is its x axis.
  let shownInput = 1;
  let view = HOME_VIEW;
  let tableFor = "";
  const tableBody = table.querySelector(".nn-table-body");

  const find = (selector) => panel.querySelector(selector);
  // The neuron's own settings live in its popup, the graphs in the side panel.
  const learnedRows = popup.querySelector(".nn-learned-rows");
  const activationSelect = popup.querySelector("#nn-f");
  const nameField = popup.querySelector("#nn-name");
  const portById = (id) => net.nodes.flatMap(inputs).find((p) => p.id === id);
  // The size of the drawing in its own units, and how much it is scaled to show on the canvas.
  const space = () => {
    const box = canvas.getBoundingClientRect();
    const { world, scale } = fit(net, box.width);
    return { box, scale, width: world, height: box.height / (scale || 1) };
  };
  const pointOf = (event) => {
    const { box, scale } = space();
    return { x: (event.clientX - box.left) / scale, y: (event.clientY - box.top) / scale };
  };
  const work = canvas.closest(".nn-work");
  // The side panel goes below the canvas when beside it the drawing would be shrunk too far.
  const placePanel = () => {
    const big = Math.max(PANEL_MIN, Math.min(work.clientWidth * PANEL_SHARE, window.innerHeight * PANEL_HEIGHT));
    const side = Math.max(SMALL_MIN, big / 2);
    work.style.setProperty("--nn-big", `${Math.round(big)}px`);
    work.style.setProperty("--nn-panel", `${Math.round(side)}px`);
    work.classList.toggle("is-wide", work.clientWidth - side - PANEL_GAP < layoutWidth(net) * MIN_SCALE);
  };

  // Every line that ends at a neuron: what has to be redrawn around one being dragged.
  const wires = (width, height) => [...outputWires(net, width, height), ...dataLinks(net, height), ...links(net)];

  // While a neuron is dragged only it and its lines change, so nothing else is rebuilt.
  function follow() {
    const { node } = gesture;
    const { width, height } = space();
    canvas.querySelector(`.nn-node[data-id="${node.id}"]`).setAttribute("transform", `translate(${node.x} ${node.y})`);
    const drawn = canvas.querySelectorAll(".nn-wires path");
    wires(width, height).flatMap((link) => [...link.querySelectorAll("path")]).forEach((path, i) => {
      const d = path.getAttribute("d");
      if (drawn[i].getAttribute("d") !== d) drawn[i].setAttribute("d", d);
    });
  }

  // A pointer may report many times a frame; the drawing is brought up to date once.
  let frame = 0;
  function catchUp() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (gesture && gesture.type !== "move") draw();
  }

  function draw(put = replace) {
    // A hidden tab has no size: clamping to it would push every neuron into the corner.
    if (!canvas.getBoundingClientRect().width) return;
    placePanel();
    const { width, height, scale } = space();
    // A neuron being dragged may pass over the other; they part when it is dropped.
    if (gesture?.type !== "move") {
      const wide = canvas.getBoundingClientRect().width;
      settle(net, width, height, wide !== settledWidth);
      settledWidth = wide;
    }
    // While dragging, the canvas is its own layer, so that the rest of the page is not repainted.
    canvas.classList.toggle("is-dragging", gesture?.type === "move");
    const connecting = pending !== null || gesture?.type === "wire";
    const groups = net.nodes.map((node) => {
      const state = [net.nodes.length > 1 && node === selected && "is-selected", gesture?.type === "move" && gesture.node === node && "is-dragged"];
      return svgElement("g", { class: ["nn-node", ...state.filter(Boolean)].join(" "), "data-id": node.id, tabindex: 0, role: "button", "aria-label": `Settings of ${nameOf(net, node)}`, transform: `translate(${node.x} ${node.y})` }, ...drawing(net, node, pending, connecting, picked !== null || gesture?.type === "feed"), ...(node === selected ? [gear(8, -12, "Settings", 11)] : []));
    });
    const loose = gesture?.moved && gesture.type !== "move"
      ? [svgElement("path", { class: `nn-wire nn-loose${gesture.type === "wire" ? " nn-yhat" : ""}`, d: curve(gesture.from, gesture.at) })]
      : [];
    const top = net.nodes.length ? [summary(net, width)] : [];
    put(canvas, svgElement("g", { transform: `scale(${scale})` },
      ...zones(width, height), ...top, dataBlock(net, height, picked, chosen), ...outputBlock(net, width, height, pending, chosen),
      svgElement("g", { class: "nn-wires" }, ...wires(width, height)), ...groups, ...loose));
  }

  function renderResult(put = replace) {
    const side = (className, pieces) => element("span", { className }, ...pieces.flatMap(({ text, kind }) => (kind ? [element("span", { className: `nn-${kind}` }, ...variables(text, span))] : variables(text, span))));
    // The first groups are the neurons', in the order of the working; the selected one's is outlined,
    // as its box is on the canvas.
    const chain = inOrder(net);
    put(result, ...formulaGroups(net).map((group, i) => {
      const made = element("div", { className: "nn-eq" }, ...group.map((line) => {
        const [left, right] = sides(line);
        return element("output", {}, side("nn-lhs", left), side("nn-rhs", right));
      }));
      if (chain[i]) made.dataset.node = chain[i].id;
      else made.classList.add("nn-eq-out");
      if (chain[i] && chain[i] === selected && chain.length > 1) made.classList.add("is-selected");
      return made;
    }));
  }

  // One row of controls per learned number; the data is edited in the table.
  function buildRow({ key, label, target, prop, limit, kind }) {
    const row = document.createElement("div");
    row.className = `nn-row nn-${kind}`;
    row.innerHTML = `<span class="nn-name"><label for="nn-${key}"><span class="nn-var">${label[0]}</span>${label.slice(1)}</label> = <output for="nn-${key}"></output></span>
      <button type="button" data-step="-1" aria-label="Decrease ${label}">−</button>
      <input type="range" id="nn-${key}" min="${-limit}" max="${limit}" step="0.1">
      <button type="button" data-step="1" aria-label="Increase ${label}">+</button>`;
    const slider = row.querySelector("input");
    const set = () => {
      target[prop] = Number(slider.value);
      slide();
    };
    slider.addEventListener("input", set);
    slider.addEventListener("change", save);
    for (const button of row.querySelectorAll("[data-step]")) {
      button.addEventListener("click", () => {
        if (button.dataset.step === "1") slider.stepUp();
        else slider.stepDown();
        set();
        save();
      });
    }
    return row;
  }

  // The rows are rebuilt only when they change, so a slider is never replaced while it is being dragged.
  // Their values are set on every render, so that an open popup follows whatever changes them.
  function renderPanel() {
    const list = parameters(net, selected).filter((p) => p.learned);
    const off = (p) => p.kind === "w" && p.port.cut && !p.port.from;
    const wanted = [selected.id, ...list.map((p) => `${p.key}:${Boolean(off(p))}`)].join();
    if (wanted !== rowsFor) {
      rowsFor = wanted;
      learnedRows.replaceChildren(...list.map((p) => {
        const row = buildRow(p);
        const index = p.kind === "w" ? inputs(selected).indexOf(p.port) : 0;
        if (index > 0) {
          const show = () => {
            if (shownInput === index) return;
            shownInput = index;
            renderGraphs();
          };
          row.addEventListener("pointerenter", show);
          row.addEventListener("focusin", show);
        }
        if (off(p)) {
          for (const control of row.querySelectorAll("button, input")) control.disabled = true;
          row.title = "No link: the input is 0.";
        }
        return row;
      }));
    }
    for (const { key, target, prop } of list) {
      popup.querySelector(`#nn-${key}`).value = target[prop];
      popup.querySelector(`output[for="nn-${key}"]`).textContent = format(target[prop]);
    }
    activationSelect.value = selected.activation;
    nameField.placeholder = `neuron ${net.nodes.indexOf(selected) + 1}`;
    if (nameField.readOnly) nameField.value = selected.name ?? "";
  }

  const element = (name, properties, ...children) => {
    const made = Object.assign(document.createElement(name), properties);
    made.append(...children);
    return made;
  };
  // The control at [row, column] of the table: a cell, a row number, or a column's remove button.
  const tableAt = (r, c) => tableBody.querySelector(`[data-at="${r},${c}"]`);

  // The x column picked by its header, or the whole row picked by its number: only it offers to be
  // removed. Editing a cell picks neither.
  let selectedColumn = null;
  let pickedRow = null;
  const pickWhole = (column, row) => {
    if (selectedColumn === column && pickedRow === row) return;
    selectedColumn = column;
    pickedRow = row;
    renderTable();
  };
  // The "+" of a line between columns shows while the pointer is near that line, anywhere down the table.
  tableBody.addEventListener("pointermove", (event) => {
    for (const insert of tableBody.querySelectorAll(".nn-insert")) {
      const box = insert.getBoundingClientRect();
      insert.classList.toggle("is-near", Math.abs(event.clientX - box.left - box.width / 2) <= 9);
    }
  });
  tableBody.addEventListener("pointerleave", () => {
    for (const insert of tableBody.querySelectorAll(".nn-insert")) insert.classList.remove("is-near");
  });

  // A change of shape replaces the table, so the cursor is then put back by hand.
  function reshape(change, focus) {
    selectedColumn = pickedRow = null;
    change();
    tableFor = "";
    render();
    const [r, c] = focus();
    (tableAt(r, c) ?? tableBody.querySelector(".nn-add-row")).focus();
  }

  function onKey(event, at) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const control = event.target;
    const typing = control.type === "text";
    // Left and right move within the text first; with all of it selected they move between cells.
    if (typing && event.key === "ArrowLeft" && control.selectionStart > 0) return;
    if (typing && event.key === "ArrowRight" && control.selectionEnd < control.value.length) return;
    // Buttons keep their own Enter and Tab.
    if (!typing && !event.key.startsWith("Arrow")) return;
    const next = nextCell(event.key, event.shiftKey, at, net.data.rows.length, columns(net) + outputs(net));
    if (!next) return;
    const target = tableAt(...next) ?? (next[0] === net.data.rows.length ? tableBody.querySelector(".nn-add-row") : null);
    if (!target || target.disabled) {
      if (event.key !== "Tab") event.preventDefault();
      return;
    }
    event.preventDefault();
    target.focus();
  }

  const placed = (control, r, c) => {
    control.dataset.at = `${r},${c}`;
    control.addEventListener("keydown", (event) => onKey(event, [r, c]));
    return control;
  };
  const button = (className, label, content, action) => {
    const made = element("button", { type: "button", className, title: label, ariaLabel: label }, content);
    made.addEventListener("click", action);
    return made;
  };
  const selectRow = (r) => {
    if (net.data.row === r) return;
    net.data.row = r;
    render();
  };

  // Directly above each column, its label; a click turns it into a text field.
  function buildLabel(c, name) {
    const plate = button("nn-plate", `Label of ${name}`, "", () => edit(true));
    const field = element("input", { type: "text", className: "nn-plate-field", maxLength: MAX_LABEL, hidden: true, ariaLabel: `Label of ${name}` });
    let editing = false;
    const edit = (on) => {
      editing = on;
      field.value = labelOf(net, c);
      field.hidden = !on;
      plate.hidden = on;
      if (on) {
        field.focus();
        field.select();
      }
    };
    const finish = (keep) => {
      if (!editing) return;
      if (keep) setLabel(net, c, field.value);
      edit(false);
      render();
    };
    field.addEventListener("blur", () => finish(true));
    field.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== "Escape") return;
      event.preventDefault();
      finish(event.key === "Enter");
      plate.focus();
    });
    return element("td", {}, plate, field);
  }

  // One row per example. It is rebuilt only when its shape changes, so typing keeps the cursor.
  function buildTable() {
    const count = columns(net);
    const names = [...Array.from({ length: count }, (_, i) => `x${subscript(i + 1)}`), ...net.wired.map((_, k) => targetName(net, k))];
    // Only the first y column has the rule that parts the y from the x.
    const columnClass = (c) => (c === count ? "nn-y" : "");
    // Both kinds of column are added after a column of their own kind, and any but the last one removed.
    const heads = names.map((name, c) => {
      const x = c < count;
      const [index, size, max, add, drop] = x
        ? [c, count, MAX_INPUTS, addInput, removeInput]
        : [c - count, outputs(net), MAX_OUTPUTS, addOutput, removeOutput];
      const title = element("span", { className: "nn-xy" }, ...variables(name, span));
      const pickColumn = button("nn-col", `Select column ${name}`, "", () => pickWhole(selectedColumn === c ? null : c, null));
      pickColumn.append(title);
      const remove = button("nn-remove-one nn-remove-column", `Remove ${name}`, trash(), () => reshape(() => drop(net, index), () => [-1, c - index + Math.min(index, size - 2)]));
      remove.disabled = size <= 1;
      const head = element("th", { scope: "col", className: columnClass(c) }, placed(pickColumn, -1, c), remove);
      // On the line after the column, a "+" that puts a new column there.
      if (size < max) {
        const where = index + 1 < size ? `between ${name} and ${names[c + 1]}` : `after ${name}`;
        head.append(button("nn-insert", `Add ${x ? "input" : "output"} ${where}`, "+", () => reshape(() => add(net, index + 1), () => [net.data.row, c + 1])));
      }
      return head;
    });
    const rows = net.data.rows.map((row, r) => {
      const pick = button("nn-pick", `Use example ${r + 1}`, String(r + 1), () => {
        selectRow(r);
        pickWhole(null, pickedRow === r ? null : r);
      });
      const remove = button("nn-remove-one", `Remove example ${r + 1}`, trash(), () => reshape(() => removeRow(net, r), () => [Math.min(r, net.data.rows.length - 1), -1]));
      remove.disabled = net.data.rows.length <= 1;
      const cells = names.map((name, c) => {
        const [target, prop] = c < count ? [row.x, c] : [row.y, c - count];
        const field = element("input", { type: "text", inputMode: "decimal", autocomplete: "off", className: "nn-xy", value: target[prop], ariaLabel: `${name} of example ${r + 1}` });
        field.addEventListener("focus", () => {
          pickWhole(null, null);
          field.select();
          selectRow(r);
        });
        // A click selects the whole number, so that typing replaces it.
        field.addEventListener("click", () => field.select());
        field.addEventListener("input", () => {
          const value = parseCell(field.value, DATA_LIMIT);
          if (value === null) return;
          // Past the limit the cell shows what was taken, not what was typed.
          if (parseCell(field.value, Infinity) !== value) field.value = value;
          target[prop] = value;
          render();
        });
        field.addEventListener("blur", () => (field.value = target[prop]));
        return element("td", { className: columnClass(c) }, placed(field, r, c));
      });
      return element("tr", {}, element("th", { scope: "row" }, placed(pick, r, -1), remove), ...cells);
    });
    const addOne = button("nn-add-one nn-add-row", "Add example", "+", () => reshape(() => addRow(net), () => [net.data.row, 0]));
    const labels = names.map((name, c) => buildLabel(c, name));
    tableBody.replaceChildren(
      element("table", {}, element("thead", {},
        element("tr", { className: "nn-labels" }, element("td", {}), ...labels),
        element("tr", {}, element("td", { className: "nn-corner" }), ...heads)), element("tbody", {}, ...rows),
        element("tfoot", {}, element("tr", {}, element("th", {}, addOne)))),
    );
  }

  function renderTable() {
    if (table.hidden) return;
    const shape = `${net.data.rows.length}:${columns(net)}:${outputs(net)}`;
    if (shape !== tableFor) {
      tableFor = shape;
      buildTable();
    }
    tableBody.querySelectorAll(".nn-plate").forEach((plate, c) => {
      const label = labelOf(net, c);
      plate.textContent = label || "+ label";
      plate.classList.toggle("is-empty", !label);
    });
    tableBody.querySelectorAll("tr:not(.nn-labels)").forEach((line) => {
      [...line.children].slice(1).forEach((cell, c) => cell.classList.toggle("is-col", c === selectedColumn));
    });
    tableBody.querySelectorAll(".nn-col").forEach((head, c) => head.setAttribute("aria-pressed", String(c === selectedColumn)));
    tableBody.querySelectorAll("tbody tr").forEach((line, r) => {
      const row = net.data.rows[r];
      line.classList.toggle("is-selected", r === net.data.row);
      line.classList.toggle("is-row", r === pickedRow);
      line.querySelector(".nn-pick").setAttribute("aria-pressed", String(r === net.data.row));
      line.querySelectorAll("input").forEach((field, c) => {
        if (field !== document.activeElement) field.value = c < row.x.length ? row.x[c] : row.y[c - row.x.length];
      });
    });
  }

  // The network's graph is a bare plane for now; the selected neuron's is in its popup.
  function renderGraphs(put = replace, only) {
    const show = (figure, graph, shown) => {
      put(figure.querySelector("svg"), ...plot(graph, shown));
      figure.querySelector(".nn-home").hidden = shown === HOME_VIEW;
    };
    if (only !== "neuron") show(panel.querySelector("[data-graph=network]"), { xName: "x₁", yName: "ŷ", points: [], dot: null }, net.view ?? HOME_VIEW);
    put(panel.querySelector(".nn-scale"), scaleLabel(net.view ?? HOME_VIEW));
    if (only === "network" || !selected) return;
    const graph = neuronGraph(net, selected, shownInput, view);
    const figure = popup.querySelector("[data-graph=neuron]");
    show(figure, graph, view);
    put(figure.querySelector("ul"), ...(graph.legend ?? []).map(([key, label]) => element("li", { className: `nn-key-${key}`, textContent: label })));
    put(figure.querySelector("p"), [graph.held && "Other inputs held at their values.", graph.note].filter(Boolean).join(" "));
  }

  // A slider changes only its own neuron: write what differs and save when it is let go.
  // Browsers send one input event a frame, so no throttling is needed.
  function slide() {
    draw(patch);
    renderPanel();
    renderResult(patch);
    renderGraphs(patch);
  }
  function render(problem) {
    const any = net.nodes.length > 0;
    if (selected && !net.nodes.includes(selected)) selected = net.nodes.at(-1) ?? null;
    if (selected) chosen = null;
    if (!selected) closeSettings();
    if (!net.nodes.includes(pending)) pending = null;
    if (picked >= columns(net)) picked = null;
    addButton.disabled = net.nodes.length >= MAX_NEURONS;
    removeButton.disabled = !any;
    panel.hidden = !any;
    linkButton.disabled = !dataPorts(net).some((p) => p.cut);
    unlinkButton.disabled = !dataPorts(net).some((p) => !p.cut);
    hint.hidden = false;
    const two = net.nodes.length > 1;
    const next = two ? "Now click ŷ, or an input of another neuron." : "Now click ŷ.";
    const unwired = dataPorts(net).some((p) => !p.cut) ? UNWIRED : UNWIRED + UNLINKED;
    hint.textContent = problem || (picked !== null ? `Now click an input to take x${subscript(picked + 1)}.` : !any ? START : pending ? next : !finalNode(net) ? unwired : two ? HELP_TWO : HELP);
    // A box grows with its inputs, so make room for it.
    canvas.style.minHeight = `${Math.max(300, columns(net) * CELL_HEIGHT + 44, outputs(net) * CELL_HEIGHT + 100, ...net.nodes.map((n) => nodeSize(n).height + TAIL_LENGTH + 16 + (net.nodes.length - 1) * 60))}px`;
    draw();
    save();
    renderTable();
    if (!any) return result.replaceChildren();
    if (selected) renderPanel();
    renderResult();
    renderGraphs();
  }

  // The settings of the selected neuron, beside its box, inside the canvas.
  function openSettings(node) {
    selected = node;
    pending = null;
    table.hidden = true;
    popup.hidden = false;
    shownInput = 1;
    view = HOME_VIEW;
    render();
    popup.scrollTop = 0;
    const { box, scale } = space();
    const right = (node.x + nodeSize(node).width) * scale + 12;
    const left = right + popup.offsetWidth <= box.width ? right : node.x * scale - popup.offsetWidth - 12;
    // It may reach below the canvas, so the page is moved to show it.
    requestAnimationFrame(() => popup.scrollIntoView({ block: "nearest" }));
    Object.assign(popup.style, {
      left: `${Math.max(4, Math.min(left, box.width - popup.offsetWidth - 4))}px`,
      top: `${Math.max(4, Math.min(node.y * scale, box.height - popup.offsetHeight - 4))}px`,
    });
  }
  function closeSettings() {
    endRename(true);
    popup.hidden = true;
  }
  // A mark on the graph's axis selects its row.
  function pickRow(target, keyed) {
    const mark = target.closest("[data-row]");
    if (!mark) return false;
    net.data.row = Number(mark.dataset.row);
    render();
    if (keyed) popup.querySelector(`[data-row="${net.data.row}"]`).focus();
    return true;
  }
  // A graph: drag to move it, wheel or pinch to zoom, double click or the button to go back.
  function pannable(figure, name, current, set, clicked) {
    const graphArea = figure.querySelector("svg");
    const look = (next) => {
      set(next);
      renderGraphs(patch, name);
    };
    // A point of the screen in the units of the 180 square, and the size of one unit on screen.
    const onSquare = ({ x, y }) => {
      const box = graphArea.getBoundingClientRect();
      const unit = box.width / 180;
      return { ux: (x - box.left) / unit, uy: (y - box.top) / unit, unit };
    };
    const dataAt = (point) => {
      const { ux, uy } = onSquare(point);
      return [current().x + ((ux - 90) * current().half) / 80, current().y - ((uy - 90) * current().half) / 80];
    };
    const zoomAt = (point, factor) => look(zoomView(current(), factor, dataAt(point)));
    const pointers = new Map();
    const middle = () => {
      const [a, b = a] = [...pointers.values()];
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, apart: Math.hypot(a.x - b.x, a.y - b.y) };
    };
    let panning = false;
    // A drag ends in a click too; only a press that stayed put counts as one.
    let dragged = false;
    graphArea.addEventListener("click", () => !dragged && clicked?.());
    graphArea.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || pointers.size > 1) return;
      event.preventDefault();
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      dragged = pointers.size > 1;
    });
    graphArea.addEventListener("pointermove", (event) => {
      const last = pointers.get(event.pointerId);
      if (!last) return;
      // A small shake is still a click on a mark.
      if (!panning && pointers.size === 1 && Math.hypot(event.clientX - last.x, event.clientY - last.y) < 4) return;
      panning = dragged = true;
      if (!graphArea.hasPointerCapture(event.pointerId)) graphArea.setPointerCapture(event.pointerId);
      const before = middle();
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const after = middle();
      if (before.apart && after.apart) zoomAt(before, before.apart / after.apart);
      const scale = current().half / (80 * onSquare(after).unit);
      look(clampView({ x: current().x - (after.x - before.x) * scale, y: current().y + (after.y - before.y) * scale, half: current().half }));
    });
    for (const type of ["pointerup", "pointercancel"]) {
      graphArea.addEventListener(type, (event) => {
        pointers.delete(event.pointerId);
        if (!pointers.size) panning = false;
      });
    }
    // The wheel over the graph zooms it and scrolls nothing.
    graphArea.addEventListener("wheel", (event) => {
      event.preventDefault();
      const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
      zoomAt({ x: event.clientX, y: event.clientY }, Math.exp(within(pixels, -300, 300) * 0.0015));
    }, { passive: false });
    graphArea.addEventListener("dblclick", () => look(HOME_VIEW));
    figure.querySelector(".nn-home").addEventListener("click", () => look(HOME_VIEW));
  }
  pannable(popup.querySelector("[data-graph=neuron]"), "neuron", () => view, (next) => (view = next));
  // The network's graph is small beside the canvas and can be enlarged over the page.
  const networkFigure = panel.querySelector("[data-graph=network]");
  const enlarge = networkFigure.querySelector(".nn-enlarge");
  const expand = (on) => {
    if (on === networkFigure.classList.contains("is-expanded")) return;
    // Its place is held, so that nothing on the page moves.
    panel.style.minHeight = on ? `${panel.offsetHeight}px` : "";
    networkFigure.classList.toggle("is-expanded", on);
    enlarge.setAttribute("aria-expanded", on);
    enlarge.title = enlarge.ariaLabel = on ? "Shrink graph" : "Enlarge graph";
    if (on) networkFigure.scrollIntoView({ block: "nearest" });
  };
  enlarge.addEventListener("click", () => expand(!networkFigure.classList.contains("is-expanded")));
  document.addEventListener("pointerdown", (event) => {
    if (!networkFigure.contains(event.target)) expand(false);
  }, true);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") expand(false);
  });
  const keepView = (next) => {
    if (next === HOME_VIEW) delete net.view;
    else net.view = next;
    save();
  };
  pannable(networkFigure, "network", () => net.view ?? HOME_VIEW, keepView, () => expand(true));
  popup.addEventListener("click", (event) => pickRow(event.target));
  popup.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && pickRow(event.target, true)) event.preventDefault();
  });
  popup.querySelector("[data-neuron=close]").addEventListener("click", closeSettings);
  // A press anywhere else, or Escape, closes it.
  document.addEventListener("pointerdown", (event) => {
    if (!popup.contains(event.target)) closeSettings();
  }, true);
  document.addEventListener("keydown", (event) => {
    // A field that took the Escape to drop its edit has prevented it.
    if (event.key !== "Escape" || event.defaultPrevented) return;
    closeSettings();
    if (table.hidden) return;
    table.hidden = true;
    render();
  });
  // The name is only shown until the pencil is pressed; Enter or leaving keeps it, Escape does not.
  const rename = popup.querySelector("[data-neuron=rename]");
  function endRename(keep) {
    if (nameField.readOnly) return;
    nameField.readOnly = true;
    if (keep) selected.name = nameField.value.trim().slice(0, MAX_NAME) || undefined;
    render();
  }
  // Pressing the pencil again must not take the focus from the field.
  rename.addEventListener("mousedown", (event) => event.preventDefault());
  rename.addEventListener("click", () => {
    nameField.readOnly = false;
    nameField.focus();
    nameField.select();
  });
  nameField.addEventListener("blur", () => endRename(true));
  nameField.addEventListener("keydown", (event) => {
    if (nameField.readOnly || (event.key !== "Enter" && event.key !== "Escape")) return;
    event.preventDefault();
    // Escape ends the typing, not the popup.
    event.stopPropagation();
    endRename(event.key === "Enter");
    rename.focus();
  });
  const nodeOf = (group) => net.nodes.find((n) => n.id === group.dataset.id);
  canvas.addEventListener("click", (event) => {
    if (!event.target.closest(".nn-gear")) return;
    const group = event.target.closest(".nn-node");
    if (group) return openSettings(nodeOf(group));
    table.hidden = !table.hidden;
    render();
  });
  result.addEventListener("click", (event) => {
    const id = event.target.closest("[data-node]")?.dataset.node;
    const node = net.nodes.find((n) => n.id === id);
    if (!node || node === selected) return;
    selected = node;
    pending = picked = null;
    render();
  });
  canvas.addEventListener("keydown", (event) => {
    canvas.classList.remove("is-pointed");
    const side = event.target.closest("[data-gear]")?.dataset.gear;
    if (side && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      table.hidden = !table.hidden;
      render();
      // The drawing is rebuilt: give the focus back.
      return canvas.querySelector(`[data-gear="${side}"]`)?.focus();
    }
    const group = event.target.closest(".nn-node");
    const knob = event.target.closest("[data-tune]");
    if (knob && event.key in ARROW_STEPS && !knob.classList.contains("is-off")) {
      event.preventDefault();
      const node = nodeOf(group);
      const { target, prop, limit } = parameters(net, node).find((p) => p.key === knob.dataset.tune);
      if (selected !== node) {
        selected = node;
        render();
        tuneAt(node, knob.dataset.tune).focus({ preventScroll: true });
      }
      if (setTuned(node, knob.dataset.tune, tuned(target[prop], ARROW_STEPS[event.key], limit))) save();
      return;
    }
    if (!group || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    openSettings(nodeOf(group));
    rename.focus();
  });

  function join(source, port) {
    pending = picked = null;
    const problem = connect(net, source, port);
    render(problem);
  }

  function attach(port, column) {
    pending = picked = null;
    feed(port, column);
    render();
  }

  function wire(source, target) {
    pending = picked = null;
    wireOutput(net, source, Number(target.dataset.yhat));
    render();
  }

  // The end of a press on an x cell or on a stub. A click on a cell picks its x for the input clicked
  // next; a click on a stub links the picked x, else the x of its own number.
  function drop({ type, moved, column, port }, under) {
    if (!moved) {
      if (type === "stub") return attach(port, picked ?? port.slot);
      picked = picked === column ? null : column;
      chosen = picked === null ? null : "x";
      selected = pending = null;
      return render();
    }
    if (type === "stub") {
      const cell = under?.closest("[data-column]");
      return cell ? attach(port, Number(cell.dataset.column)) : render();
    }
    const stub = under?.closest(".nn-stub");
    const input = under?.closest("[data-in]");
    const node = under?.closest(".nn-node");
    // Dropped on a neuron's body, an x goes to the input of its own number.
    const target = stub ? portById(stub.dataset.toggle) : input ? portById(input.dataset.in)
      : node && inputs(net.nodes.find((n) => n.id === node.dataset.id))[column];
    return target ? attach(target, column) : render();
  }

  addButton.addEventListener("click", () => {
    const node = addNeuron(net);
    selected = node;
    render();
    const { width, height } = space();
    place(net, node, width, height);
    draw();
    save();
  });

  removeButton.addEventListener("click", () => {
    gesture = null;
    removeNeuron(net, selected ?? net.nodes.at(-1));
    closeSettings();
    render();
  });

  for (const [button, change] of [[linkButton, linkAll], [unlinkButton, unlinkAll]]) {
    button.addEventListener("click", () => {
      change(net);
      render();
    });
  }
  resetButton.addEventListener("click", () => {
    net = createNetwork();
    selected = chosen = pending = picked = gesture = null;
    rowsFor = tableFor = "";
    table.hidden = true;
    closeSettings();
    render();
    stored((storage) => storage.removeItem(STORAGE_KEY));
  });
  // The cells on the canvas open the table too; the button serves the keyboard.
  dataButton.addEventListener("click", () => {
    table.hidden = !table.hidden;
    render();
  });
  table.querySelector("[data-table=close]").addEventListener("click", () => {
    table.hidden = true;
    render();
  });
  activationSelect.addEventListener("change", () => {
    selected.activation = activationSelect.value;
    render();
  });

  // Sets one weight or bias of a neuron from the drawing; what shows it follows.
  function setTuned(node, key, value) {
    const { target, prop } = parameters(net, node).find((p) => p.key === key);
    if (target[prop] === value) return false;
    target[prop] = value;
    slide();
    return true;
  }
  const tuneAt = (node, key) => canvas.querySelector(`.nn-node[data-id="${node.id}"] [data-tune="${key}"]`);

  canvas.addEventListener("pointerdown", (event) => {
    if (gesture || event.button !== 0) return;
    const link = event.target.closest(".nn-link");
    const input = event.target.closest("[data-in]");
    const output = event.target.closest("[data-out]");
    const group = event.target.closest(".nn-node");
    event.preventDefault();
    // Neither a drag nor a selection: the click that follows opens the popup.
    if (event.target.closest(".nn-gear")) return;
    const cell = event.target.closest("[data-column]");
    const stub = event.target.closest(".nn-stub");
    const drag = (type, from, more) => {
      const at = pointOf(event);
      gesture = { type, from, pointerId: event.pointerId, start: at, at, moved: false, ...more };
      canvas.setPointerCapture(event.pointerId);
    };
    if (input && picked !== null) {
      attach(portById(input.dataset.in), picked);
    } else if (stub && picked !== null) {
      attach(portById(stub.dataset.toggle), picked);
    } else if (cell) {
      const box = cell.querySelector("rect");
      drag("feed", { x: DATA_X + DATA_WIDTH, y: Number(box.getAttribute("y")) + CELL_HEIGHT / 2 }, { column: Number(cell.dataset.column) });
    } else if (stub && !pending) {
      const port = portById(stub.dataset.toggle);
      const node = net.nodes.find((n) => n.ports.includes(port));
      drag("stub", { x: node.x - STUB, y: node.y + port.y }, { port });
    } else if (event.target.closest(".nn-data-block")) {
      const { side } = event.target.closest(".nn-data-block").dataset;
      chosen = chosen === side ? null : side;
      selected = pending = picked = null;
      render();
    } else if (link && "unwire" in link.dataset) {
      unwireOutput(net, Number(link.dataset.unwire));
      render();
    } else if (pending && event.target.closest("[data-yhat]")) {
      wire(pending, event.target.closest("[data-yhat]"));
    } else if (link?.dataset.toggle) {
      toggleLink(portById(link.dataset.toggle));
      render();
    } else if (link) {
      disconnect(portById(link.dataset.link));
      render();
    } else if (input && pending) {
      join(pending, portById(input.dataset.in));
    } else if (group && event.target.closest("[data-tune]")) {
      // On a weight or the bias, a drag sideways sets it and the neuron stays where it is.
      const node = net.nodes.find((n) => n.id === group.dataset.id);
      const key = event.target.closest("[data-tune]").dataset.tune;
      const off = event.target.closest(".is-off");
      selected = node;
      pending = picked = null;
      render();
      if (off) return;
      const { target, prop, limit } = parameters(net, node).find((p) => p.key === key);
      gesture = { type: "tune", node, key, limit, value: target[prop], x: event.clientX, pointerId: event.pointerId, start: pointOf(event), moved: false };
      canvas.classList.add("is-tuning");
      // The focus taken by a press is not shown; a key brings the cue back.
      canvas.classList.add("is-pointed");
      canvas.setPointerCapture(event.pointerId);
      tuneAt(node, key).focus({ preventScroll: true });
    } else if (group) {
      const node = net.nodes.find((n) => n.id === group.dataset.id);
      const at = pointOf(event);
      gesture = { type: output ? "wire" : "move", node, from: { x: node.x + nodeSize(node).width + STUB, y: node.y + nodeSize(node).height / 2 }, pointerId: event.pointerId, start: at, at, dx: at.x - node.x, dy: at.y - node.y, moved: false };
      if (!output) {
        gesture.wasSelected = selected === node;
        selected = node;
        pending = picked = null;
        render();
      }
      canvas.setPointerCapture(event.pointerId);
    } else if (pending || picked !== null) {
      pending = picked = chosen = null;
      render();
    } else if (event.target === canvas && (selected || chosen)) {
      selected = chosen = null;
      render();
    }
  });

  canvas.addEventListener("pointermove", (event) => {
    if (gesture?.pointerId !== event.pointerId) return;
    if (gesture.type === "tune") {
      const { node, key, value, limit, x } = gesture;
      setTuned(node, key, tuned(value, Math.round((event.clientX - x) / TUNE_PIXELS), limit));
      return;
    }
    const at = pointOf(event);
    gesture.at = at;
    gesture.moved ||= Math.hypot(at.x - gesture.start.x, at.y - gesture.start.y) > 4;
    if (gesture.type === "move") {
      const { width, height } = space();
      moveNode(gesture.node, at.x - gesture.dx, at.y - gesture.dy, width, height);
    }
    // A dragged neuron is moved at once: waiting for a frame callback can cost a frame.
    if (gesture.type === "move") follow();
    else frame ||= requestAnimationFrame(catchUp);
  });

  let lastPress = null;
  canvas.addEventListener("pointerup", (event) => {
    if (gesture?.pointerId !== event.pointerId) return;
    // What lies under the pointer is looked up below, so the drawing must not lag behind.
    if (frame) catchUp();
    const { type, node, moved, column, port, wasSelected } = gesture;
    gesture = null;
    if (type === "tune") {
      canvas.classList.remove("is-tuning");
      return save();
    }
    // A press that does not move a neuron only selects it, as the press already did; a second one soon
    // after opens its popup. The browser gives no dblclick here, since the press redraws the neuron.
    if (type === "move") {
      const again = !moved && lastPress?.node === node && event.timeStamp - lastPress.time < DOUBLE_PRESS;
      lastPress = moved || again ? null : { node, time: event.timeStamp };
      if (again) return openSettings(node);
      if (!moved) {
        // A second, unhurried click on the selected neuron lets it go.
        if (wasSelected) selected = null;
        return render();
      }
      const { width, height } = space();
      part(net, node, width, height);
      draw();
      return save();
    }
    if (type === "feed" || type === "stub") return drop({ type, moved, column, port }, document.elementFromPoint(event.clientX, event.clientY));
    if (!moved) {
      pending = pending === node ? null : node;
      picked = null;
      return render();
    }
    const under = document.elementFromPoint(event.clientX, event.clientY);
    const yhat = under?.closest("[data-yhat]");
    if (yhat) return wire(node, yhat);
    const input = under?.closest("[data-in]");
    if (input) return join(node, portById(input.dataset.in));
    pending = null;
    render();
  });

  function cancel(event) {
    if (gesture?.pointerId !== event.pointerId) return;
    gesture = null;
    canvas.classList.remove("is-tuning");
    render();
  }
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("lostpointercapture", cancel);

  // Deferred: drawing may move the panel, which resizes the very canvas observed here.
  new ResizeObserver(() => requestAnimationFrame(() => draw())).observe(canvas);
  render();
}

// How the page looks and the language of the theory: kept apart from the network, so Reset leaves them.
export const PREFS_KEY = "nnDesignerPrefs";
export const THEMES = ["original", "academic", "friendly", "professional"];
export const LANGUAGES = ["en", "ru"];
export function readPrefs(saved) {
  let read;
  try {
    read = JSON.parse(saved);
  } catch {}
  const one = (value, list) => (list.includes(value) ? value : list[0]);
  return { theme: one(read?.theme, THEMES), lang: one(read?.lang, LANGUAGES) };
}
// A theme's typeface is fetched only once it is chosen.
const FONTS = {
  academic: "family=STIX+Two+Text:ital,wght@0,400;0,600;1,400;1,600",
  friendly: "family=Nunito:wght@400;600;700",
  professional: "family=JetBrains+Mono:wght@400;600&family=Inter:wght@400;500",
};

export function mountPrefs({ root, select, theory }) {
  const stored = (action) => {
    try {
      return action(globalThis.localStorage);
    } catch {
      return null;
    }
  };
  const prefs = readPrefs(stored((storage) => storage.getItem(PREFS_KEY)));
  const show = () => {
    const { theme, lang } = prefs;
    if (theme === THEMES[0]) delete root.dataset.nnTheme;
    else root.dataset.nnTheme = theme;
    if (FONTS[theme] && !document.getElementById(`nn-font-${theme}`)) {
      document.head.append(Object.assign(document.createElement("link"), { id: `nn-font-${theme}`, rel: "stylesheet", href: `https://fonts.googleapis.com/css2?${FONTS[theme]}&display=swap` }));
    }
    select.value = theme;
    for (const button of theory.querySelectorAll("button[data-lang]")) button.setAttribute("aria-pressed", String(button.dataset.lang === lang));
    for (const words of theory.querySelectorAll("[data-text]")) words.hidden = words.dataset.text !== lang;
  };
  const keep = (change) => {
    Object.assign(prefs, change);
    show();
    stored((storage) => storage.setItem(PREFS_KEY, JSON.stringify(prefs)));
  };
  select.addEventListener("change", () => keep({ theme: select.value }));
  for (const button of theory.querySelectorAll("button[data-lang]")) button.addEventListener("click", () => keep({ lang: button.dataset.lang }));
  show();
}

export function mountTabs(tablist) {
  const tabs = [...tablist.querySelectorAll("[role=tab]")];
  tablist.addEventListener?.("keydown", (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = tabs[(tabs.indexOf(event.target) + step + tabs.length) % tabs.length];
    next.click();
    next.focus();
  });
  for (const tab of tabs) {
    tab.addEventListener("click", () => {
      for (const each of tabs) {
        each.setAttribute("aria-selected", String(each === tab));
        document.getElementById(each.getAttribute("aria-controls")).hidden = each !== tab;
      }
    });
  }
}

if (typeof document !== "undefined") {
  const tablist = document.querySelector(".nn-tabs");
  if (tablist) {
    mountTabs(tablist);
    mountPrefs({ root: document.documentElement, select: document.getElementById("nn-theme"), theory: document.getElementById("nn-theory") });
    for (const words of document.querySelectorAll(".nn-info, .nn-theory [data-text]")) markStatic(words);
  }
  const canvas = document.getElementById("nn-canvas");
  if (canvas) {
    mount({
      canvas,
      result: document.getElementById("nn-result"),
      hint: document.getElementById("nn-hint"),
      addButton: document.getElementById("nn-add"),
      removeButton: document.getElementById("nn-remove"),
      linkButton: document.getElementById("nn-link-all"),
      unlinkButton: document.getElementById("nn-unlink-all"),
      resetButton: document.getElementById("nn-reset"),
      dataButton: document.getElementById("nn-data-open"),
      table: document.getElementById("nn-table"),
      popup: document.getElementById("nn-neuron"),
      panel: document.getElementById("nn-panel"),
    });
  }
}
