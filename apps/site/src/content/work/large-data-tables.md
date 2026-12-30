---
title: Making 100,000 rows usable in a browser
summary: Flipkart’s analytics tables handled about 5,000 rows smoothly. I replaced the grid and changed how the page loaded so analysts could work with up to 100,000 rows.
description: How I replaced the grid in Flipkart’s analytics tables with a custom virtualised one, so analysts could work with up to 100,000 rows.
linkText: How I changed the grid
callNo: "331.7\nTAB"
credit: UI Engineer · Flipkart via EnterpriseMinds
stack: [React, Redux, TanStack Table]
order: 2
---

An analyst might need 100,000 rows in a result, even though only a few dozen fit on screen. How much of that table does the browser need to render at once?

I replaced react-data-grid with a custom virtualised grid. Virtualisation keeps the rendered portion of the table close to what’s visible as you scroll. That lets the interface work with a large result without creating a DOM row for every record.

<figure>
<svg viewBox="0 0 560 190" role="img" aria-labelledby="window-title"><title id="window-title">A long column of rows. Only the few rows inside and just around the visible window are drawn; the rest are empty outlines.</title><g class="off"><rect x="20" y="10" width="250" height="12"/><rect x="20" y="28" width="250" height="12"/><rect x="20" y="154" width="250" height="12"/><rect x="20" y="172" width="250" height="12"/></g><g class="on"><rect x="20" y="46" width="250" height="12"/><rect x="20" y="64" width="250" height="12"/><rect x="20" y="82" width="250" height="12"/><rect x="20" y="100" width="250" height="12"/><rect x="20" y="118" width="250" height="12"/><rect x="20" y="136" width="250" height="12"/></g><rect class="view" x="10" y="60" width="270" height="74" rx="3"/><path class="lead" d="M284 97h26M274 34h36M274 178h36"/><g class="text"><text x="318" y="39">Not in the page</text><text x="318" y="102">What the analyst sees</text><text x="318" y="183">Not in the page</text></g></svg>
<figcaption>Conceptual illustration. The rendered rows follow the visible window as it moves through the full result.</figcaption>
</figure>

I also extended the pivot table library and used code splitting and lazy loading. Those changes address a different part of the experience. Virtualisation limits the work of rendering rows, while splitting the code lets the page defer features until they’re needed.

Together, the changes took the table from roughly 5,000 rows to 100,000 rows that analysts could work with smoothly.
