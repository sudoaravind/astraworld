import {width, depth, scale} from './gardens/plan.mjs'

// The painted foothills meet the river beyond the last bank. Lower that
// waterline as the eye climbs, keeping the same bearings around the valley.
// A minimum distance lets Pip fly past the gardens without hitting the sky.
const radius = Math.hypot(width,depth)*scale/2
export const valleyView = `
vec3 valleyRay(vec3 ray, float eye){
  const float radius=${radius.toFixed(1)};
  if(abs(eye)>radius)return ray; // overhead map
  float horizontal=length(ray.xz);
  float along=dot(cameraPosition.xz,ray.xz)/max(horizontal,.0001);
  float reach=radius-along/(1.+2.*max(0.,along)/radius);
  ray.y+=horizontal*eye/reach;
  return normalize(ray);
}`
