import { ShaderMaterial as ThreeShaderMaterial } from 'three'

// Built-in materials already handle logarithmic depth. Custom shaders must
// write the same value, including those on streamed models and particles.
// gl_FragCoord.w is the reciprocal of the perspective clip-space w.
export class ShaderMaterial extends ThreeShaderMaterial {
  onBeforeCompile(shader, renderer) {
    if (!renderer.capabilities.logarithmicDepthBuffer || !this.depthTest) return
    shader.fragmentShader = 'uniform float logDepthBufFC;\n' + shader.fragmentShader.replace(
      /void\s+main\s*\(\s*\)\s*\{/,
      '$&\n  gl_FragDepth = isOrthographic ? gl_FragCoord.z : log2(1. + 1./gl_FragCoord.w) * logDepthBufFC * .5;\n'
    )
  }
}

export {
  WebGLRenderer, Scene, Mesh, Group, PlaneGeometry, FloatType, DataTexture, DepthTexture,
  Vector2, Vector3, Quaternion, Color, PerspectiveCamera, OrthographicCamera,
  DirectionalLight, HemisphereLight, AnimationMixer, MathUtils, ACESFilmicToneMapping,
  RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, RedFormat, WebGLRenderTarget,
  BufferGeometry, InstancedBufferGeometry, InstancedBufferAttribute, Float32BufferAttribute, Points, AdditiveBlending, NormalBlending,
  MeshBasicMaterial, DoubleSide, CanvasTexture, Triangle
} from 'three'
export { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export {
  Object3D, SphereGeometry, ConeGeometry, CatmullRomCurve3, BufferAttribute,
  Matrix4, Euler, InstancedMesh, DynamicDrawUsage, Sphere, MultiplyBlending
} from 'three'
export { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
