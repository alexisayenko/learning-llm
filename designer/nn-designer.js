export const NODE_SIZE = 96;
export const PORT_RADIUS = 9;

// Port coordinates are relative to the node's top-left corner.
export function createNode(id, x, y) {
  return {
    id,
    x,
    y,
    ports: [
      { id: `${id}-in`, kind: "in", x: 0, y: NODE_SIZE / 2 },
      { id: `${id}-out`, kind: "out", x: NODE_SIZE, y: NODE_SIZE / 2 },
    ],
  };
}

// Keeps the whole node, ports included, inside a canvas of the given size.
export function moveNode(node, x, y, width, height) {
  const margin = PORT_RADIUS + 2;
  node.x = Math.max(margin, Math.min(x, width - NODE_SIZE - margin));
  node.y = Math.max(margin, Math.min(y, height - NODE_SIZE - margin));
}

function svgElement(name, attributes) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

export function mount(canvas, addButton, removeButton) {
  const nodes = [];
  let drag = null;
  let lastId = 0;

  function place(node, x, y) {
    const { width, height } = canvas.getBoundingClientRect();
    moveNode(node, x, y, width, height);
    canvas.querySelector(`[data-id="${node.id}"]`)?.setAttribute("transform", `translate(${node.x} ${node.y})`);
  }

  function draw(node) {
    const group = svgElement("g", { class: "nn-node", "data-id": node.id });
    group.append(svgElement("rect", { class: "nn-body", width: NODE_SIZE, height: NODE_SIZE }));
    for (const port of node.ports) {
      group.append(svgElement("circle", { class: `nn-port nn-port-${port.kind}`, "data-port": port.id, cx: port.x, cy: port.y, r: PORT_RADIUS }));
    }
    canvas.append(group);
    place(node, node.x, node.y);
  }

  function updateButtons() {
    addButton.disabled = nodes.length > 0;
    removeButton.disabled = nodes.length === 0;
  }

  addButton.addEventListener("click", () => {
    const { width, height } = canvas.getBoundingClientRect();
    const node = createNode(`node${++lastId}`, (width - NODE_SIZE) / 2, (height - NODE_SIZE) / 2);
    nodes.push(node);
    draw(node);
    updateButtons();
  });

  removeButton.addEventListener("click", () => {
    nodes.length = 0;
    drag = null;
    canvas.replaceChildren();
    updateButtons();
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
  updateButtons();
}

if (typeof document !== "undefined") {
  const canvas = document.getElementById("nn-canvas");
  if (canvas) mount(canvas, document.getElementById("nn-add"), document.getElementById("nn-remove"));
}
