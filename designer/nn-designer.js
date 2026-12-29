// How far a neuron's lines reach outside its box: arrows left and right, parameter lines below.
export const WIRE_LENGTH = 80;
export const TAIL_LENGTH = 68;
export const MAX_INPUTS = 10;

export const activations = {
  none: (s) => s,
  relu: (s) => Math.max(0, s),
  sigmoid: (s) => 1 / (1 + Math.exp(-s)),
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
// The target is the expected answer for the current inputs: data, not something the neuron has.
export function createNode(id, x, y) {
  const node = { id, x, y, bias: -1, activation: "relu", target: 1, ports: [] };
  node.ports.push(inputPort(node, 1, 2, 1.5), inputPort(node, 2, 1, -0.5), { id: `${id}-out`, kind: "out" });
  layoutPorts(node);
  return node;
}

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

export function evaluate(node) {
  const s = inputs(node).reduce((sum, p) => sum + p.weight * p.value, node.bias);
  const yHat = activations[node.activation](s);
  const error = yHat - node.target;
  return { s, yHat, error, loss: error ** 2 };
}

export function format(number, decimals = 2) {
  const text = Math.abs(number).toFixed(decimals).replace(/(\.\d+?)0+$/, "$1");
  return number < 0 && Number(text) !== 0 ? `−${text}` : text;
}

const resultText = (node, value) => format(value, node.activation === "sigmoid" ? 3 : 2);

// The lines under the drawing: the sum, the activation, the error and the loss, with the current numbers.
// Each line is a list of pieces; the kind marks a weight, the bias or the prediction, so they can be coloured.
export function formula(node) {
  const factor = (n) => (n < 0 ? `(${format(n)})` : format(n));
  const piece = (text, kind) => ({ text, kind });
  const terms = inputs(node).flatMap((p, i) => [piece(i ? " + " : ""), piece(factor(p.weight), "w"), piece(` · ${factor(p.value)}`)]);
  const bias = `${node.bias < 0 ? "−" : "+"} ${format(Math.abs(node.bias))}`;
  const { s, yHat, error, loss } = evaluate(node);
  const rounded = node.activation === "sigmoid";
  const hat = piece("ŷ", "yhat");
  const predicted = piece(resultText(node, yHat), "yhat");
  const work = {
    none: "S",
    relu: `max(0, ${format(s)})`,
    sigmoid: `1 / (1 + e^(${format(-s)}))`,
  }[node.activation];
  const equals = rounded ? "≈" : "=";
  const shown = resultText(node, error);
  const squared = shown.startsWith("−") ? `(${shown})` : shown;
  return [
    [piece("S = "), ...terms, piece(" "), piece(bias, "b"), piece(` = ${format(s)}`)],
    [hat, piece(` = ${work} ${equals} `), predicted],
    [piece("error = "), hat, piece(` − y ${equals} `), predicted, piece(` − ${factor(node.target)} = ${shown}`)],
    [piece("loss = ("), hat, piece(` − y)² ${equals} ${squared}² = ${format(loss, 4)}`)],
  ];
}

// Keeps the whole drawing, lines included, inside a canvas of the given size.
export function moveNode(node, x, y, width, height) {
  const side = WIRE_LENGTH + 2;
  const box = nodeSize(node);
  node.x = Math.max(side, Math.min(x, width - box.width - side));
  node.y = Math.max(4, Math.min(y, height - box.height - TAIL_LENGTH - 2));
}

const subscript = (number) => String(number).replace(/\d/g, (digit) => "₀₁₂₃₄₅₆₇₈₉"[digit]);

// Every adjustable number, and where it lives in the data.
export function parameters(node) {
  const list = inputs(node).flatMap((port, i) => [
    { key: `x${i + 1}`, label: `x${subscript(i + 1)}`, target: port, prop: "value", limit: 5, kind: "x" },
    { key: `w${i + 1}`, label: `w${subscript(i + 1)}`, target: port, prop: "weight", limit: 3, kind: "w", learned: true },
  ]);
  list.push({ key: "y", label: "y", target: node, prop: "target", limit: 10, kind: "y" });
  list.push({ key: "b", label: "b", target: node, prop: "bias", limit: 5, kind: "b", learned: true });
  return list;
}

function svgElement(name, attributes, ...children) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  element.append(...children);
  return element;
}

const text = (x, y, content, className = "nn-label") => svgElement("text", { class: className, x, y }, content);

const activationNames = { none: "none", relu: "ReLU", sigmoid: "Sigmoid" };

function drawing(node) {
  const { yHat } = evaluate(node);
  const list = inputs(node);
  const { width, height } = nodeSize(node);
  const middle = height / 2;
  const head = "m-9 -4l9 4l-9 4";
  const arrows = list.map((p) => `M${-WIRE_LENGTH} ${p.y}H0${head}`).join("");
  const parts = [
    svgElement("path", { class: "nn-wire", d: arrows }),
    svgElement("path", { class: "nn-wire nn-yhat", d: `M${width} ${middle}h${WIRE_LENGTH}${head}` }),
    svgElement("rect", { class: "nn-body", width, height, rx: 14 }),
    text(width / 2, middle + 5, `f: ${activationNames[node.activation]}`),
    text(width + WIRE_LENGTH / 2, middle - 7, `ŷ = ${resultText(node, yHat)}`, "nn-label nn-yhat"),
  ];
  list.forEach((port, i) => parts.push(text(-WIRE_LENGTH / 2 - 4, port.y - 5, `x${subscript(i + 1)} = ${format(port.value)}`)));
  // The target comes from outside, under the prediction: a dashed arrow pointing the same way, not starting at the box.
  parts.push(
    svgElement("path", { class: "nn-wire nn-dashed", d: `M${width + 12} ${middle + 37}H${width + WIRE_LENGTH}` }),
    svgElement("path", { class: "nn-wire", d: `M${width + WIRE_LENGTH - 9} ${middle + 33}l9 4l-9 4` }),
    text(width + WIRE_LENGTH / 2, middle + 29, `y = ${format(node.target)}`),
    text(width + WIRE_LENGTH / 2, middle + 53, "target"),
  );
  // Learned parameters hang below the box as lines ending in a knob, the bias last.
  const learned = parameters(node).filter((p) => p.learned);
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
  return parts;
}

export function mount({ canvas, result, addButton, removeButton, panel }) {
  const nodes = [];
  let drag = null;
  let lastId = 0;

  const find = (selector) => panel.querySelector(selector);
  const dataRows = find(".nn-data-rows");
  const learnedRows = find(".nn-learned-rows");
  const activationSelect = find("#nn-f");
  const addInputButton = find("[data-input=add]");
  const removeInputButton = find("[data-input=remove]");
  const groupOf = (node) => canvas.querySelector(`[data-id="${node.id}"]`);

  function place(node, x, y) {
    const { width, height } = canvas.getBoundingClientRect();
    moveNode(node, x, y, width, height);
    groupOf(node)?.setAttribute("transform", `translate(${node.x} ${node.y})`);
  }

  function render(node) {
    groupOf(node).replaceChildren(...drawing(node));
    // The box grows with its inputs, so make room and keep it inside the canvas.
    canvas.style.minHeight = `${Math.max(300, nodeSize(node).height + TAIL_LENGTH + 16)}px`;
    place(node, node.x, node.y);
    for (const { key, target, prop } of parameters(node)) {
      find(`#nn-${key}`).value = target[prop];
      find(`output[for="nn-${key}"]`).textContent = format(target[prop]);
    }
    activationSelect.value = node.activation;
    result.replaceChildren(...formula(node).map((line) => {
      const output = document.createElement("output");
      output.append(...line.map(({ text, kind }) => (kind ? Object.assign(document.createElement("span"), { className: `nn-${kind}`, textContent: text }) : text)));
      return output;
    }));
  }

  // One row of controls per number. Rebuilt only when the number of inputs changes,
  // so a slider is never replaced while it is being dragged.
  function buildRows(node) {
    const buildRow = ({ key, label, target, prop, limit, kind }) => {
      const row = document.createElement("div");
      row.className = `nn-row nn-${kind}`;
      row.innerHTML = `<span class="nn-name"><label for="nn-${key}">${label}</label> = <output for="nn-${key}"></output></span>
        <button type="button" data-step="-1" aria-label="Decrease ${label}">−</button>
        <input type="range" id="nn-${key}" min="${-limit}" max="${limit}" step="0.1">
        <button type="button" data-step="1" aria-label="Increase ${label}">+</button>`;
      const slider = row.querySelector("input");
      const set = () => {
        target[prop] = Number(slider.value);
        render(node);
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
    };
    const list = parameters(node);
    dataRows.replaceChildren(...list.filter((p) => !p.learned).map(buildRow));
    learnedRows.replaceChildren(...list.filter((p) => p.learned).map(buildRow));
    addInputButton.disabled = inputs(node).length >= MAX_INPUTS;
    removeInputButton.disabled = inputs(node).length <= 1;
  }

  function update() {
    addButton.disabled = nodes.length > 0;
    removeButton.disabled = nodes.length === 0;
    panel.hidden = nodes.length === 0;
  }

  addButton.addEventListener("click", () => {
    const { width, height } = canvas.getBoundingClientRect();
    const node = createNode(`node${++lastId}`, 0, 0);
    const box = nodeSize(node);
    Object.assign(node, { x: (width - box.width) / 2, y: (height - box.height - TAIL_LENGTH) / 2 });
    nodes.push(node);
    canvas.append(svgElement("g", { class: "nn-node", "data-id": node.id }));
    place(node, node.x, node.y);
    buildRows(node);
    render(node);
    update();
  });

  removeButton.addEventListener("click", () => {
    nodes.length = 0;
    drag = null;
    canvas.replaceChildren();
    canvas.style.minHeight = "";
    result.replaceChildren();
    update();
  });

  // Only one neuron for now, so the controls always edit the first.
  for (const [button, change] of [[addInputButton, addInput], [removeInputButton, removeInput]]) {
    button.addEventListener("click", () => {
      change(nodes[0]);
      buildRows(nodes[0]);
      render(nodes[0]);
    });
  }
  activationSelect.addEventListener("change", () => {
    nodes[0].activation = activationSelect.value;
    render(nodes[0]);
  });

  canvas.addEventListener("pointerdown", (event) => {
    const group = event.target.closest(".nn-node");
    if (!group || drag || event.button !== 0) return;
    event.preventDefault();
    const node = nodes.find((n) => n.id === group.dataset.id);
    const box = canvas.getBoundingClientRect();
    drag = { node, group, pointerId: event.pointerId, dx: event.clientX - box.left - node.x, dy: event.clientY - box.top - node.y };
    group.classList.add("is-dragged");
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener("pointermove", (event) => {
    if (drag?.pointerId !== event.pointerId) return;
    const box = canvas.getBoundingClientRect();
    place(drag.node, event.clientX - box.left - drag.dx, event.clientY - box.top - drag.dy);
  });

  function drop(event) {
    if (drag?.pointerId !== event.pointerId) return;
    drag.group.classList.remove("is-dragged");
    drag = null;
  }
  canvas.addEventListener("pointerup", drop);
  canvas.addEventListener("pointercancel", drop);
  canvas.addEventListener("lostpointercapture", drop);

  new ResizeObserver(() => nodes.forEach((n) => place(n, n.x, n.y))).observe(canvas);
  update();
}

if (typeof document !== "undefined") {
  const canvas = document.getElementById("nn-canvas");
  if (canvas) {
    mount({
      canvas,
      result: document.getElementById("nn-result"),
      addButton: document.getElementById("nn-add"),
      removeButton: document.getElementById("nn-remove"),
      panel: document.getElementById("nn-panel"),
    });
  }
}
