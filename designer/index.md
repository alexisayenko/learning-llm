---
layout: base.njk
title: Neural network designer
permalink: /lab/neural-network-designer/
styles: [nn-designer.css]
---

# Neural network designer

<div class="nn-bar">
<div class="nn-tabs" role="tablist" aria-label="Designer and theory">
  <button type="button" role="tab" id="nn-tab-designer" aria-controls="nn-designer" aria-selected="true">Designer</button>
  <button type="button" role="tab" id="nn-tab-theory" aria-controls="nn-theory" aria-selected="false">Theory</button>
</div>
<label class="nn-theme">Theme
  <select id="nn-theme">
    <option value="original">Original</option>
    <option value="academic">Academic</option>
    <option value="friendly">Friendly</option>
    <option value="professional">Professional</option>
  </select>
</label>
</div>

<div id="nn-designer" role="tabpanel" aria-labelledby="nn-tab-designer">
<details class="nn-info">
  <summary>Model of a neuron</summary>
  <p class="nn-lead">“Neuron” and “unit” are synonyms.</p>
  <p class="nn-lead">A hidden neuron (hidden unit) sits in an inner layer: its h goes to other neurons, not straight to the output, so the data table has no column for it.</p>
  <svg viewBox="0 0 680 384" role="img" aria-label="General model of a neuron: inputs x1 to xn on the left, weights w1 to wn and bias b below, output h on the right; the prediction ŷ and the target y of the network">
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
    <text class="nn-math" x="174" y="224"><tspan class="nn-yhat">h</tspan> = a[S]</text>
    <text class="nn-caption nn-data-caption" x="80" y="36">inputs</text>
    <text x="80" y="60" class="nn-xy">x₁</text>
    <text x="80" y="112" class="nn-xy">x₂</text>
    <text x="80" y="174" class="nn-xy">⋮</text>
    <text x="80" y="208" class="nn-xy">xₙ</text>
    <text class="nn-yhat" x="596" y="130">h</text>
    <text class="nn-yhat nn-end" x="668" y="36">ŷ (prediction)</text>
    <text class="nn-end nn-xy" x="668" y="64">y (target)</text>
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
        <dt class="nn-xy">x₁ … xₙ</dt><dd>Inputs: the known facts about an example, from which the neuron works out its answer; n is how many there are.</dd>
        <dt class="nn-w">w₁ … wₙ</dt><dd>Weights, one per input: they set how much, and which way, each input counts (positive raises S, negative lowers it, zero ignores it).</dd>
        <dt class="nn-b">b</dt><dd>Bias: shifts the point where the neuron starts to respond, whatever the inputs are.</dd>
        <dt>S</dt><dd>S is the weighted sum of the inputs together with the bias <span class="nn-b">b</span>: it gathers all the inputs into one number.<br>S = Σ <span class="nn-w">wᵢ</span>·xᵢ + <span class="nn-b">b</span> (i = 1…n)</dd>
        <dt>a[·]</dt><dd>Activation function: adds nonlinearity, so that the line can bend; without it a chain of neurons of any length collapses into one straight line.</dd>
        <dt class="nn-yhat">h</dt><dd>The neuron's answer, <span class="nn-yhat">h</span> = a[S]: what it passes on, to another neuron or out as <span class="nn-yhat">ŷ</span>.</dd>
        <dt class="nn-yhat">ŷ</dt><dd>Prediction, read y-hat: the answer the whole network is built to give.</dd>
        <dt class="nn-xy">y</dt><dd>Target, or label: the right answer, there to judge <span class="nn-yhat">ŷ</span> against.</dd>
        <dd class="nn-note"><span class="nn-yhat">ŷ</span> and y belong to the whole network, not to one neuron.</dd>
        <dd class="nn-note">A network can have several outputs, <span class="nn-yhat">ŷ₁ … ŷₘ</span>, each with its own target y₁ … yₘ.</dd>
        <dt>error</dt><dd><span class="nn-yhat">ŷ</span> − y: shows how far off the prediction is, and which way.</dd>
        <dt>loss</dt><dd>(<span class="nn-yhat">ŷ</span> − y)², added up over the outputs: one number for how wrong the network is, which training tries to make small.</dd>
      </dl>
    </section>
    <section>
      <h3>Three kinds of numbers</h3>
      <dl class="nn-stacked">
        <dt>Data</dt><dd>The examples the network learns from: inputs x₁ … xₙ and targets y₁ … yₘ, given and never fitted.</dd>
        <dt>Hyperparameters</dt><dd>Your choices about what kind of function the network can be, such as a[·], made before training.</dd>
        <dt>Parameters</dt><dd><span class="nn-w">w₁ … wₙ</span> and <span class="nn-b">b</span>: the numbers training adjusts, once per iteration, so that the predictions come close to the targets. Each is drawn as a line ending in a knob.</dd>
      </dl>
    </section>
    <section>
      <h3>Activation functions</h3>
      <p class="nn-lead">The activation function adds nonlinearity (another name for it): without it the output is always a straight line; with it the line can bend.</p>
      <p class="nn-lead">Without activation functions a chain of neurons of any length collapses into one straight line.</p>
      <p class="nn-lead">One neuron is something flat plus one activation: a line with one input, a plane with two, a hyperplane with more. ReLU folds it once, Sigmoid bends it smoothly, Step cuts it into 0 and 1.</p>
      <dl>
        <dt>None<svg class="nn-curve" viewBox="0 0 60 44" role="img" aria-label="Graph of h against S for None"><path class="nn-axis" d="M4 24H56M30 42V4"/><path class="nn-graph" d="M14 40L46 8"/><text x="56" y="34">S</text><text x="36" y="8">h</text></svg></dt><dd><span class="nn-yhat">h</span> = S. The sum passes through unchanged.</dd>
        <dt>ReLU<svg class="nn-curve" viewBox="0 0 60 44" role="img" aria-label="Graph of h against S for ReLU"><path class="nn-axis" d="M4 24H56M30 42V4"/><path class="nn-graph" d="M6 24H30L46 8"/><text x="56" y="34">S</text><text x="36" y="8">h</text></svg></dt><dd><span class="nn-yhat">h</span> = max(0, S). Replace negative with zero.</dd>
        <dt>Sigmoid<svg class="nn-curve" viewBox="0 0 60 44" role="img" aria-label="Graph of h against S for Sigmoid"><path class="nn-axis" d="M4 24H56M30 42V4"/><path class="nn-graph" d="M6 24L14 23.7L18 23.3L22 22.3L26 20.2L30 17L34 13.8L38 11.7L42 10.7L46 10.3L54 10"/><text x="56" y="34">S</text><text x="36" y="8">h</text></svg></dt><dd><span class="nn-yhat">h</span> = 1 / (1 + e<sup>−S</sup>). Squeezes any S into the range from 0 to 1; S = 0 gives 0.5.</dd>
        <dt>Step *<svg class="nn-curve" viewBox="0 0 60 44" role="img" aria-label="Graph of h against S for Step"><path class="nn-axis" d="M4 24H56M30 42V4"/><path class="nn-graph" d="M6 24H30M30 10H54"/><text x="56" y="34">S</text><text x="36" y="8">h</text></svg></dt><dd><span class="nn-yhat">h</span> = 1 if S &gt; 0, else 0. Gives only 0 or 1.</dd>
      </dl>
      <p>* outdated: this is the perceptron's activation; its slope is zero, so gradient training cannot use it.</p>
      <p>Why have one: without a[·], any number of layers still adds up to a single weighted sum plus a bias. A non-linear a[·] is what lets a network of layers fit curves. For one neuron alone it only shapes the output.</p>
    </section>
  </div>
</details>
<div class="nn-toolbar">
  <button type="button" id="nn-add" disabled>Add neuron</button>
  <button type="button" id="nn-remove" disabled>Remove neuron</button>
  <button type="button" id="nn-link-all" disabled>Connect all</button>
  <button type="button" id="nn-unlink-all" disabled>Remove input links</button>
  <button type="button" id="nn-data-open">Data table</button>
  <button type="button" id="nn-reset">Reset</button>
</div>
<p id="nn-hint" class="nn-hint" hidden></p>
<div class="nn-work">
  <div>
    <div class="nn-stage">
      <svg id="nn-canvas" class="nn-canvas" role="group" aria-label="Network canvas"></svg>
      <div id="nn-neuron" class="nn-neuron" role="dialog" aria-label="Neuron settings" hidden>
        <div class="nn-neuron-head">
          <svg class="nn-neuron-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/><circle cx="12" cy="12" r="3"/></svg>
          <fieldset class="nn-meta">
            <legend class="nn-hidden">Metadata</legend>
            <label class="nn-hidden" for="nn-name">Name</label>
            <input type="text" id="nn-name" maxlength="20" autocomplete="off" readonly title="A name to tell the neuron by; the calculation does not use it.">
            <button type="button" class="nn-rename" data-neuron="rename" aria-label="Edit name" title="Edit name"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 3a2.83 2.83 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg></button>
          </fieldset>
          <button type="button" class="nn-close" data-neuron="close" aria-label="Close" title="Close">×</button>
        </div>
        <div class="nn-neuron-body">
          <div class="nn-neuron-values">
            <fieldset class="nn-group nn-hyper">
              <legend>Hyperparameters</legend>
              <p>The activation function a[·] adds nonlinearity, so that the line can bend; chosen before training.</p>
              <div class="nn-row nn-choice">
                <label for="nn-f">a[·]</label>
                <select id="nn-f">
                  <option value="none">None: keep S as it is</option>
                  <option value="relu">ReLU: replace negative with zero</option>
                  <option value="sigmoid">Sigmoid: squash any number into 0…1</option>
                  <option value="step">Step *: 0 or 1</option>
                </select>
              </div>
            </fieldset>
            <fieldset class="nn-group nn-learned">
              <legend>Parameters</legend>
              <p>Adjusted in training, so that ŷ comes close to y.</p>
              <div class="nn-learned-rows"></div>
            </fieldset>
          </div>
          <div class="nn-graphs">
            <figure data-graph="neuron">
              <svg viewBox="0 0 180 180" role="group" aria-label="Output of the selected neuron against its first input. Drag to move, wheel or pinch to zoom, double click to reset."></svg>
              <button type="button" class="nn-home" data-neuron="home" hidden>Reset view</button>
              <ul class="nn-legend"></ul>
              <p></p>
            </figure>
          </div>
        </div>
      </div>
      <div id="nn-table" class="nn-table" hidden>
        <button type="button" class="nn-close" data-table="close" aria-label="Close" title="Close">×</button>
        <p>Training data: one row per example. The selected example feeds the diagram.</p>
        <div class="nn-table-body"></div>
      </div>
    </div>
    <p class="nn-colours"><span class="nn-xy">Violet</span>: given data (x, y). <span class="nn-yhat">Yellow</span>: computed by the network (h, ŷ).</p>
    <div id="nn-result" class="nn-result"></div>
  </div>
  <div id="nn-panel" class="nn-panel" hidden>
    <div class="nn-graphs">
      <figure data-graph="network">
        <figcaption>Network</figcaption>
        <svg viewBox="0 0 180 180" role="group" aria-label="Plane of the prediction ŷ against the first input. Drag to move, wheel or pinch to zoom, double click to reset."></svg>
        <p class="nn-scale"></p>
        <button type="button" class="nn-home" hidden>Reset view</button>
        <button type="button" class="nn-enlarge" aria-expanded="false" aria-label="Enlarge graph" title="Enlarge graph"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg></button>
      </figure>
    </div>
  </div>
</div>
</div>

<!-- A theory section is one <section> with an <h2>; the numbers are added by CSS. -->
<div id="nn-theory" class="nn-theory" role="tabpanel" aria-labelledby="nn-tab-theory" hidden>
<div class="nn-lang" role="group" aria-label="Language of the theory">
  <button type="button" data-lang="en" aria-pressed="true">En</button>
  <button type="button" data-lang="ru" aria-pressed="false">Ru</button>
</div>
<div data-text="en">
<section>
  <h2>Function</h2>
  <p>A function is a mathematical idea that describes how some numbers depend on others. Each input gets exactly one output.</p>
</section>
<section>
  <h2>Linear dependency</h2>
  <p>The simplest relationship is the linear one: equal steps in x give equal steps in y.</p>
</section>
<section>
  <h2>Approximation</h2>
  <p>On a finite interval, any continuous function (curve) can be approximated as closely as you like by a chain of straight segments, a polygonal chain.</p>
</section>
<section>
  <h2>Neuron</h2>
  <p>A neuron with one input is a composition of a linear function (a straight line on a plane) and a function that adds nonlinearity. That second function is called the neuron's activation function, written a[·]; the neuron's output is h = a[S].</p>
</section>
<section>
  <h2>Several outputs</h2>
  <p>A network may answer with several numbers at once, ŷ₁ … ŷₘ, each compared with its own target. The loss adds up their squared errors.</p>
</section>
</div>
<div data-text="ru" lang="ru" hidden>
<section class="nn-ru">
  <h2>Функция</h2>
  <p>Функция — это математическое понятие, описывающее, как одни числа зависят от других. Каждому входу отвечает ровно один выход.</p>
</section>
<section class="nn-ru">
  <h2>Линейная зависимость</h2>
  <p>Простейшей такой зависимостью является линейная зависимость: равные шаги по x дают равные шаги по y.</p>
</section>
<section class="nn-ru">
  <h2>Приближение</h2>
  <p>На конечном отрезке любую непрерывную функцию (кривую) можно приблизить сколь угодно точно в виде последовательности прямых отрезков — ломаной.</p>
</section>
<section class="nn-ru">
  <h2>Нейрон</h2>
  <p>Нейрон с одним входом — это композиция линейной функции (прямой на плоскости) и функции, добавляющей нелинейность. Эту вторую функцию называют функцией активации нейрона и обозначают a[·]; выход нейрона h = a[S].</p>
</section>
<section class="nn-ru">
  <h2>Несколько выходов</h2>
  <p>Сеть может отвечать сразу несколькими числами, ŷ₁ … ŷₘ, и каждое сравнивается со своей целью. Функция потерь складывает квадраты их ошибок.</p>
</section>
</div>
</div>

<script type="module" src="/assets/nn-designer.js?v={{ buildId }}"></script>
