---
layout: base.njk
title: Neural network designer
permalink: /lab/neural-network-designer/
styles: [nn-designer.css]
---

# Neural network designer

<details class="nn-info" open>
  <summary>Model of a neuron</summary>
  <svg viewBox="0 0 680 384" role="img" aria-label="General model of a neuron: inputs x1 to xn on the left, weights w1 to wn and bias b below, output y on the right">
    <path class="nn-wire" d="M28 70H140m-11 -5l11 5l-11 5M28 122H140m-11 -5l11 5l-11 5M28 218H140m-11 -5l11 5l-11 5M540 140h112m-11 -5l11 5l-11 5"/>
    <rect class="nn-body" x="140" y="20" width="400" height="244" rx="26"/>
    <path class="nn-tail nn-w" d="M200 264v50M262 264v50M386 264v50"/>
    <path class="nn-tail nn-b" d="M478 264v50"/>
    <text class="nn-math" x="174" y="118">S =</text>
    <text class="nn-sigma" x="248" y="130">Σ</text>
    <text class="nn-limit" x="248" y="68">n</text>
    <text class="nn-limit" x="248" y="162">i = 1</text>
    <text class="nn-math" x="284" y="118">(<tspan class="nn-w">wᵢ</tspan> · xᵢ) + <tspan class="nn-b">b</tspan></text>
    <text class="nn-math" x="174" y="224">y = f(S)</text>
    <text class="nn-caption" x="80" y="36">inputs</text>
    <text x="80" y="60">x₁</text>
    <text x="80" y="112">x₂</text>
    <text x="80" y="174">⋮</text>
    <text x="80" y="208">xₙ</text>
    <text x="596" y="130">y</text>
    <text class="nn-caption" x="596" y="164">output</text>
    <text class="nn-w" x="200" y="340">w₁</text>
    <text class="nn-w" x="262" y="340">w₂</text>
    <text class="nn-w" x="324" y="340">…</text>
    <text class="nn-w" x="386" y="340">wₙ</text>
    <text class="nn-b" x="478" y="340">b</text>
    <text class="nn-caption nn-w" x="293" y="370">weights</text>
    <text class="nn-caption nn-b" x="478" y="370">bias</text>
  </svg>
  <div class="nn-explain">
    <section>
      <h3>Symbols</h3>
      <dl>
        <dt>x₁ … xₙ</dt><dd>Inputs: the numbers the neuron receives. n is how many there are.</dd>
        <dt class="nn-w">w₁ … wₙ</dt><dd>Weights, one per input: how strongly that input counts. A positive weight raises S, a negative one lowers it, zero ignores the input.</dd>
        <dt class="nn-b">b</dt><dd>Bias: a number added whatever the inputs are. It shifts the point where the neuron starts to respond.</dd>
        <dt>S</dt><dd>Weighted sum: each input times its weight (i runs from 1 to n), all added up, plus <span class="nn-b">b</span>.</dd>
        <dt>f</dt><dd>Activation function: turns S into the output.</dd>
        <dt>y</dt><dd>Output of the neuron: y = f(S).</dd>
      </dl>
    </section>
    <section>
      <h3>Three kinds of numbers</h3>
      <dl class="nn-stacked">
        <dt>Data</dt><dd>x₁ … xₙ. The examples the neuron receives; training examples during training. They are given, not fitted.</dd>
        <dt>Hyperparameters</dt><dd>The activation function f. Chosen by you, before training.</dd>
        <dt>Parameters</dt><dd><span class="nn-w">w₁ … wₙ</span> and <span class="nn-b">b</span>. Fitted during training, updated once per iteration.</dd>
      </dl>
    </section>
    <section>
      <h3>Activation functions</h3>
      <dl>
        <dt>None</dt><dd>y = S. The sum passes through unchanged.</dd>
        <dt>ReLU</dt><dd>y = max(0, S). Replace negative with zero.</dd>
        <dt>Sigmoid</dt><dd>y = 1 / (1 + e<sup>−S</sup>). Squeezes any S into the range from 0 to 1; S = 0 gives 0.5.</dd>
      </dl>
      <p>Why have one: without f, any number of layers still adds up to a single weighted sum plus a bias. A non-linear f is what lets a network of layers fit curves. For one neuron alone it only shapes the output.</p>
    </section>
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
      <div class="nn-row nn-choice">
        <label for="nn-f">f</label>
        <select id="nn-f">
          <option value="none">None: keep S as it is</option>
          <option value="relu">ReLU: replace negative with zero</option>
          <option value="sigmoid">Sigmoid: squash any number into 0…1</option>
        </select>
      </div>
    </fieldset>
    <fieldset class="nn-group nn-learned">
      <legend>Parameters</legend>
      <p><span class="nn-w">w₁ … wₙ</span> and <span class="nn-b">b</span>: fitted during training, updated once per iteration.</p>
      <div class="nn-learned-rows"></div>
    </fieldset>
  </div>
</div>

<script type="module" src="/assets/nn-designer.js?v={{ buildId }}"></script>
