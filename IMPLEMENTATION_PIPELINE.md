# Implementation pipeline

Use this workflow for every Figma-driven UI or asset change.

## 1. Read the source

- Fetch the requested Figma node's design context, metadata, and screenshot.
- Classify every visible layer as: master/container, structural layer, standalone component, or flattened image.
- Record Figma node IDs for components that need independent control.

## 2. Decide whether implementation can start

- Use the actual Figma component hierarchy in the DOM.
- If an expected component is inside one flattened image, stop. Report its exact Figma node and ask for separate Figma components.
- Never simulate missing components through cropping, masks, blend modes, or duplicate images.

## 3. Implement

- Download only the exact source assets required after the hierarchy is confirmed.
- Keep assets local; no temporary Figma URLs in the browser.
- Give independently controlled layers stable `data-node-id` and `data-testid` values.

## 4. Prove it works

- Compare Figma and the local page on desktop and mobile in Chrome DevTools.
- Check geometry, layering, interactions, scroll states, loaded assets, and console errors.
- Run the production build only after the browser checks pass.
