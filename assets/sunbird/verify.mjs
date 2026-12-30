// Check the exported file in a game runtime, including both sides of the fold.
import {strict as assert} from 'node:assert';
import {AnimationMixer, Scene, Vector3} from '../../web/vendor/three.js';
import {rigBird} from '../../web/bird.js';
import {loadBird} from '../../tests/load-bird.mjs';
const {scene,animations}=await loadBird(new URL('./Sunbird.glb',import.meta.url));
const clip=animations[0];
assert.equal(clip.duration,6);
assert.equal(new Set(clip.tracks.map(t=>t.name)).size,clip.tracks.length);
for(const track of clip.tracks){
  const n=track.getValueSize();
  const a=track.values.slice(0,n),b=track.values.slice(-n);
  const sign=track.name.endsWith('.quaternion')&&a.reduce((s,v,i)=>s+v*b[i],0)<0?-1:1;
  assert(a.every((v,i)=>Math.abs(v-b[i]*sign)<.0001),'Loop mismatch for '+track.name);
}
const mixer=new AnimationMixer(scene);
mixer.clipAction(clip).play();
const feathers=[],materials=new Set();
scene.traverse(o=>{
  if(o.morphTargetInfluences){
    const keys=o.morphTargetDictionary;
    assert.ok('Updraft' in keys && 'Crosswind' in keys);
    if(o.material.name==='Flight'){
      // The moving glint needs a matching direction for every bent feather.
      const {position,normal}=o.geometry.morphAttributes;
      assert.equal(normal?.length,position.length,'Missing feather normals on '+o.name);
      for(const key of ['Updraft','Crosswind']){
        const bend=normal[keys[key]];
        assert.equal(bend.count,o.geometry.attributes.position.count);
        assert.ok(bend.array.some(v=>Math.abs(v)>.001),key+' has no effect on normals for '+o.name);
      }
    }
    if(o.isSkinnedMesh){
      assert.equal(keys.Closed,0);
      feathers.push(o);
    }
  }
  if(o.isMesh){
    assert.ok(!o.name.startsWith('Crest'),'Crown must share the head rig');
    materials.add(o.material.name);
    assert(o.geometry.hasAttribute('color'));
  }
});
for(const name of ['Breast','Crown','Gorget','Mantle','Flight'])assert(materials.has(name));
assert.deepEqual(new Set(feathers.map(mesh=>mesh.material.name)), new Set([
  'Lacquer','Gorget','Crown','Mantle','Flight','Breast','Sun glints',
]));
for(const mesh of feathers){
  assert.ok(mesh.material.isMeshBasicMaterial, 'Baked light must be unlit');
  assert.ok(mesh.material.userData.pigment.length === 3);
}
for(const [frame,closed] of [[0,0],[203,1],[257,1],[330,0]]){
  mixer.setTime(frame/60);
  for(const mesh of feathers)assert(Math.abs(mesh.morphTargetInfluences[0]-closed)<.0001,'Wing fold on '+mesh.name);
}

// The game keeps the bones close to the origin even at the extremes of
// the map. Compare with the original exported glide before moving it.
function samplePlumage(){
  return feathers.flatMap(mesh=>{
    const points=[];
    for(let i=0;i<mesh.geometry.attributes.position.count;i+=101){
      points.push(mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld));
    }
    return points;
  });
}
mixer.setTime(1.97);
scene.updateMatrixWorld(true);
const glide=samplePlumage();
const {player}=rigBird(new Scene(),{scene,animations});
const skeleton=feathers[0].skeleton;
player.updateMatrixWorld(true);
skeleton.update();
const matrices=skeleton.boneMatrices.slice();
player.position.set(169.5,14.7,-17.7);
player.rotation.set(.3,-1.22,-.25,'YXZ');
player.updateMatrixWorld(true);
skeleton.update();
assert.deepEqual(skeleton.boneMatrices,matrices,'Flight position leaked into the GPU bone matrices');
samplePlumage().forEach((p,i)=>{
  assert.ok(p.distanceTo(glide[i].applyMatrix4(player.matrixWorld))<1e-8,'Feather moved relative to the bird');
});
console.log('Six-second loop, five color regions, wing folds and position-independent plumage verified.');
