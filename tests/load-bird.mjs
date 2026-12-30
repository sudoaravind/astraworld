import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DataTexture, GLTFLoader } from '../web/vendor/three.js'

// Node has no DOM image decoder. Check the embedded brush image and let
// Three load the original materials, geometry, skin and animation tracks.
export function loadBird(url) {
  const file = readFileSync(url)
  const data = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)
  const loader = new GLTFLoader()
  loader.register(parser => ({
    name: 'embeddedPNG',
    async loadTexture(index) {
      const { textures, images } = parser.json
      const image = images[textures[index].source]
      assert.equal(image.mimeType, 'image/png')
      const bytes = await parser.getDependency('bufferView', image.bufferView)
      const header = new DataView(bytes)
      assert.equal(header.getUint32(0), 0x89504e47)
      assert.ok(header.getUint32(16) && header.getUint32(20))
      return new DataTexture()
    }
  }))
  return loader.parseAsync(data, '')
}
