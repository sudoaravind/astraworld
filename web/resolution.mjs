// A CSS pixel can cover several display pixels. On lower-density screens
// also sample between pixels to resolve fine paint and cutout silhouettes.
// The 4K budget only limits *extra* samples, never the native resolution.
export function renderScale(width, height, density, maxSide, level = 'high') {
  const area = width * height
  const limit = maxSide / Math.max(width, height)
  if (level === 'low') return Math.min(limit, density, 1, Math.sqrt(1280 * 720 / area))
  if (level === 'balanced' || level === false) return Math.min(limit, density, 1.65, Math.sqrt(2900000 / area))
  const supersample = Math.min(2, Math.sqrt(3840 * 2160 / area))
  return Math.min(limit, Math.max(density, supersample))
}
