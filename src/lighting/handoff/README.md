# ENTERNet lighting handoff

This package contains the actual V3 and V5 prototype source, with the original embedded PNG data extracted byte-for-byte into `assets/`. No lighting algorithms, constants or shaders were changed. The `shaders/` files are exact readable copies of the GLSL strings embedded in the HTML. The screenshots in `references/` are validation references only, not production textures.

## Run the demos

From this directory, run `python -m http.server 8000` and open:
- http://localhost:8000/ernestas-live-lighting-v3.html
- http://localhost:8000/ernestas-lighting-v5.html

Use HTTP rather than file:// to avoid browser texture security restrictions. Verify which renderer is active. Previous visual validation used the CPU fallback; GPU equivalence is not established.

## Integration instructions for Codex

Do not create a new office, duplicate rooms, generate PNGs, copy the demo UI, or approximate the lighting from screenshots. The existing office is already assembled. Port the actual rendering math into the existing Ernestas room first.

1. Run V3 and read `fragment`, `renderCPU`, `prepareCPU`, `glassGlow`, and `draw`. V3 is the baseline. Its default sun, lamp, ambient, shadow, reflection and warmth parameters are all 100; sun shift is zero. Read the actual shader and CPU paths, not just the screenshots.
2. Reproduce the baseline on the exact supplied original PNG in a development-only isolated renderer test. Preserve the reference image coordinate system (`stage = uv * vec2(780,585)`; `p = stage - vec2(56,6)`; source mapping `p / vec2(650,550.21)`) and compare same-size screenshots using the same rendering backend. Do not copy the prototype stage offsets directly into the production room.
3. Connect the renderer to the existing room's component tree. Derive a room-local transform, projected wall/floor/glass masks, lamp positions, and object footprints from existing geometry. The original component pixels, dimensions, ordering and interactions must stay intact. The pilot uses exactly the existing room, not a second visible room.
4. Port the actual V3 light functions, coefficients and blend order first: ambient and wall shading, floor patches, localized lamp light, contact occlusion and glass highlights. Do not substitute generic CSS filters, new gradient approximations, or a flattened relit image. Keep the outside studio background, exterior footprint shadow and external reflection as separate office-global modules; never draw a private studio background/shadow beneath each room.
5. Only after V3 parity, add V5's `surfaceGeometry`, `makeAdvancedCPU`, `advancedLight`, material textures, object-related lighting and optional PBR/GGX, SSAO and screen-space rays. V5 advanced defaults: pbr=65, ssao=55, ray=45. Test with these three set to zero first. No Blender or new 3D geometry is required. V5 is still an approximate 2.5D model, not full physical ray tracing.
6. Use one shared WebGL rendering context where feasible; render on demand. Provide CPU fallback. Preserve neighboring rooms and current interactions. Toggle the new module off to compare unchanged original pixels. Report actual shader compilation, active backend, and measured performance. Validate screenshots against V3 and the supplied reference, correct regressions, and report any remaining differences rather than claiming exact parity.

Do not deliver another standalone demo in place of integration. The above demos are technical references; the deliverable is the existing application's room with the transferred lighting effect.
