---
layout: base.njk
title: Neural network designer
permalink: /lab/neural-network-designer/
styles: [nn-designer.css]
---

# Neural network designer

<details class="nn-info" open>
  <summary>Model of a neuron</summary>
  <div>
    <svg viewBox="0 0 300 176" role="img" aria-label="Diagram of a neuron: inputs on the left, weights and bias below, output on the right">
      <path class="nn-wire" d="M8 40H64m-9 -4l9 4l-9 4M8 96H64m-9 -4l9 4l-9 4M236 68h56m-9 -4l9 4l-9 4"/>
      <rect class="nn-body" x="64" y="14" width="172" height="108" rx="14"/>
      <path class="nn-tail" d="M96 122v26M152 122v26M208 122v26"/>
      <text class="nn-math" x="150" y="56">S = Σ (wᵢ · xᵢ) + b</text>
      <text class="nn-math" x="150" y="98">y = max(0, S)</text>
      <text x="32" y="32">x₁</text>
      <text x="32" y="66">…</text>
      <text x="32" y="88">xₙ</text>
      <text x="266" y="60">y</text>
      <text class="nn-learned" x="96" y="166">w₁</text>
      <text class="nn-learned" x="124" y="166">…</text>
      <text class="nn-learned" x="152" y="166">wₙ</text>
      <text class="nn-learned" x="208" y="166">b</text>
    </svg>
    <dl>
      <dt>x₁ … xₙ</dt><dd>inputs (values)</dd>
      <dt class="nn-learned">w₁ … wₙ</dt><dd>the weight of each input</dd>
      <dt class="nn-learned">b</dt><dd>bias</dd>
      <dt>S</dt><dd>sum of all weighted inputs plus the bias</dd>
      <dt>max(0, S)</dt><dd>ReLU, one of several activation functions: “replace negative with zero”</dd>
      <dt>y</dt><dd>output</dd>
    </dl>
  </div>
</details>

<div class="nn-toolbar">
  <button type="button" id="nn-add" disabled>Add neuron</button>
  <button type="button" id="nn-remove" disabled>Remove neuron</button>
</div>

<div class="nn-work">
  <div>
    <svg id="nn-canvas" class="nn-canvas" role="img" aria-label="Network canvas"></svg>
    <p id="nn-result" class="nn-result"></p>
  </div>
  <div id="nn-panel" class="nn-panel" hidden>
    <fieldset class="nn-group nn-data">
      <legend>Data</legend>
      <p>x₁ … xₙ: the examples the neuron receives; training examples during training.</p>
      <div class="nn-toolbar">
        <button type="button" data-input="add">Add input</button>
        <button type="button" data-input="remove">Remove input</button>
      </div>
      <div class="nn-data-rows"></div>
    </fieldset>
    <fieldset class="nn-group nn-hyper">
      <legend>Hyperparameters</legend>
      <p>The activation function f: chosen by you, before training.</p>
      <div class="nn-row nn-choice" role="group" aria-label="Activation function f">
        <span class="nn-name">f</span>
        <button type="button" data-f="none">None</button>
        <button type="button" data-f="relu">ReLU</button>
        <button type="button" data-f="sigmoid">Sigmoid</button>
      </div>
    </fieldset>
    <fieldset class="nn-group nn-learned">
      <legend>Parameters</legend>
      <p>w₁ … wₙ and b: fitted during training, updated once per iteration.</p>
      <div class="nn-learned-rows"></div>
    </fieldset>
  </div>
</div>

<script type="module" src="/assets/nn-designer.js?v={{ buildId }}"></script>
