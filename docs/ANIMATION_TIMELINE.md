# Animation timeline

| Master progress | Beat |
| --- | --- |
| 0–12% | Opening |
| 12–22% | Opening into tours, with the arch threshold at 17% |
| 22–38% | Tours |
| 38–48% | Tours into vehicles, matched road shot at 43.5% |
| 48–64% | Vehicles |
| 64–76% | Vehicles into events, lifting canopy at 70.5% |
| 76–92% | Events |
| 92–100% | Closing |

Native scroll on the sticky track drives GSAP ScrollTrigger. One normalized value sets the chapter rail, text masks and world rig. Direct navigation goes to 0%, 30%, 56%, 84% and 100%. The reduced-motion setting renders each chapter at its stable pose on demand. The pause button also suppresses parallax and idle motion.

The perspective rig in `flight.ts` interpolates world-space camera coordinates, gaze and field of view through the veranda and down the negative Z axis. Portrait framing backs away from the vehicle and adjusts the view up to keep the upper screen available for text.

The 169 by 29 grid stays mounted. Every row has fixed material coordinates. The centerline unrolls from an open loop into the same road function used by the coach and banks. Its physical material darkens to asphalt, retaining a gold edge. As the edge peels up, the curved pavement below becomes visible. Stations rise in order along the route, the grid widens and suspended folds form above the garden. The last move travels beneath the canopy to the flower arch. Scroll sets the structural pose without relying on previous frames. A separate clock contributes small variations to the folds, lights, leaves and camera.

The starting Blender ribbon and seven pose sketches are retained as development references. The production mesh, evaluated in metres in `ribbon.ts`, has more subdivisions than the concept export. The runtime loads only the coach, banquet and trellis GLBs.
