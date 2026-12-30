// Plan coordinates follow the 1536 × 1024 painting. In flight +Z is north
// and +X is west, so both axes turn through 180° when placing glTF assets.
export const scale = .3
export const west = u => (768 - u) * scale
export const north = v => (512 - v) * scale
export const width = 2048, depth = 1536, margin = 256, spacing = 2
export const palace = 1.8, court = 17/16, market = 1.2
export const tanks = [
  // Centre, overall width and length, terrace height, number of steps
  [1350, 644, 276, 154, court, 6],
  [609, 135, 80, 75, palace, 7],
  [800, 110, 82, 60, palace, 7],
  [981, 171, 76, 62, palace, 7],
]
export const bridges = [
  [362, 399, 516, 410, 4.4],
  [1031, 513, 1168, 505, 3.8],
  [803, 641, 770, 763, 3.2],
]

// Origin of Lotus Court, midway between the tower and Nandi.
export const lotusCourt = {x:west(1349), z:north(419)}

// Both palace levels are authored about the audience hall terrace.
export const palaceHall = {x:west(778), y:palace, z:north(205)}

// The pavilion's origin is at the centre of the raised island terrace.
export const pavilionSite = {x:west(930), z:north(483)}
