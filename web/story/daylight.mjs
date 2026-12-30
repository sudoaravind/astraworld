// The painted scenery uses display-space colours. Tint multiplies the paint,
// bounce lifts the shadows, and the same horizon colours fill the picker.
export const periods = {
  predawn: {
    name:'Pre-dawn', top:'#20235b', rim:'#dc99b0', haze:'#aba7e5',
    tint:'#687eb4', bounce:'#201e39', mist:.84, sky:.87, rays:.024, lamps:.71, stars:.65,
  },
  dawn: {
    name:'Dawn', top:'#6086b9', rim:'#ffb292', haze:'#ffe0ce',
    tint:'#f2c4ba', bounce:'#291521', mist:.94, sky:.72, rays:.21, lamps:0, stars:0,
  },
  morning: {
    name:'Morning', top:'#338dc2', rim:'#fff3c1', haze:'#d0f1f0',
    tint:'#f6fffa', bounce:'#101407', mist:.52, sky:.40, rays:.175, lamps:0, stars:0,
  },
  day: {
    name:'Midday', top:'#167bbb', rim:'#a7e4ef', haze:'#c7eeef',
    tint:'#ffffff', bounce:'#000000', mist:.16, sky:0, rays:.128, lamps:0, stars:0,
  },
  golden: {
    name:'Golden hour', top:'#4782a0', rim:'#ffbf56', haze:'#ffe3a2',
    tint:'#ffdc9d', bounce:'#200d05', mist:.28, sky:.55, rays:.24, lamps:0, stars:0,
  },
  sunset: {
    name:'Sunset', top:'#764575', rim:'#ff7642', haze:'#ffc195',
    tint:'#ff9b81', bounce:'#280c1b', mist:.40, sky:.82, rays:.15, lamps:.26, stars:0,
  },
  dusk: {
    name:'Dusk', top:'#292260', rim:'#e47a95', haze:'#d5b6ee',
    tint:'#a879b9', bounce:'#210d27', mist:.54, sky:.88, rays:.055, lamps:.58, stars:.36,
  },
  night: {
    name:'Night', top:'#0f113b', rim:'#2f579d', haze:'#80bbef',
    tint:'#7885d4', bounce:'#060a18', mist:.45, sky:1, rays:.073, lamps:1, stars:1,
  },
}
export const times = Object.keys(periods)
export const mistLevels = {auto:'Auto', off:'Off', light:'Light', thick:'Thick'}
export const periodSeconds = 45
export const isNight = sun => sun==='night' || sun==='predawn'
export const isEvening = sun => sun==='sunset' || sun==='dusk'

export function adjacent(sun,steps) {
  return times[(times.indexOf(sun)+steps+times.length)%times.length]
}
