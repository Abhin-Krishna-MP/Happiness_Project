// Sample the production rig and textile without approximating the camera spline.
import { writeFileSync } from "node:fs";
import { cameraPose, roadCenter, ground, laneWidth, rows, cols, silkState } from "../../../../src/components/journey/flight";
import { textile } from "../../../../src/components/journey/ribbon";
const { shape, geometry } = textile();
const poses = Array.from({length: 251}, (_, i) => {
  const p = i / 250;
  shape(p, i / 24);
  writeFileSync('/tmp/ghats/ribbon'+i, Buffer.from(geometry.attributes.position.array.buffer));
  return {...cameraPose(p, 1.6), asphalt: silkState(p).asphalt};
});
writeFileSync('/tmp/ghats/route.json', JSON.stringify({
  poses, rows, cols, ground, laneWidth,
  centers: Array.from({length: 13001}, (_, i) => roadCenter(i / 100 - 5))
}));
