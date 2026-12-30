// The flight collision mesh deliberately excludes leaves and grass.
// Thin only the foreground along the two lines of sight, leaving the
// garden, its shadow map and the water reflection intact.
const opening = `
uniform vec3 shotFocus;
uniform float shotWidth;
float sightLine(vec3 point, float width){
  vec3 ray=point-cameraPosition;
  float t=clamp(dot(world-cameraPosition,ray)/max(.00001,dot(ray,ray)),0.,1.);
  float radius=mix(.32,width,t);
  return length(world-cameraPosition-t*ray)/radius;
}
void main(){
  if(shotWidth>0. && !casting && cameraPosition.y>0.){
    float edge=min(sightLine(bird,.18),sightLine(shotFocus,shotWidth));
    float grain=fract(dot(gl_FragCoord.xy,vec2(.754878,.56984)));
    if(edge<(.78+.42*grain)*smoothstep(0.,.14,shotWidth))discard;
  }
`

export function clearFoliage(scene,subject) {
  const width={value:0}
  function prepare({material}) {
    const d=material?.defines
    if(!(d?.BRUSH || d?.GRASS || d?.PLANT) || material.uniforms.shotWidth)return
    material.uniforms.shotWidth=width
    material.uniforms.shotFocus={value:subject}
    material.fragmentShader=material.fragmentShader.replace('void main(){',opening)
    material.needsUpdate=true
  }
  // Close sprays and grass are streamed into existing groups as Pip moves.
  scene?.getObjectByName('Planting and streams')?.traverse(node=>{
    prepare(node)
    if(node.isGroup)node.addEventListener('childadded',event=>prepare(event.child))
  })
  return width
}
