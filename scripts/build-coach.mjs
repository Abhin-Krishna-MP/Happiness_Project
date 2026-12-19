// Run with node scripts/build-coach.mjs. Sections are traced in pixels of coach.webp.
// The two scale factors rectify the different elevations in the orthographic atlas.
import * as T from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { writeFile } from "node:fs/promises";

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const scene = new T.Group();
const positions = [],
  uvs = [],
  indices = [];
function vertex(x, y, z, u, v) {
  positions.push((x - 628) / 125, (526 - y) / 125, z / 125);
  uvs.push(u / 1254, 1 - v / 1254);
}
function strip(n, rows, point) {
  for (let row = 0; row < rows; row++)
    for (let k = 0; k <= n; k++) {
      const i = positions.length / 3;
      point(row, k / n);
      if (row && k) indices.push(i - n - 2, i - 1, i, i - n - 2, i, i - n - 1);
    }
}
// height, nose, tail, half width, front and rear UV rows, half widths
const rings = [
  [71, 415, 1179, 135, 620, 618, 137, 157],
  [79, 376, 1193, 147, 627, 625, 159, 171],
  [97, 340, 1204, 154, 649, 647, 177, 189],
  [143, 288, 1214, 161, 711, 704, 194, 202],
  [208, 228, 1223, 172, 786, 790, 212, 216],
  [270, 170, 1229, 179, 866, 875, 222, 225],
  [291, 99, 1231, 182, 895, 900, 229, 231],
  [326, 32, 1232, 188, 945, 947, 242, 236],
  [347, 27, 1233, 190, 978, 979, 249, 238],
  [386, 20, 1234, 193, 1028, 1026, 254, 241],
  [428, 21, 1235, 194, 1084, 1085, 256, 243],
  [453, 20, 1235, 191, 1129, 1124, 250, 242],
  [469, 73, 1203, 183, 1149, 1136, 234, 231],
];
for (const sign of [-1, 1]) {
  strip(24, rings.length, (i, t) => {
    const [y, a, b, w] = rings[i],
      x = a + (b - a) * t;
    vertex(x, y, sign * w, x, y);
  });
  strip(32, rings.length, (i, t) => {
    const [y, a, b, w, fy, ry, fw, rw] = rings[i];
    const s = 2 * t - 1,
      end = sign < 0;
    const offset = (1 - Math.pow(s, 8)) * (y < 270 ? 16 : 11);
    vertex(end ? a - offset : b + offset, y, w * s, end ? 338 + s * fw : 934 - s * rw, end ? fy : ry);
  });
}
strip(8, 2, (i, t) => vertex(415 + 764 * t, 71, 135 * (i * 2 - 1), 600 + t * 60, 80 + i * 13));
const geometry = new T.BufferGeometry();
geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
geometry.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
geometry.setIndex(indices);
geometry.computeVertexNormals();
const shell = new T.Mesh(geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }));
shell.name = "Coachwork";
scene.add(shell);
function part(shape, x, y, z, colour) {
  const piece = new T.Mesh(shape, new T.MeshStandardMaterial({ color: colour }));
  piece.position.set(x, y, z);
  scene.add(piece);
  return piece;
}
part(new T.BoxGeometry(8.6, 0.23, 2.76), 0, 0.41, 0, 0x181411);
part(new T.BoxGeometry(2, 0.2, 1.42), 2.46, 3.67, 0, 0xede2da);
for (const side of [-1, 1]) {
  for (const hub of [187, 980]) {
    const x = (hub - 628) / 125;
    part(new T.CylinderGeometry(0.56, 0.56, 0.45, 40), x, 0.56, side * 1.32, 0x171515).rotation.x = Math.PI / 2;
    const wheel = new T.CircleGeometry(0.556, 48);
    const uv = wheel.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (hub + (uv.getX(i) - 0.5) * 137) / 1254, 1 - (456 - (uv.getY(i) - 0.5) * 137) / 1254);
    const face = new T.Mesh(wheel, new T.MeshBasicMaterial({ side: T.DoubleSide }));
    face.name = "Alloy" + hub + (side === 1 ? "R" : "L");
    face.position.set(x, 0.56, side * 1.56);
    scene.add(face);
  }
  part(new T.BoxGeometry(0.16, 0.09, 0.34), -3, 2, side * 1.55, 0x181819);
  part(new T.SphereGeometry(0.21, 12, 10), -3, 2.2, side * 1.71, 0xbdb6ae).scale.set(0.58, 1.24, 0.8);
}
const data = await new GLTFExporter().parseAsync(scene, { binary: true });
await writeFile("public/story/coach.glb", new Uint8Array(data));
