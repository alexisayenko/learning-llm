---
layout: base.njk
title: Neural network designer
permalink: /lab/neural-network-designer/
styles: [nn-designer.css]
---

# Neural network designer

<div class="nn-tabs" role="tablist" aria-label="Designer and theory">
  <button type="button" role="tab" id="nn-tab-designer" aria-controls="nn-designer" aria-selected="true">Designer</button>
  <button type="button" role="tab" id="nn-tab-theory" aria-controls="nn-theory" aria-selected="false">Theory</button>
</div>

<div id="nn-designer" role="tabpanel" aria-labelledby="nn-tab-designer">
<details class="nn-info" open>
  <summary>Model of a neuron</summary>
  <svg viewBox="0 0 680 384" role="img" aria-label="General model of a neuron: inputs x1 to xn on the left, weights w1 to wn and bias b below, output a on the right; the prediction ŷ and the target y of the network in the top right corner">
    <path class="nn-wire" d="M28 70H140m-11 -5l11 5l-11 5M28 122H140m-11 -5l11 5l-11 5M28 218H140m-11 -5l11 5l-11 5"/>
    <path class="nn-wire nn-yhat" d="M540 140h112m-11 -5l11 5l-11 5"/>
    <rect class="nn-body" x="140" y="20" width="400" height="244" rx="26"/>
    <path class="nn-tail nn-w" d="M200 264v46M262 264v46M386 264v46"/>
    <path class="nn-tail nn-b" d="M478 264v46"/>
    <circle class="nn-tail nn-knob nn-w" cx="200" cy="318" r="8"/>
    <circle class="nn-tail nn-knob nn-w" cx="262" cy="318" r="8"/>
    <circle class="nn-tail nn-knob nn-w" cx="386" cy="318" r="8"/>
    <circle class="nn-tail nn-knob nn-b" cx="478" cy="318" r="8"/>
    <text class="nn-caption" x="340" y="46">neuron (unit)</text>
    <text class="nn-math" x="174" y="118">S =</text>
    <text class="nn-sigma" x="248" y="130">Σ</text>
    <text class="nn-limit" x="248" y="68">n</text>
    <text class="nn-limit" x="248" y="162">i = 1</text>
    <text class="nn-math" x="284" y="118">(<tspan class="nn-w">wᵢ</tspan> · xᵢ) + <tspan class="nn-b">b</tspan></text>
    <text class="nn-math" x="174" y="224"><tspan class="nn-yhat">a</tspan> = f(S)</text>
    <text class="nn-caption nn-data-caption" x="80" y="36">inputs</text>
    <text x="80" y="60">x₁</text>
    <text x="80" y="112">x₂</text>
    <text x="80" y="174">⋮</text>
    <text x="80" y="208">xₙ</text>
    <text class="nn-yhat" x="596" y="130">a</text>
    <text class="nn-yhat nn-end" x="668" y="36">ŷ (prediction)</text>
    <text class="nn-end" x="668" y="64">y (target)</text>
    <text class="nn-w" x="200" y="348">w₁</text>
    <text class="nn-w" x="262" y="348">w₂</text>
    <text class="nn-w" x="324" y="348">…</text>
    <text class="nn-w" x="386" y="348">wₙ</text>
    <text class="nn-b" x="478" y="348">b</text>
    <text class="nn-caption nn-w" x="293" y="374">weights</text>
    <text class="nn-caption nn-b" x="478" y="374">bias</text>
  </svg>
  <div class="nn-explain">
    <section>
      <h3>Symbols</h3>
      <dl>
        <dd class="nn-note">“Neuron” and “unit” are synonyms.</dd>
        <dt>x₁ … xₙ</dt><dd>Inputs: the numbers the neuron receives. n is how many there are.</dd>
        <dt class="nn-w">w₁ … wₙ</dt><dd>Weights, one per input: how strongly that input counts. A positive weight raises S, a negative one lowers it, zero ignores the input.</dd>
        <dt class="nn-b">b</dt><dd>Bias: a number added whatever the inputs are. It shifts the point where the neuron starts to respond.</dd>
        <dt>S</dt><dd>Weighted sum: each input times its weight (i runs from 1 to n), all added up, plus <span class="nn-b">b</span>.</dd>
        <dt>f</dt><dd>Activation function: turns S into <span class="nn-yhat">a</span>.</dd>
        <dt class="nn-yhat">a</dt><dd>Activation, the output of a neuron; the last neuron's <span class="nn-yhat">a</span> is called <span class="nn-yhat">ŷ</span> (prediction).</dd>
        <dt class="nn-yhat">ŷ</dt><dd>Prediction, read y-hat.</dd>
        <dt>y</dt><dd>Target, or label: the expected answer.</dd>
        <dd class="nn-note"><span class="nn-yhat">ŷ</span> and y belong to the whole network, not to one neuron.</dd>
        <dt>error</dt><dd><span class="nn-yhat">ŷ</span> − y: how far off, and which way.</dd>
        <dt>loss</dt><dd>(<span class="nn-yhat">ŷ</span> − y)²: the error squared.</dd>
      </dl>
    </section>
    <section>
      <h3>Three kinds of numbers</h3>
      <dl class="nn-stacked">
        <dt>Data</dt><dd>x₁ … xₙ and the target y. An example and its expected answer; training examples during training. They are given, not fitted.</dd>
        <dt>Hyperparameters</dt><dd>The activation function f. Chosen by you, before training.</dd>
        <dt>Parameters</dt><dd><span class="nn-w">w₁ … wₙ</span> and <span class="nn-b">b</span>. Fitted during training, updated once per iteration. Each is drawn as a line ending in a knob.</dd>
      </dl>
    </section>
    <section>
      <h3>Activation functions</h3>
      <p class="nn-lead">The activation function adds nonlinearity (another name for it): without it the output is always a straight line; with it the line can bend.</p>
      <p class="nn-lead">Without activation functions a chain of neurons of any length collapses into one straight line.</p>
      <p class="nn-lead">One neuron is something flat plus one activation: a line with one input, a plane with two, a hyperplane with more. ReLU folds it once, Sigmoid bends it smoothly, Step cuts it into 0 and 1.</p>
      <dl>
        <dt>None<svg class="nn-curve" viewBox="0 0 60 44" role="img" aria-label="Graph of a against S for None"><path class="nn-axis" d="M4 24H56M30 42V4"/><path class="nn-graph" d="M14 40L46 8"/><text x="56" y="34">S</text><text x="36" y="8">a</text></svg></dt><dd><span class="nn-yhat">a</span> = S. The sum passes through unchanged.</dd>
        <dt>ReLU<svg class="nn-curve" viewBox="0 0 60 44" role="img" aria-label="Graph of a against S for ReLU"><path class="nn-axis" d="M4 24H56M30 42V4"/><path class="nn-graph" d="M6 24H30L46 8"/><text x="56" y="34">S</text><text x="36" y="8">a</text></svg></dt><dd><span class="nn-yhat">a</span> = max(0, S). Replace negative with zero.</dd>
        <dt>Sigmoid<svg class="nn-curve" viewBox="0 0 60 44" role="img" aria-label="Graph of a against S for Sigmoid"><path class="nn-axis" d="M4 24H56M30 42V4"/><path class="nn-graph" d="M6 24L14 23.7L18 23.3L22 22.3L26 20.2L30 17L34 13.8L38 11.7L42 10.7L46 10.3L54 10"/><text x="56" y="34">S</text><text x="36" y="8">a</text></svg></dt><dd><span class="nn-yhat">a</span> = 1 / (1 + e<sup>−S</sup>). Squeezes any S into the range from 0 to 1; S = 0 gives 0.5.</dd>
        <dt>Step *<svg class="nn-curve" viewBox="0 0 60 44" role="img" aria-label="Graph of a against S for Step"><path class="nn-axis" d="M4 24H56M30 42V4"/><path class="nn-graph" d="M6 24H30M30 10H54"/><text x="56" y="34">S</text><text x="36" y="8">a</text></svg></dt><dd><span class="nn-yhat">a</span> = 1 if S &gt; 0, else 0. Gives only 0 or 1.</dd>
      </dl>
      <p>* outdated: this is the perceptron's activation; its slope is zero, so gradient training cannot use it.</p>
      <p>Why have one: without f, any number of layers still adds up to a single weighted sum plus a bias. A non-linear f is what lets a network of layers fit curves. For one neuron alone it only shapes the output.</p>
    </section>
  </div>
</details>
<div class="nn-toolbar">
  <button type="button" id="nn-add" disabled>Add neuron</button>
  <button type="button" id="nn-remove" disabled>Remove neuron</button>
</div>
<p id="nn-hint" class="nn-hint" hidden></p>
<div class="nn-work">
  <div>
    <svg id="nn-canvas" class="nn-canvas" role="img" aria-label="Network canvas"></svg>
    <p id="nn-result" class="nn-result"></p>
  </div>
  <div id="nn-panel" class="nn-panel" hidden>
    <fieldset class="nn-group nn-data">
      <legend>Data<span class="nn-which"></span></legend>
      <p>x₁ … xₙ and the target y: an example and its expected answer.</p>
      <div class="nn-toolbar">
        <button type="button" data-input="add">Add input</button>
        <button type="button" data-input="remove">Remove input</button>
      </div>
      <div class="nn-data-rows"></div>
    </fieldset>
    <fieldset class="nn-group nn-hyper">
      <legend>Hyperparameters<span class="nn-which"></span></legend>
      <p>The activation function f: chosen by you, before training.</p>
      <div class="nn-row nn-choice">
        <label for="nn-f">f</label>
        <select id="nn-f">
          <option value="none">None: keep S as it is</option>
          <option value="relu">ReLU: replace negative with zero</option>
          <option value="sigmoid">Sigmoid: squash any number into 0…1</option>
          <option value="step">Step *: 0 or 1</option>
        </select>
      </div>
    </fieldset>
    <fieldset class="nn-group nn-learned">
      <legend>Parameters<span class="nn-which"></span></legend>
      <p><span class="nn-w">w₁ … wₙ</span> and <span class="nn-b">b</span>: fitted during training, updated once per iteration.</p>
      <div class="nn-learned-rows"></div>
    </fieldset>
  </div>
</div>
</div>

<!-- A theory section is one <section> with an <h2>; the numbers are added by CSS. -->
<div id="nn-theory" class="nn-theory" role="tabpanel" aria-labelledby="nn-tab-theory" hidden>
<section>
  <h2>Function</h2>
  <p>A function is a mathematical idea that describes how some numbers depend on others. Each input gets exactly one output.</p>
</section>
<section>
  <h2>Linear dependency</h2>
  <p>This is the simplest dependency after trivial cases such as a constant. When the input changes by a step, the output changes in proportion: equal steps give equal changes.</p>
  <p>In general y = kx + b. The case b = 0, y = kx, is called “directly proportional”; with b it is still linear.</p>
  <p>Example: y = 2x + 1. Every step of 1 in x adds 2 to y.</p>
  <table class="nn-values">
    <tr><th scope="row">x</th><td>0</td><td>1</td><td>2</td><td>3</td></tr>
    <tr><th scope="row">y</th><td>1</td><td>3</td><td>5</td><td>7</td></tr>
  </table>
  <p>The graph, a portrait of the function, is a straight line on a plane. That is where the name “linear” comes from.</p>
  <svg class="nn-plot" viewBox="0 0 260 200" role="img" aria-label="Graph of y = 2x + 1: a straight line through the four points of the table">
    <path class="nn-axis" d="M40 12V170H244"/>
    <path class="nn-line" d="M40 150L220 30"/>
    <circle cx="40" cy="150" r="3.5"/><circle cx="100" cy="110" r="3.5"/><circle cx="160" cy="70" r="3.5"/><circle cx="220" cy="30" r="3.5"/>
    <g class="nn-ticks-x"><text x="40" y="186">0</text><text x="100" y="186">1</text><text x="160" y="186">2</text><text x="220" y="186">3</text></g>
    <g class="nn-ticks-y"><text x="30" y="154">1</text><text x="30" y="114">3</text><text x="30" y="74">5</text><text x="30" y="34">7</text></g>
    <text x="250" y="174">x</text><text x="30" y="14">y</text>
  </svg>
</section>
<section>
  <h2>Nonlinear dependencies</h2>
  <p>Often the dependency is not a straight line. An example is the sine wave, smooth and winding.</p>
  <p>It can still be built from straight pieces. The pieces are angular, but the more of them there are, the smoother the graph and the closer the prediction. This is called piecewise linear approximation.</p>
  <p>With ReLU neurons standing side by side and added up, each bend takes one neuron.</p>
  <div class="nn-row nn-segments">
    <span class="nn-name"><label for="nn-segments">Segments</label> = <output for="nn-segments">4</output></span>
    <input type="range" id="nn-segments" min="2" max="32" step="1" value="4">
  </div>
  <svg class="nn-sine" viewBox="0 0 640 220" role="img" aria-label="One period of the sine wave with a line of straight segments on top of it">
    <path class="nn-axis" d="M20 10V210M20 110H630"/>
    <path class="nn-smooth"/>
    <path class="nn-graph nn-pieces"/>
  </svg>
  <p class="nn-takeaway">On a finite interval, any continuous graph can be approximated as closely as you like by a chain of straight segments.</p>
  <p>A jump cannot be reproduced exactly, and beyond the ends of the interval the chain just goes straight on.</p>
</section>
</div>

<script type="module" src="/assets/nn-designer.js?v={{ buildId }}"></script>
