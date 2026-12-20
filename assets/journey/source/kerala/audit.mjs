// Run with Node in the project. Validate exported positions, culling prototypes
// and the actual GLB accessors in both compressed and web distributions.
import {readFileSync, statSync, readdirSync} from "node:fs";
import {strict as assert} from "node:assert";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {MeshoptDecoder} from "three/examples/jsm/libs/meshopt_decoder.module.js";

const folder = "public/journey/kerala/";
const source = "assets/journey/source/kerala/";
const layout = JSON.parse(readFileSync(folder + "groves.json","utf8"));
const counts = {};
for (const [species, records] of Object.entries(layout)) {
  let nearest = Infinity;
  for (const record of records) {
    assert(record.length === 7 && record.every(Number.isFinite));
    const [x,,z,,scale,stretch] = record;
    assert(scale > 0 && stretch > 0);
    const d = -z;
    if (d >= 37 && d <= 80) {
      const clearance = Math.abs(x-(1+2.65*Math.sin((d-54)*.166)))-4.65;
      assert(clearance>0, species+" base intrudes on the paving");
      nearest=Math.min(nearest,clearance);
    }
  }
  counts[species]={instances:records.length,minBaseClearance: +nearest.toFixed(3)};
}
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const packs = {};
for (const prefix of [folder,source+"meshopt/"]) {
  let sum=0;
  const meshes = {};
  for (const file of ["banks","nursery","distant","reception"]) {
    const data = readFileSync(prefix+file+".glb");
    sum+=data.byteLength;
    const {scene} = await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),"");
    scene.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const geometry=mesh.geometry;
      geometry.computeBoundingSphere();
      assert(Number.isFinite(geometry.boundingSphere.radius));
      if(file!=="reception" || mesh.parent.name==="Lawn") assert(geometry.attributes.uv);
      const name=mesh.parent.name;
      meshes[name]=geometry.index.count/3;
    });
  }
  for(const name of [...Object.keys(counts),"Bank","Guard","Drapery","Banquet","RoseSpray","Lantern","Framework","Lawn","Firelight","WildGinger","Malabar","Musa","ArecaLow","CanopyLow","CoconutLow"])assert(meshes[name]>0,name);
  for (const name of ["Tussocks","Grass","GrassLow"]) assert(!(name in meshes || name in counts));
  packs[prefix]={bytes:sum,meshes};
}
assert.deepEqual(...Object.values(packs).map(p=>p.meshes));
for(const file of readdirSync(folder).filter(n=>n.endsWith(".webp"))) {
  const data = readFileSync(source+"ktx2/"+file.replace(".webp",".ktx2"));
  assert.equal(data.subarray(1,7).toString(),"KTX 20");
  assert(data.readUInt32LE(40)>1);
}
const webBytes=readdirSync(folder).filter(n=>!n.endsWith(".txt")).reduce((n,f)=>n+statSync(folder+f).size,0);
console.log(JSON.stringify({webBytes,counts,packs},null,2));
