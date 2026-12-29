// How far a neuron's lines reach outside its box: arrows left and right, parameter lines below.
export const WIRE_LENGTH = 80;
export const TAIL_LENGTH = 68;
export const MAX_INPUTS = 10;
// Two neurons, one feeding the other, is as far as the network goes for now.
export const MAX_NEURONS = 2;

export const activations = {
  none: (s) => s,
  relu: (s) => Math.max(0, s),
  sigmoid: (s) => 1 / (1 + Math.exp(-s)),
  // The perceptron's activation. Outdated: its slope is zero, so gradient training cannot use it.
  step: (s) => (s > 0 ? 1 : 0),
};

export const inputs = (node) => node.ports.filter((p) => p.kind === "in");

// The box is small and grows only as far as the labels of its inputs and weights need.
export function nodeSize(node) {
  const count = inputs(node).length;
  return { width: Math.max(130, (count + 1) * 32), height: Math.max(96, (count + 1) * 22) };
}

// Port coordinates are relative to the node's top-left corner.
function layoutPorts(node) {
  const { width, height } = nodeSize(node);
  const list = inputs(node);
  list.forEach((port, i) => Object.assign(port, { x: 0, y: (height * (i + 1)) / (list.length + 1) }));
  Object.assign(node.ports.find((p) => p.kind === "out"), { x: width, y: height / 2 });
}

const inputPort = (node, number, value, weight) => ({ id: `${node.id}-in${number}`, kind: "in", value, weight });

// A node is one neuron. Each weight belongs to its input port, the bias to the neuron itself.
// An input carries its own x, or, once connected, the result of the neuron named in `from`.
export function createNode(id, x, y) {
  const node = { id, x, y, bias: -1, activation: "relu", ports: [] };
  node.ports.push(inputPort(node, 1, 2, 1.5), inputPort(node, 2, 1, -0.5), { id: `${id}-out`, kind: "out" });
  layoutPorts(node);
  return node;
}

// The target is the expected answer of the network: data, not something a neuron has.
export const createNetwork = () => ({ nodes: [], target: 1, lastId: 0 });

export function addNeuron(net) {
  if (net.nodes.length >= MAX_NEURONS) return null;
  const node = createNode(`node${++net.lastId}`, 0, 0);
  net.nodes.push(node);
  return node;
}

export function removeNeuron(net, node) {
  net.nodes = net.nodes.filter((n) => n !== node);
  for (const port of net.nodes.flatMap(inputs)) if (port.from === node.id) delete port.from;
}

// Feeds the result of one neuron into an input of the other. Returns why not, or null once connected.
export function connect(net, source, port) {
  const target = net.nodes.find((n) => n.ports.includes(port));
  if (target === source) return "A neuron cannot feed itself.";
  if (inputs(source).some((p) => p.from === target.id)) return "That would make a loop.";
  // There is one link at most: connecting again moves it.
  for (const other of inputs(target)) delete other.from;
  port.from = source.id;
  // Numbered along the chain: the feeding neuron is the first.
  net.nodes = [source, target];
  return null;
}

export const disconnect = (port) => void delete port.from;

// The neuron that gives the network's answer: the one that is fed, or else the last added.
export const finalNode = (net) => net.nodes.find((n) => inputs(n).some((p) => p.from)) ?? net.nodes.at(-1);

export function addInput(node) {
  const count = inputs(node).length;
  if (count >= MAX_INPUTS) return;
  node.ports.splice(count, 0, inputPort(node, count + 1, 1, 0.5));
  layoutPorts(node);
}

export function removeInput(node) {
  const count = inputs(node).length;
  if (count <= 1) return;
  node.ports.splice(count - 1, 1);
  layoutPorts(node);
}

const sourceOf = (net, port) => net.nodes.find((n) => n.id === port.from);

// A probe puts another value on one input, to see what the neurons would answer; nothing is changed.
export function inputValue(net, port, probe) {
  if (probe?.port === port) return probe.value;
  const source = sourceOf(net, port);
  return source ? evaluate(net, source, probe).yHat : port.value;
}

export function evaluate(net, node, probe) {
  const s = inputs(node).reduce((sum, p) => sum + p.weight * inputValue(net, p, probe), node.bias);
  return { s, yHat: activations[node.activation](s) };
}

export function outcome(net) {
  const { yHat } = evaluate(net, finalNode(net));
  const error = yHat - net.target;
  return { yHat, error, loss: error ** 2 };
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
// With two neurons their sums are told apart by number.
const numberOf = (net, node) => (net.nodes.length > 1 ? subscript(net.nodes.indexOf(node) + 1) : "");
// Only the network's final output is a prediction, ŷ; an inner neuron's output is its activation, a.
export const outputName = (net, node) => (node === finalNode(net) ? "ŷ" : "a");

// The lines under the drawing: sum and activation of each neuron in the order of the chain, then the
// error and the loss. Each line is a list of pieces; the kind marks a weight, the bias or a neuron's output.
export function formula(net) {
  const piece = (text, kind) => ({ text, kind });
  const factor = (n, digits = 2) => (n < 0 ? `(${format(n, digits)})` : format(n, digits));
  const final = finalNode(net);
  const chain = [...net.nodes].sort((a, b) => (a === final) - (b === final));
  const steps = chain.flatMap((node) => {
    const terms = inputs(node).flatMap((p, i) => {
      const source = sourceOf(net, p);
      const value = factor(inputValue(net, p), source ? places(source) : 2);
      return [piece(i ? " + " : ""), piece(factor(p.weight), "w"), piece(" · "), piece(value, source ? "yhat" : undefined)];
    });
    const bias = `${node.bias < 0 ? "−" : "+"} ${format(Math.abs(node.bias))}`;
    const { s, yHat } = evaluate(net, node);
    const work = { none: "S", relu: `max(0, ${format(s)})`, sigmoid: `1 / (1 + e^(${format(-s)}))`, step: `step(${format(s)})` }[node.activation];
    return [
      [piece(`S${numberOf(net, node)} = `), ...terms, piece(" "), piece(bias, "b"), piece(` ${equals(s, 2)} ${format(s)}`)],
      [piece(outputName(net, node), "yhat"), piece(` = ${work.replace("S", `S${numberOf(net, node)}`)} ${equals(yHat, places(node))} `), piece(resultText(node, yHat), "yhat")],
    ];
  });
  const { yHat, error, loss } = outcome(net);
  const hat = piece(outputName(net, final), "yhat");
  const shown = resultText(final, error);
  const squared = shown.startsWith("−") ? `(${shown})` : shown;
  return [
    ...steps,
    [piece("error = "), hat, piece(` − y ${equals(yHat, places(final))} `), piece(resultText(final, yHat), "yhat"), piece(` − ${factor(net.target)} = ${shown}`)],
    [piece("loss = ("), hat, piece(` − y)² ${equals(error, places(final))} ${squared}² = ${format(loss, 4)}`)],
  ];
}

// Keeps the whole drawing, lines included, inside a canvas of the given size.
export function moveNode(node, x, y, width, height) {
  const side = WIRE_LENGTH + 2;
  const box = nodeSize(node);
  node.x = Math.max(side, Math.min(x, width - box.width - side));
  node.y = Math.max(4, Math.min(y, height - box.height - TAIL_LENGTH - 2));
}

// Every adjustable number of one neuron, and where it lives in the data.
export function parameters(net, node) {
  const list = inputs(node).flatMap((port, i) => [
    { key: `x${i + 1}`, label: `x${subscript(i + 1)}`, target: port, prop: "value", limit: 5, kind: "x" },
    { key: `w${i + 1}`, label: `w${subscript(i + 1)}`, target: port, prop: "weight", limit: 3, kind: "w", learned: true },
  ]);
  list.push({ key: "y", label: "y", target: net, prop: "target", limit: 10, kind: "y" });
  list.push({ key: "b", label: "b", target: node, prop: "bias", limit: 5, kind: "b", learned: true });
  return list;
}

// Both graphs run from −GRAPH_LIMIT to GRAPH_LIMIT on each axis, so that a change of w or b shows.
export const GRAPH_LIMIT = 5;

// The answer of a neuron against one input, the other inputs held at their values.
function response(net, node, port) {
  const point = (x) => [x, evaluate(net, node, { port, value: x }).yHat];
  const owner = net.nodes.find((n) => n.ports.includes(port));
  const xName = port.from ? outputName(net, sourceOf(net, port)) : `x${subscript(inputs(owner).indexOf(port) + 1)}`;
  const points = Array.from({ length: GRAPH_LIMIT * 40 + 1 }, (_, i) => point(i / 20 - GRAPH_LIMIT));
  return { xName, yName: outputName(net, node), points, dot: point(inputValue(net, port)), point };
}

export function neuronGraph(net, node) {
  return { ...response(net, node, inputs(node)[0]), held: inputs(node).length > 1 };
}

// The network against the first x of its chain, with the piece the selected neuron has in that curve:
// `active` are the stretches where its ReLU or Step lets something through, `marks` its bend,
// jump or midpoint, where its sum S crosses zero.
export function networkGraph(net, selected) {
  const final = finalNode(net);
  const fed = inputs(final).find((p) => p.from);
  const first = fed ? sourceOf(net, fed) : final;
  const chain = [...new Set([first, final])];
  const port = inputs(first)[0];
  const { point, ...curveOf } = response(net, final, port);
  const graph = { ...curveOf, held: chain.flatMap(inputs).filter((p) => !p.from).length > 1, active: [], marks: [] };
  if (!chain.includes(selected)) return { ...graph, note: "The selected neuron is not connected to the network." };
  const cuts = selected.activation === "relu" || selected.activation === "step";
  const sum = (x) => evaluate(net, selected, { port, value: x }).s;
  let previous = null;
  let run = null;
  for (const [x, y] of graph.points) {
    const s = sum(x);
    if (previous && previous.s > 0 !== s > 0 && selected.activation !== "none") {
      const crossing = point(previous.x + ((x - previous.x) * previous.s) / (previous.s - s));
      graph.marks.push(crossing);
      if (cuts && run) run = void run.push(crossing);
      else if (cuts) graph.active.push((run = [crossing]));
    }
    if (cuts && s > 0) {
      if (!run) graph.active.push((run = []));
      run.push([x, y]);
    }
    previous = { x, s };
  }
  graph.note = {
    relu: "Thick: the selected neuron is at work, its output above 0. ◆ its bend.",
    step: "Thick: the selected neuron outputs 1. ◆ its jump.",
    sigmoid: "◆ the midpoint of the selected neuron.",
    none: "No cut-off: the selected neuron works everywhere.",
  }[selected.activation];
  return graph;
}

function svgElement(name, attributes, ...children) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  element.append(...children);
  return element;
}

const text = (x, y, content, className = "nn-label") => svgElement("text", { class: className, x, y }, content);

// A square of 180 units: the axes cross in the middle, 16 units to one.
function plot({ xName, yName, points, dot, active = [], marks = [] }) {
  const scale = 80 / GRAPH_LIMIT;
  const at = ([x, y]) => [90 + x * scale, 90 - y * scale];
  const line = (className, list) => svgElement("polyline", { class: className, points: list.map((p) => at(p).join()).join(" ") });
  const grid = Array.from({ length: 2 * GRAPH_LIMIT + 1 }, (_, i) => 10 + i * scale).map((g) => `M${g} 10V170M10 ${g}H170`).join("");
  const diamond = (p) => svgElement("path", { class: "nn-mark", d: `M${at(p).join(" ")}m0 -5l5 5l-5 5l-5 -5z` });
  const [dotX, dotY] = at(dot);
  const inside = dot.every((v) => Math.abs(v) <= GRAPH_LIMIT);
  return [
    svgElement("path", { class: "nn-grid", d: grid }),
    svgElement("path", { class: "nn-axis", d: "M10 90H170M90 10V170" }),
    text(10, 101, `−${GRAPH_LIMIT}`, "nn-start"),
    text(170, 101, `${GRAPH_LIMIT}`, "nn-end"),
    text(86, 18, `${GRAPH_LIMIT}`, "nn-end"),
    text(86, 169, `−${GRAPH_LIMIT}`, "nn-end"),
    text(170, 84, xName, "nn-end"),
    text(95, 18, yName, "nn-start"),
    // A nested svg cuts off whatever leaves the square.
    svgElement("svg", { x: 10, y: 10, width: 160, height: 160, viewBox: "10 10 160 160" },
      line("nn-graph", points), ...active.map((run) => line("nn-active", run)), ...marks.map(diamond)),
    ...(inside ? [svgElement("circle", { class: "nn-dot", cx: dotX, cy: dotY, r: 4 })] : []),
  ];
}

const activationNames = { none: "none", relu: "ReLU", sigmoid: "Sigmoid", step: "Step *" };

const HEAD = "m-9 -4l9 4l-9 4";

function drawing(net, node, pending) {
  const { yHat } = evaluate(net, node);
  const list = inputs(node);
  const { width, height } = nodeSize(node);
  const middle = height / 2;
  const feeds = net.nodes.some((n) => inputs(n).some((p) => p.from === node.id));
  const arrows = list.filter((p) => !p.from).map((p) => `M${-WIRE_LENGTH} ${p.y}H0${HEAD}`).join("");
  const parts = [
    svgElement("path", { class: "nn-wire", d: arrows }),
    svgElement("path", { class: "nn-wire nn-yhat", d: `M${width} ${middle}h${WIRE_LENGTH}${feeds ? "" : HEAD}` }),
    svgElement("rect", { class: "nn-body", width, height, rx: 14 }),
    text(width / 2, middle + 5, `f: ${activationNames[node.activation]}`),
    text(width + WIRE_LENGTH / 2, middle - 7, `${outputName(net, node)} = ${resultText(node, yHat)}`, "nn-label nn-yhat"),
  ];
  list.forEach((port, i) => {
    const source = sourceOf(net, port);
    const value = source ? resultText(source, inputValue(net, port)) : format(port.value);
    const name = source ? outputName(net, source) : `x${subscript(i + 1)}`;
    parts.push(text(-WIRE_LENGTH / 2 - 4, port.y - 5, `${name} = ${value}`, source ? "nn-label nn-yhat" : "nn-label"));
  });
  // Learned parameters hang below the box as lines ending in a knob, the bias last.
  const learned = parameters(net, node).filter((p) => p.learned);
  learned.forEach((parameter, i) => {
    const x = (width * (i + 0.5)) / learned.length;
    const under = `nn-label nn-${parameter.kind}`;
    parts.push(
      svgElement("path", { class: `nn-tail nn-${parameter.kind}`, d: `M${x} ${height}v26` }),
      svgElement("circle", { class: `nn-tail nn-knob nn-${parameter.kind}`, cx: x, cy: height + 31, r: 5 }),
      text(x, height + 49, parameter.label, under),
      text(x, height + 64, format(parameter.target[parameter.prop]), under),
    );
  });
  // Areas to connect with: the output of a neuron and each free input.
  if (net.nodes.length > 1) {
    const out = `nn-hit${pending === node ? " is-pending" : ""}`;
    parts.push(svgElement("rect", { class: out, "data-out": node.id, x: width, y: middle - 22, width: WIRE_LENGTH, height: 29 }));
    for (const port of list.filter((p) => !p.from)) {
      parts.push(svgElement("rect", { class: "nn-hit", "data-in": port.id, x: -WIRE_LENGTH, y: port.y - 16, width: WIRE_LENGTH, height: 20 }));
    }
  }
  return parts;
}

const outputTip = (node) => ({ x: node.x + nodeSize(node).width + WIRE_LENGTH, y: node.y + nodeSize(node).height / 2 });

function curve(from, to) {
  // A link running backwards bends only a little, so that it stays on the canvas.
  const bend = to.x > from.x ? Math.max(40, (to.x - from.x) / 2) : 60;
  return `M${from.x} ${from.y}C${from.x + bend} ${from.y} ${to.x - bend} ${to.y} ${to.x} ${to.y}`;
}

function links(net) {
  return net.nodes.flatMap((node) => inputs(node).filter((p) => p.from).map((port) => {
    const end = { x: node.x, y: node.y + port.y };
    // The last stretch is the input's own straight line, so its label stays clear of the link.
    const d = `${curve(outputTip(sourceOf(net, port)), { x: end.x - WIRE_LENGTH, y: end.y })}H${end.x}`;
    return svgElement("g", { class: "nn-link", "data-link": port.id },
      svgElement("path", { class: "nn-hit", d }),
      svgElement("path", { class: "nn-wire nn-yhat", d }),
      svgElement("path", { class: "nn-wire nn-yhat", d: `M${end.x} ${end.y}${HEAD}` }));
  }));
}

// The values of the whole network as [name, value, kind].
export function networkValues(net) {
  const final = finalNode(net);
  const { yHat, error, loss } = outcome(net);
  return [
    ["ŷ (prediction)", resultText(final, yHat), "yhat"],
    ["y (target)", format(net.target), ""],
    ["error", resultText(final, error), ""],
    ["loss", format(loss, 4), ""],
  ];
}

// They stand in the top right corner of the canvas, with the equals signs under one another.
function summary(net, width) {
  const equalsAt = width - 72;
  return svgElement("g", { class: "nn-summary" }, ...networkValues(net).flatMap(([name, value, kind], i) => {
    const colour = kind && ` nn-${kind}`;
    const y = 20 + i * 17;
    return [text(equalsAt - 4, y, name, `nn-label nn-end${colour}`), text(equalsAt, y, `= ${value}`, `nn-label nn-start${colour}`)];
  }));
}

// One line, like the other hints, so the canvas does not jump between the two clicks of a connection.
const HELP = "Connect: click an output, then an input (or drag). Disconnect: click the link.";

export function mount({ canvas, result, hint, addButton, removeButton, panel }) {
  const net = createNetwork();
  let selected = null;
  // The neuron whose output was clicked, waiting for an input to feed.
  let pending = null;
  // A neuron being moved, or a link being dragged out of an output.
  let gesture = null;
  let rowsFor = "";

  const find = (selector) => panel.querySelector(selector);
  const dataRows = find(".nn-data-rows");
  const learnedRows = find(".nn-learned-rows");
  const activationSelect = find("#nn-f");
  const addInputButton = find("[data-input=add]");
  const removeInputButton = find("[data-input=remove]");
  const portById = (id) => net.nodes.flatMap(inputs).find((p) => p.id === id);
  const pointOf = (event) => {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  function draw() {
    const { width, height } = canvas.getBoundingClientRect();
    // A hidden tab has no size: clamping to it would push every neuron into the corner.
    if (!width) return;
    for (const node of net.nodes) moveNode(node, node.x, node.y, width, height);
    const groups = net.nodes.map((node) => {
      const state = [net.nodes.length > 1 && node === selected && "is-selected", gesture?.type === "move" && gesture.node === node && "is-dragged"];
      return svgElement("g", { class: ["nn-node", ...state.filter(Boolean)].join(" "), "data-id": node.id, transform: `translate(${node.x} ${node.y})` }, ...drawing(net, node, pending));
    });
    const loose = gesture?.type === "wire" && gesture.moved
      ? [svgElement("path", { class: "nn-wire nn-yhat nn-loose", d: curve(outputTip(gesture.node), gesture.at) })]
      : [];
    canvas.replaceChildren(summary(net, width), ...links(net), ...groups, ...loose);
  }

  function renderResult() {
    result.replaceChildren(...formula(net).map((line) => {
      const output = document.createElement("output");
      output.append(...line.map(({ text, kind }) => (kind ? Object.assign(document.createElement("span"), { className: `nn-${kind}`, textContent: text }) : text)));
      return output;
    }));
  }

  // One row of controls per number. An input fed by the other neuron has no slider, only its source.
  function buildRow({ key, label, target, prop, limit, kind }) {
    const row = document.createElement("div");
    row.className = `nn-row nn-${kind}`;
    if (kind === "x" && target.from) {
      const source = outputName(net, sourceOf(net, target));
      row.innerHTML = `<span class="nn-name"><span class="nn-yhat">${source}</span> = <output class="nn-yhat" data-fed="${key}"></output></span>
        <span class="nn-fed">into ${label}</span>
        <button type="button" class="nn-unlink">Disconnect</button>`;
      row.querySelector("button").addEventListener("click", () => {
        disconnect(target);
        render();
      });
      return row;
    }
    row.innerHTML = `<span class="nn-name"><label for="nn-${key}">${label}</label> = <output for="nn-${key}"></output></span>
      <button type="button" data-step="-1" aria-label="Decrease ${label}">−</button>
      <input type="range" id="nn-${key}" min="${-limit}" max="${limit}" step="0.1">
      <button type="button" data-step="1" aria-label="Increase ${label}">+</button>`;
    const slider = row.querySelector("input");
    const set = () => {
      target[prop] = Number(slider.value);
      render();
    };
    slider.addEventListener("input", set);
    for (const button of row.querySelectorAll("[data-step]")) {
      button.addEventListener("click", () => {
        if (button.dataset.step === "1") slider.stepUp();
        else slider.stepDown();
        set();
      });
    }
    return row;
  }

  // The rows are rebuilt only when they change, so a slider is never replaced while it is being dragged.
  function renderPanel() {
    const list = parameters(net, selected);
    const wanted = [selected.id, net.nodes.length, ...list.map((p) => `${p.key}:${p.target.from ?? ""}`)].join();
    if (wanted !== rowsFor) {
      rowsFor = wanted;
      dataRows.replaceChildren(...list.filter((p) => !p.learned).map(buildRow));
      learnedRows.replaceChildren(...list.filter((p) => p.learned).map(buildRow));
    }
    for (const { key, target, prop, kind } of list) {
      if (kind === "x" && target.from) {
        find(`[data-fed="${key}"]`).textContent = resultText(sourceOf(net, target), inputValue(net, target));
      } else {
        find(`#nn-${key}`).value = target[prop];
        find(`output[for="nn-${key}"]`).textContent = format(target[prop]);
      }
    }
    activationSelect.value = selected.activation;
    const which = net.nodes.length > 1 ? ` · neuron ${net.nodes.indexOf(selected) + 1}` : "";
    for (const name of panel.querySelectorAll(".nn-which")) name.textContent = which;
    addInputButton.disabled = inputs(selected).length >= MAX_INPUTS;
    removeInputButton.disabled = inputs(selected).length <= 1;
  }

  function renderGraphs() {
    for (const [name, graph] of [["neuron", neuronGraph(net, selected)], ["network", networkGraph(net, selected)]]) {
      const figure = find(`[data-graph=${name}]`);
      figure.querySelector("svg").replaceChildren(...plot(graph));
      figure.querySelector("p").textContent = [graph.held && "Other inputs held at their values.", graph.note].filter(Boolean).join(" ");
    }
    find("[data-number]").textContent = net.nodes.length > 1 ? ` ${net.nodes.indexOf(selected) + 1}` : "";
  }

  function render(problem) {
    const any = net.nodes.length > 0;
    if (!net.nodes.includes(selected)) selected = net.nodes.at(-1) ?? null;
    if (!net.nodes.includes(pending)) pending = null;
    addButton.disabled = net.nodes.length >= MAX_NEURONS;
    removeButton.disabled = !any;
    panel.hidden = !any;
    hint.hidden = net.nodes.length < 2;
    hint.textContent = problem || (pending ? "Now click an input of the other neuron." : HELP);
    // A box grows with its inputs, so make room for it.
    canvas.style.minHeight = any ? `${Math.max(300, ...net.nodes.map((n) => nodeSize(n).height + TAIL_LENGTH + 16))}px` : "";
    if (!any) {
      canvas.replaceChildren();
      result.replaceChildren();
      return;
    }
    draw();
    renderPanel();
    renderResult();
    renderGraphs();
  }

  function join(source, port) {
    pending = null;
    const problem = connect(net, source, port);
    // The chain reads from left to right: if the feeding neuron stands to the right, the two change places.
    const target = net.nodes.find((n) => n.ports.includes(port));
    if (!problem && source.x > target.x) [source.x, source.y, target.x, target.y] = [target.x, target.y, source.x, source.y];
    render(problem);
  }

  addButton.addEventListener("click", () => {
    const node = addNeuron(net);
    selected = node;
    render();
    // One neuron starts in the middle; a second puts them side by side, a little apart in height.
    const { width, height } = canvas.getBoundingClientRect();
    net.nodes.forEach((each, i) => {
      const box = nodeSize(each);
      const across = (i + 0.5) / net.nodes.length;
      const step = net.nodes.length > 1 ? (i - 0.5) * 60 : 0;
      moveNode(each, width * across - box.width / 2, (height - box.height - TAIL_LENGTH) / 2 + step, width, height);
    });
    draw();
  });

  removeButton.addEventListener("click", () => {
    gesture = null;
    removeNeuron(net, selected);
    render();
  });

  for (const [button, change] of [[addInputButton, addInput], [removeInputButton, removeInput]]) {
    button.addEventListener("click", () => {
      change(selected);
      render();
    });
  }
  activationSelect.addEventListener("change", () => {
    selected.activation = activationSelect.value;
    render();
  });

  canvas.addEventListener("pointerdown", (event) => {
    if (gesture || event.button !== 0) return;
    const link = event.target.closest(".nn-link");
    const input = event.target.closest("[data-in]");
    const output = event.target.closest("[data-out]");
    const group = event.target.closest(".nn-node");
    event.preventDefault();
    if (link) {
      disconnect(portById(link.dataset.link));
      render();
    } else if (input && pending) {
      join(pending, portById(input.dataset.in));
    } else if (group) {
      const node = net.nodes.find((n) => n.id === group.dataset.id);
      const at = pointOf(event);
      gesture = { type: output ? "wire" : "move", node, pointerId: event.pointerId, start: at, at, dx: at.x - node.x, dy: at.y - node.y, moved: false };
      if (!output) {
        selected = node;
        pending = null;
        render();
      }
      canvas.setPointerCapture(event.pointerId);
    } else if (pending) {
      pending = null;
      render();
    }
  });

  canvas.addEventListener("pointermove", (event) => {
    if (gesture?.pointerId !== event.pointerId) return;
    const at = pointOf(event);
    gesture.at = at;
    gesture.moved ||= Math.hypot(at.x - gesture.start.x, at.y - gesture.start.y) > 4;
    if (gesture.type === "move") {
      const { width, height } = canvas.getBoundingClientRect();
      moveNode(gesture.node, at.x - gesture.dx, at.y - gesture.dy, width, height);
    }
    draw();
  });

  canvas.addEventListener("pointerup", (event) => {
    if (gesture?.pointerId !== event.pointerId) return;
    const { type, node, moved } = gesture;
    gesture = null;
    if (type === "move") return draw();
    if (!moved) {
      pending = pending === node ? null : node;
      return render();
    }
    const input = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-in]");
    if (input) return join(node, portById(input.dataset.in));
    pending = null;
    render();
  });

  function cancel(event) {
    if (gesture?.pointerId !== event.pointerId) return;
    gesture = null;
    render();
  }
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("lostpointercapture", cancel);

  new ResizeObserver(() => net.nodes.length && draw()).observe(canvas);
  render();
}

export function mountTabs(tablist) {
  const tabs = [...tablist.querySelectorAll("[role=tab]")];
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
  if (tablist) mountTabs(tablist);
  const canvas = document.getElementById("nn-canvas");
  if (canvas) {
    mount({
      canvas,
      result: document.getElementById("nn-result"),
      hint: document.getElementById("nn-hint"),
      addButton: document.getElementById("nn-add"),
      removeButton: document.getElementById("nn-remove"),
      panel: document.getElementById("nn-panel"),
    });
  }
}
