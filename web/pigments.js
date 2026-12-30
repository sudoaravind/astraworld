// A painted region stores the finished linear pigments in COLOR_0. The
// editable color scales its three channels around the artist's key color.
export const zones = ['Crown', 'Mantle', 'Gorget', 'Breast', 'Flight']
export const swatches = {
  Native: ['#398881', '#c54a2c', '#59465c', '#dead64', '#395657'],
  Lotus: ['#65cfbf', '#eb5069', '#962556', '#ffe1ae', '#544165'],
  Monsoon: ['#6be1ee', '#244f91', '#159d96', '#ffb244', '#354269'],
}
const key = 'kaveri.sunbird.plumage.2'
const previous = [
  ['#0aa8a2', '#b91229', '#9626ce', '#ffe49c', '#54576b'],
  ['#31b8a3', '#d4473c', '#905299', '#f6c56c', '#395970'],
]
export function readPalette() {
  let colors, legacy
  try {
    const saved = localStorage.getItem(key)
    legacy = saved === null
    colors = JSON.parse(saved ?? localStorage.getItem('kaveri.sunbird.plumage.1'))
  } catch {}
  if (!Array.isArray(colors) || colors.length !== zones.length || !colors.every(c => /^#[0-9a-f]{6}$/i.test(c))) return swatches.Native
  if (!legacy) return colors
  return colors.map((c,i) => previous.some(palette => c === palette[i]) ? swatches.Native[i] : c)
}
export function savePalette(colors) {
  try { localStorage.setItem(key, JSON.stringify(colors)) } catch {}
}
export function tintMaterial(material, color) {
  const gain = material.color.set(color)
  const [r,g,b] = material.userData.pigment
  gain.setRGB(gain.r/r, gain.g/g, gain.b/b)
}
