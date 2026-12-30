import {
  AmbientLight, BackSide, BoxGeometry, Color, DirectionalLight, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  PerspectiveCamera, Plane, PMREMGenerator, Scene, SRGBColorSpace, Vector3, WebGLRenderer, ACESFilmicToneMapping, LatheGeometry, Vector2, TubeGeometry, Curve,
} from 'three'
import { crownOnly, mesh, nerve, wholeTooth } from './shape'

/** A photographer's light tent: big soft panels, which is what makes porcelain and metal look real. */
function studio(renderer: WebGLRenderer) {
  const s = new Scene()
  s.add(new Mesh(new BoxGeometry(20, 20, 20), new MeshBasicMaterial({ color: new Color(0.2, 0.17, 0.25), side: BackSide })))
  const panel = (w: number, h: number, at: [number, number, number], power: number, tint = '#ffffff') => {
    const m = new Mesh(new BoxGeometry(w, h, 0.1), new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(power), side: DoubleSide }))
    m.position.set(...at); m.lookAt(0, 0, 0); s.add(m)
  }
  panel(7, 9, [-8, 3, 4], 5)
  panel(2, 11, [8, 1, 3], 7)
  panel(9, 5, [0, 9, 0], 4)
  panel(6, 3, [2, -8, 3], 0.9, '#ff9c8a')
  panel(3, 8, [4, 1, -8], 5, '#dcd2ff')
  const pmrem = new PMREMGenerator(renderer)
  const map = pmrem.fromScene(s, 0.02).texture
  pmrem.dispose()
  return map
}

class Thread extends Curve<Vector3> {
  getPoint(t: number, target = new Vector3()) {
    const a = t * Math.PI * 2 * 9, y = -0.62 - t * 1.0, r = (0.285 - 0.1 * Math.pow(t, 2.2)) * Math.min(1, t * 30, (1 - t) * 30 + 0.55)
    return target.set(Math.cos(a) * r, y, Math.sin(a) * r)
  }
}

export type Look = { rotation: number; tilt: number; scale: number; x: number; y: number; first: number; second: number }

/** Builds the tooth once. `draw` places it; `first` and `second` are how far down the picture each scan line is, 0 to 1. */
export function createTooth(canvas: HTMLCanvasElement, detail = 0.034) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.localClippingEnabled = true
  const scene = new Scene()
  scene.environment = studio(renderer)
  const camera = new PerspectiveCamera(26, 1, 0.1, 50)
  camera.position.set(0, 0, 8.4)
  const key = new DirectionalLight('#fff', 1.1); key.position.set(-3, 4, 5)
  scene.add(key, new AmbientLight('#efe8ff', 0.1))

  // Scan planes in world space: one hides what is above it, its twin what is below.
  const below1 = new Plane(new Vector3(0, -1, 0), 0), above1 = new Plane(new Vector3(0, 1, 0), 0)
  const below2 = new Plane(new Vector3(0, -1, 0), 0), above2 = new Plane(new Vector3(0, 1, 0), 0)

  const box: [[number, number, number], [number, number, number]] = [[-1.05, -1.95, -1], [1.05, 0.85, 1]]
  const whole = mesh(wholeTooth, detail, ...box)
  const tooth = new Group()
  const enamel = new MeshPhysicalMaterial({ color: '#efe9e6', roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 0.7, iridescenceIOR: 1.4, envMapIntensity: 0.72, clippingPlanes: [below1] })
  const glass = new MeshPhysicalMaterial({ color: '#e9dcff', roughness: 0.05, metalness: 0, transparent: true, opacity: 1, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.5, depthWrite: false, clippingPlanes: [above1, below2] })
  // Real glass is clear face-on and bright at its edges
  const edges = (m: MeshPhysicalMaterial, clear: number, edge: number) => {
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `diffuseColor.a = mix(${clear.toFixed(2)}, ${edge.toFixed(2)}, pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.0));\n#include <opaque_fragment>`) }
    m.customProgramCacheKey = () => `glass${clear}${edge}`
  }
  const glassBack = glass.clone(); glassBack.side = BackSide; glassBack.clippingPlanes = [above1, below2]
  edges(glass, 0.1, 0.85); edges(glassBack, 0.05, 0.4)
  const pulp = new MeshPhysicalMaterial({ color: '#ff4a33', emissive: '#ff2e14', emissiveIntensity: 0.6, roughness: 0.3, clearcoat: 1, clippingPlanes: [above1, below2] })
  const cap = new MeshPhysicalMaterial({ color: '#efe9e6', roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 0.7, envMapIntensity: 0.72, clippingPlanes: [above2] })
  const titanium = new MeshStandardMaterial({ color: '#c9d2d4', metalness: 1, roughness: 0.24, envMapIntensity: 1.25, clippingPlanes: [above2] })

  const backFaces = new Mesh(whole, glassBack); backFaces.renderOrder = 1
  const nerveMesh = new Mesh(mesh(nerve, detail * 0.7, [-0.75, -1.75, -0.4], [0.75, 0.5, 0.4]), pulp)
  const frontFaces = new Mesh(whole, glass); frontFaces.renderOrder = 2
  tooth.add(new Mesh(whole, enamel), backFaces, nerveMesh, frontFaces)
  const crownMesh = new Mesh(mesh(crownOnly, detail, [-1.05, -0.5, -1], [1.05, 0.85, 1]), cap)
  crownMesh.position.y = 0.05
  const post = new Mesh(new LatheGeometry([[0, -1.72], [0.1, -1.7], [0.15, -1.62], [0.19, -1.4], [0.235, -1], [0.25, -0.7], [0.25, -0.6], [0.3, -0.58], [0.3, -0.5], [0.22, -0.48], [0.24, -0.3], [0, -0.3]].map(([x, y]) => new Vector2(x, y)), 64), titanium)
  const thread = new Mesh(new TubeGeometry(new Thread(), 900, 0.034, 8), titanium)
  tooth.add(crownMesh, post, thread)
  scene.add(tooth)

  let w = 0, h = 0
  function resize(width: number, height: number, ratio = Math.min(2, devicePixelRatio)) {
    if (width === w && height === h) return
    w = width; h = height
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  function draw(l: Look) {
    tooth.rotation.set(l.tilt, l.rotation, 0)
    tooth.scale.setScalar(l.scale)
    tooth.position.set(l.x, l.y, 0)
    // Above a scan line you see the new version of the tooth, below it the old one
    const height = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360)
    const at = (v: number) => (v <= 0 ? 99 : v >= 1 ? -99 : height * (0.5 - v))
    const y1 = at(l.first), y2 = at(l.second)
    below1.constant = y1; above1.constant = -y1; below2.constant = y2; above2.constant = -y2
    renderer.render(scene, camera)
  }
  function dispose() {
    scene.traverse((o) => { if (o instanceof Mesh) { o.geometry.dispose(); (o.material as MeshStandardMaterial).dispose() } })
    scene.environment?.dispose(); renderer.dispose()
  }
  return { resize, draw, dispose, renderer }
}
