// A CSS pixel can cover several display pixels. On lower-density screens
// also sample between pixels to resolve fine paint and cutout silhouettes.
// The 4K budget only limits *extra* samples, never the native resolution.
export function renderScale(width, height, density, maxSide, full = true) {
  const area = width * height
  const supersample = Math.min(2, Math.sqrt(3840 * 2160 / area))
  const scale = full ? Math.max(density, supersample)
    : Math.min(density, 1.65, Math.sqrt(2900000 / area))
  return Math.min(scale, maxSide / Math.max(width, height))
}
