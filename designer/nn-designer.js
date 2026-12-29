// The box, and how far its lines reach: arrows left and right, parameter lines below.
export const NODE_WIDTH = 280;
export const NODE_HEIGHT = 200;
export const WIRE_LENGTH = 84;
export const TAIL_LENGTH = 72;
export const MAX_INPUTS = 5;

export const activations = {
  none: (s) => s,
  relu: (s) => Math.max(0, s),
  sigmoid: (s) => 1 / (1 + Math.exp(-s)),
};

export const inputs = (node) => node.ports.filter((p) => p.kind === "in");

// Port coordinates are relative to the node's top-left corner.
function layoutPorts(node) {
  const list = inputs(node);
  list.forEach((port, i) => Object.assign(port, { x: 0, y: (NODE_HEIGHT * (i + 1)) / (list.length + 1) }));
}

const inputPort = (node, number, value, weight) => ({ id: `${node.id}-in${number}`, kind: "in", value, weight });

// A node is one neuron. Each weight belongs to its input port, the bias to the neuron itself.
export function createNode(id, x, y) {
  const node = { id, x, y, bias: -1, activation: "relu", ports: [] };
  node.ports.push(inputPort(node, 1, 2, 1.5), inputPort(node, 2, 1, -0.5));
  node.ports.push({ id: `${id}-out`, kind: "out", x: NODE_WIDTH, y: NODE_HEIGHT / 2 });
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
  return { s, y: activations[node.activation](s) };
}

export function format(number, decimals = 2) {
  const text = Math.abs(number).toFixed(decimals).replace(/(\.\d+?)0+$/, "$1");
  return number < 0 && Number(text) !== 0 ? `−${text}` : text;
}

const resultText = (node, y) => (node.activation === "sigmoid" ? format(y, 3) : format(y));

// The two lines under the drawing: the sum, then the activation, with the current numbers.
export function formula(node) {
  const factor = (n) => (n < 0 ? `(${format(n)})` : format(n));
  const terms = inputs(node).map((p) => `${factor(p.weight)} · ${factor(p.value)}`).join(" + ");
  const bias = `${node.bias < 0 ? "−" : "+"} ${format(Math.abs(node.bias))}`;
  const { s, y } = evaluate(node);
  const activation = {
    none: `y = S = ${format(y)}`,
    relu: `y = max(0, ${format(s)}) = ${format(y)}`,
    sigmoid: `y = 1 / (1 + e^(${format(-s)})) ≈ ${format(y, 3)}`,
  }[node.activation];
  return [`S = ${terms} ${bias} = ${format(s)}`, activation];
}

// Keeps the whole drawing, lines included, inside a canvas of the given size.
export function moveNode(node, x, y, width, height) {
  const side = WIRE_LENGTH + 2;
  node.x = Math.max(side, Math.min(x, width - NODE_WIDTH - side));
  node.y = Math.max(4, Math.min(y, height - NODE_HEIGHT - TAIL_LENGTH - 2));
}

const subscript = (number) => "₀₁₂₃₄₅₆₇₈₉"[number];

// Every adjustable number, and where it lives in the data.
export function parameters(node) {
  const list = inputs(node).flatMap((port, i) => [
    { key: `x${i + 1}`, label: `x${subscript(i + 1)}`, target: port, prop: "value", limit: 5 },
    { key: `w${i + 1}`, label: `w${subscript(i + 1)}`, target: port, prop: "weight", limit: 3, learned: true },
  ]);
  list.push({ key: "b", label: "b", target: node, prop: "bias", limit: 5, learned: true });
  return list;
}

function svgElement(name, attributes, ...children) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  element.append(...children);
  return element;
}

const text = (x, y, content, className = "nn-label") => svgElement("text", { class: className, x, y }, content);
const span = (content, attributes = {}) => svgElement("tspan", attributes, content);

// S = Σ (wᵢ · xᵢ) + b, with the limits i = 1 … n, then the chosen activation.
function mathInBox(activation) {
  const index = () => [span("i", { dy: 5, "font-size": "70%" }), span("\u200b", { dy: -5 })];
  const terms = svgElement("text", { class: "nn-math", x: 108, y: 76 },
    span("(w"), ...index(), span("· x", { dx: 4 }), ...index(), span(") + b"));
  const rule = svgElement("text", { class: "nn-math", x: 24, y: 164 });
  if (activation === "sigmoid") rule.append(span("y = 1 / (1 + e"), span("−S", { dy: -8, "font-size": "70%" }), span(")", { dy: 8 }));
  else rule.append(activation === "relu" ? "y = max(0, S)" : "y = S");
  return [
    text(24, 76, "S =", "nn-math"),
    text(84, 84, "Σ", "nn-sigma"),
    text(84, 46, "n", "nn-limit"),
    text(84, 108, "i = 1", "nn-limit"),
    terms,
    rule,
  ];
}

function drawing(node) {
  const { y } = evaluate(node);
  const list = inputs(node);
  const middle = NODE_HEIGHT / 2;
  const head = "m-11 -5l11 5l-11 5";
  const arrows = list.map((p) => `M${-WIRE_LENGTH} ${p.y}H0${head}`).join("");
  const parts = [
    svgElement("path", { class: "nn-wire", d: `${arrows}M${NODE_WIDTH} ${middle}h${WIRE_LENGTH}${head}` }),
    svgElement("rect", { class: "nn-body", width: NODE_WIDTH, height: NODE_HEIGHT, rx: 20 }),
    ...mathInBox(node.activation),
    text(NODE_WIDTH + WIRE_LENGTH / 2, middle - 9, `y = ${resultText(node, y)}`),
  ];
  list.forEach((port, i) => parts.push(text(-WIRE_LENGTH / 2 - 4, port.y - 9, `x${subscript(i + 1)} = ${format(port.value)}`)));
  // Learned parameters hang below the box as plain lines, the bias last.
  const learned = parameters(node).filter((p) => p.learned);
  learned.forEach((parameter, i) => {
    const x = (NODE_WIDTH * (i + 1)) / (learned.length + 1);
    parts.push(
      svgElement("path", { class: "nn-tail", d: `M${x} ${NODE_HEIGHT}v36` }),
      text(x, NODE_HEIGHT + 52, parameter.label, "nn-label nn-learned"),
      text(x, NODE_HEIGHT + 68, format(parameter.target[parameter.prop]), "nn-label nn-learned"),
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
  const choices = [...panel.querySelectorAll("[data-f]")];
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
    for (const { key, target, prop } of parameters(node)) {
      find(`#nn-${key}`).value = target[prop];
      find(`output[for="nn-${key}"]`).textContent = format(target[prop]);
    }
    for (const choice of choices) choice.setAttribute("aria-pressed", String(choice.dataset.f === node.activation));
    result.replaceChildren(...formula(node).map((line) => Object.assign(document.createElement("output"), { textContent: line })));
  }

  // One row of controls per number. Rebuilt only when the number of inputs changes,
  // so a slider is never replaced while it is being dragged.
  function buildRows(node) {
    const buildRow = ({ key, label, target, prop, limit }) => {
      const row = document.createElement("div");
      row.className = "nn-row";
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
    const node = createNode(`node${++lastId}`, (width - NODE_WIDTH) / 2, (height - NODE_HEIGHT - TAIL_LENGTH) / 2);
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
  for (const choice of choices) {
    choice.addEventListener("click", () => {
      nodes[0].activation = choice.dataset.f;
      render(nodes[0]);
    });
  }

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
