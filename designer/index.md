---
layout: base.njk
title: Neural network designer
permalink: /lab/neural-network-designer/
styles: [nn-designer.css]
---

# Neural network designer

<div class="nn-toolbar">
  <button type="button" id="nn-add" disabled>Add neuron</button>
  <button type="button" id="nn-remove" disabled>Remove neuron</button>
</div>

<svg id="nn-canvas" class="nn-canvas" role="img" aria-label="Network canvas"></svg>

<div id="nn-panel" class="nn-panel" hidden>
  <p class="nn-formula">y = f(w · x + b)<output class="nn-result"></output></p>
  <div class="nn-row">
    <span class="nn-name"><label for="nn-x">x</label> = <output for="nn-x"></output><small>input</small></span>
    <button type="button" data-step="-1" data-for="nn-x" aria-label="Decrease x">−</button>
    <input type="range" id="nn-x" data-param="value" min="-5" max="5" step="0.1">
    <button type="button" data-step="1" data-for="nn-x" aria-label="Increase x">+</button>
  </div>
  <div class="nn-row">
    <span class="nn-name"><label for="nn-w">w</label> = <output for="nn-w"></output><small>weight</small></span>
    <button type="button" data-step="-1" data-for="nn-w" aria-label="Decrease w">−</button>
    <input type="range" id="nn-w" data-param="weight" min="-3" max="3" step="0.1">
    <button type="button" data-step="1" data-for="nn-w" aria-label="Increase w">+</button>
  </div>
  <div class="nn-row">
    <span class="nn-name"><label for="nn-b">b</label> = <output for="nn-b"></output><small>bias</small></span>
    <button type="button" data-step="-1" data-for="nn-b" aria-label="Decrease b">−</button>
    <input type="range" id="nn-b" data-param="bias" min="-5" max="5" step="0.1">
    <button type="button" data-step="1" data-for="nn-b" aria-label="Increase b">+</button>
  </div>
  <div class="nn-row nn-choice" role="group" aria-label="Activation function f">
    <span class="nn-name">f<small>activation</small></span>
    <button type="button" data-f="none">None</button>
    <button type="button" data-f="relu">ReLU</button>
    <button type="button" data-f="sigmoid">Sigmoid</button>
  </div>
</div>

<script type="module" src="/assets/nn-designer.js?v={{ buildId }}"></script>
