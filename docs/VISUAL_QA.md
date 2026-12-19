# The Golden Journey · real-time verification

## What changed

The first homepage used prepared stills with a translucent ribbon between them. The live path now mounts one React Three Fiber canvas and keeps the same indexed surface throughout the trip.

Blender MCP inspected the local scene. Blender 5.3.1 ran the furniture and trellis exports in an isolated background session. Playwright MCP navigated to the local homepage, and isolated Chrome contexts ran the regression checks. Context7 supplied Three.js material documentation. Existing scene concepts, earlier test results and unused composition plates are retained separately.

## Prototype and render checks

[Initial mesh study](qa/realtime/ribbon-prototype.jpg) · [Desktop](qa/realtime/desktop.jpg) · [Portrait](qa/realtime/portrait.jpg)

Before integrating the new scenery, the camera and satin mesh were tested against a neutral grid. The sequence covered the loop, extension, winding path, road, lift, canopy and closing pose. The camera returned to the hills after the closing pose. Browser review identified blown highlights, a pinched bend, a white material export, washed-out distant foliage and excessive coverage as the road rose. The passes that followed revised the bank angle, lighting, Blender node materials, foliage and lateral peel.

| Viewport | Scroll samples |
|---|---|
| [1440 × 900](qa/realtime/1440x900/) | 16 |
| [1920 × 1080](qa/realtime/1920x1080/) | 16 |
| [390 × 844](qa/realtime/390x844/) | 16 |
| [360 × 800](qa/realtime/360x800/) | 16 |
| [768 × 1024](qa/realtime/768x1024/) | 8 |

The 16 positions are 0, 6, 12, 17, 22, 30, 38, 43, 48, 56, 64, 70, 76, 84, 92 and 100 percent. The script compares the canvas DOM object at each stop, checks for overflow, reverses and jumps through the timeline and opens Munnar's package panel. Screenshot names encode the percentage. The other files in `docs/qa` predate the real-time implementation.

## Interaction and accessibility

- Tested chapter navigation, keyboard rotation, the pause control, portrait resizing, the estimator, tour hotspots and mobile taps.
- Checked the tour, vehicle and event request payloads with intercepted local HTTP responses. The tour exercise simulated a validation error, then a retry with the same idempotency key. The script checks loading, reference display, Escape dismissal, focus restoration and scroll position. No real customer request was sent.
- Exercised the reduced-motion media preference, failed horizon loading, a failed mobile illustration and unavailable WebGL. Fixed a duplicate fallback key and added a context capability check before mounting the renderer. [Fallback capture](qa/realtime/reduced-motion-fallback.jpg)
- Browser checks cover selected keyboard paths and visual inspection. A screen reader and a physical touch device were unavailable.

## Performance

The first test under concurrent screenshot load averaged about one animation callback per second in SwiftShader. A software renderer now draws fewer pixels during motion, restores detail at rest and omits multisampling. HTML controls retain native resolution. The live path shares instanced foliage and table geometry and stops rendering while the document is hidden. The sky draws after opaque surfaces.

In a separate production Chrome run at 1440 × 900, the [isolated sample](qa/realtime/isolated.json) recorded 173 animation intervals over approximately 9.5 seconds. The average was 18.1 fps and the 95th percentile interval was 117 ms. The first WebGL-ready marker arrived about 1.17 seconds after navigation began. The JavaScript heap sample was about 27 MiB. The recorded LCP in that file includes later title changes during programmatic scroll, so it is unsuitable as a startup measurement. Concurrent and isolated runs had different load. These measurements cannot establish a hardware GPU frame rate or isolate the gain from a particular optimization.

The RTX 2050 and mobile hardware remain unverified. The environment provided SwiftShader software rendering. The distant panorama and instanced palm textures provide scenery at depth. Furniture, terrain, the arcade, coach, road and fabric use geometry. The coach is an illustrative model. The booking catalogue remains the source of specifications and availability.

## Reproduce locally

Use Node.js with Playwright available. Set `HP_PLAYWRIGHT` to its module path when it is installed outside the project and `HP_CHROME` to a compatible browser executable when needed. The script permits only a loopback server.

```sh
npm run typecheck
npm test
npm run build
npm run start -- --hostname 127.0.0.1 --port 3183
```

In a second terminal run `HP_URL=http://127.0.0.1:3183 node scripts/verify-journey.cjs`. Set `HP_SKIP_MATRIX=1` for interactions only or `HP_ONLY_MATRIX=1` for screenshots only. A comma-separated `HP_WIDTHS` selects specific widths. The tests use local data. Database-dependent tests require a separate test database.

[Interaction results](qa/realtime/results.json) · [Asset manifest](ASSET_MANIFEST.md) · [Timeline](ANIMATION_TIMELINE.md)
