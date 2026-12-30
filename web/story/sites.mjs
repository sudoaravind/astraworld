import {west, north} from '../gardens/plan.mjs'

// The spray and the sound of falling water follow the same five pools.
export const cascadePools = [[187,146,10.6],[202,159,7.43],[221,177,4.54],[238,191,2.15],[250,203,0]]
  .map(([u,v,y]) => ({x:west(u), y, z:north(v)}))

// These are Pip's coordinates. A perch sits three centimetres below Pip's centre.
export function makeSites(height) {
  function at(u, v, y, offset = .03) {
    const x = west(u), z = north(v)
    return {x, y: y ?? height(x,z) + offset, z}
  }
  const landing=at(604,720,2.6)
  const jetty={x:landing.x-10.45,y:3.6,z:landing.z-5.82}
  return {
    start: at(637,326,12), twig: at(630,376), nest: at(653,370,7.2),
    mullai: at(648,377), falls: at(235,192,5.8), grass: at(262,171),
    reeds: at(1260,155,.85), lake: at(1350,115,.45), palace: at(778,205,15.42),
    dev: at(1150,454,2.9), steps: at(1133,454,1.26),
    ravi: at(466,711,2.24), field: at(469,769,1.92), ridge: at(520,804,2.37),
    ferry: at(740,703,3.25), roof: at(597,756,9), landing, jetty,
    cloth: at(882,778,9), launch: at(884,738,3.35), gate: at(680,355,2.6),
    berm: at(710,371,4.75), safe: at(600,390,7.88), basket: at(600,381,4.98),
    sapling: at(613,384,4.9),
    pavilion: at(930,483,10), banyan: at(203,571,14.7), market: at(858,994,4.2),
    temple: at(1349,554,11), lotus: at(875,582,1.8)
  }
}
