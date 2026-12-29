export const NODE_SIZE = 96;
export const PORT_RADIUS = 9;
export const WIRE_LENGTH = 72;

export const activations = {
  none: { label: null, apply: (z) => z },
  relu: { label: "ReLU", apply: (z) => Math.max(0, z) },
  sigmoid: { label: "sigmoid", apply: (z) => 1 / (1 + Math.exp(-z)) },
};

// A node is one neuron. The weight belongs to the input port, the bias to the neuron itself.
// Port coordinates are relative to the node's top-left corner.
export function createNode(id, x, y) {
  return {
    id,
    x,
    y,
    bias: -1,
    activation: "none",
    ports: [
      { id: `${id}-in`, kind: "in", x: 0, y: NODE_SIZE / 2, value: 2, weight: 1.5 },
      { id: `${id}-out`, kind: "out", x: NODE_SIZE, y: NODE_SIZE / 2 },
    ],
  };
}

export function evaluate(node) {
  const input = node.ports.find((p) => p.kind === "in");
  const z = input.weight * input.value + node.bias;
  return { z, y: activations[node.activation].apply(z) };
}

export function format(number, decimals = 2) {
  const text = Math.abs(number).toFixed(decimals).replace(/(\.\d+?)0+$/, "$1");
  return number < 0 && Number(text) !== 0 ? `−${text}` : text;
}

const resultText = (node, y) => (node.activation === "sigmoid" ? format(y, 3) : format(y));

export function formula(node) {
  const input = node.ports.find((p) => p.kind === "in");
  const factor = (n) => (n < 0 ? `(${format(n)})` : format(n));
  const sum = `${factor(input.weight)} · ${factor(input.value)} ${node.bias < 0 ? "−" : "+"} ${format(Math.abs(node.bias))}`;
  const { z, y } = evaluate(node);
  const { label } = activations[node.activation];
  if (!label) return `y = ${sum} = ${format(y)}`;
  return `y = ${label}(${sum}) = ${label}(${format(z)}) ${node.activation === "sigmoid" ? "≈" : "="} ${resultText(node, y)}`;
}

// Keeps the whole node, wires included, inside a canvas of the given size.
export function moveNode(node, x, y, width, height) {
  const side = WIRE_LENGTH + 2;
  const edge = PORT_RADIUS + 2;
  node.x = Math.max(side, Math.min(x, width - NODE_SIZE - side));
  node.y = Math.max(edge, Math.min(y, height - NODE_SIZE - edge));
}

function svgElement(name, attributes) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

export function mount({ canvas, addButton, removeButton, panel }) {
  const nodes = [];
  let drag = null;
  let lastId = 0;

  const find = (selector) => panel.querySelector(selector);
  const sliders = [...panel.querySelectorAll("input[type=range]")];
  const choices = [...panel.querySelectorAll("[data-f]")];
  // Where each slider's number lives in the data.
  const owner = (node, param) => (param === "bias" ? node : node.ports.find((p) => p.kind === "in"));

  function place(node, x, y) {
    const { width, height } = canvas.getBoundingClientRect();
    moveNode(node, x, y, width, height);
    canvas.querySelector(`[data-id="${node.id}"]`)?.setAttribute("transform", `translate(${node.x} ${node.y})`);
  }

  function draw(node) {
    const group = svgElement("g", { class: "nn-node", "data-id": node.id });
    const middle = NODE_SIZE / 2;
    group.append(
      svgElement("path", { class: "nn-wire", d: `M${-WIRE_LENGTH} ${middle}H0M${NODE_SIZE} ${middle}h${WIRE_LENGTH}` }),
      svgElement("rect", { class: "nn-body", width: NODE_SIZE, height: NODE_SIZE }),
    );
    for (const port of node.ports) {
      group.append(svgElement("circle", { class: `nn-port nn-port-${port.kind}`, "data-port": port.id, cx: port.x, cy: port.y, r: PORT_RADIUS }));
    }
    const labelX = (WIRE_LENGTH + PORT_RADIUS) / 2;
    for (const [name, x, y] of [
      ["x", -labelX, middle - 12],
      ["w", -labelX, middle + 24],
      ["y", NODE_SIZE + labelX, middle - 12],
      ["b", middle, middle - 8],
      ["f", middle, middle + 20],
    ]) {
      group.append(svgElement("text", { class: `nn-label nn-label-${name}`, x, y }));
    }
    canvas.append(group);
    place(node, node.x, node.y);
  }

  function render(node) {
    const input = owner(node, "value");
    const { y } = evaluate(node);
    const labels = {
      x: `x = ${format(input.value)}`,
      w: `w = ${format(input.weight)}`,
      y: `y = ${resultText(node, y)}`,
      b: `b = ${format(node.bias)}`,
      f: `f: ${activations[node.activation].label ?? "none"}`,
    };
    const group = canvas.querySelector(`[data-id="${node.id}"]`);
    for (const [name, text] of Object.entries(labels)) group.querySelector(`.nn-label-${name}`).textContent = text;
    for (const slider of sliders) {
      const value = owner(node, slider.dataset.param)[slider.dataset.param];
      slider.value = value;
      find(`output[for="${slider.id}"]`).textContent = format(value);
    }
    for (const choice of choices) choice.setAttribute("aria-pressed", String(choice.dataset.f === node.activation));
    find(".nn-result").textContent = formula(node);
  }

  function update() {
    addButton.disabled = nodes.length > 0;
    removeButton.disabled = nodes.length === 0;
    panel.hidden = nodes.length === 0;
  }

  addButton.addEventListener("click", () => {
    const { width, height } = canvas.getBoundingClientRect();
    const node = createNode(`node${++lastId}`, (width - NODE_SIZE) / 2, (height - NODE_SIZE) / 2);
    nodes.push(node);
    draw(node);
    render(node);
    update();
  });

  removeButton.addEventListener("click", () => {
    nodes.length = 0;
    drag = null;
    canvas.replaceChildren();
    update();
  });

  // Only one neuron for now, so the controls always edit the first.
  function set(slider) {
    const [node] = nodes;
    owner(node, slider.dataset.param)[slider.dataset.param] = Number(slider.value);
    render(node);
  }

  for (const slider of sliders) slider.addEventListener("input", () => set(slider));
  for (const button of panel.querySelectorAll("[data-step]")) {
    button.addEventListener("click", () => {
      const slider = find(`#${button.dataset.for}`);
      if (button.dataset.step === "1") slider.stepUp();
      else slider.stepDown();
      set(slider);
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
      addButton: document.getElementById("nn-add"),
      removeButton: document.getElementById("nn-remove"),
      panel: document.getElementById("nn-panel"),
    });
  }
}
