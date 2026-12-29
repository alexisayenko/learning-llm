---
layout: base.njk
title: Neural network designer
permalink: /lab/neural-network-designer/
styles: [nn-designer.css]
---

# Neural network designer

<div class="nn-toolbar">
  <button type="button" id="nn-add" disabled>Add node</button>
  <button type="button" id="nn-remove" disabled>Remove node</button>
</div>

<svg id="nn-canvas" class="nn-canvas" role="img" aria-label="Network canvas"></svg>

<script type="module" src="/assets/nn-designer.js?v={{ buildId }}"></script>
