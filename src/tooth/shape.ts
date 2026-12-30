import { BufferAttribute, BufferGeometry } from 'three'

/** Distance from a point to a surface: negative inside. Every shape on the page is described this way. */
type Field = (x: number, y: number, z: number) => number

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
/** Joins two shapes with a soft seam `k` wide. */
const join = (a: number, b: number, k: number) => { const h = clamp(0.5 + (0.5 * (b - a)) / k); return mix(b, a, h) - k * h * (1 - h) }

/** The part you see: a molar's crown, seen with the chewing side up (+y). */
const crown: Field = (x, y, z) => {
  const t = clamp((y + 0.35) / 1.1) // 0 at the gum, 1 at the top
  const belly = 0.6 + 0.24 * Math.sin(Math.min(1, t * 1.05 + 0.12) * Math.PI * 0.78)
  const wx = belly * 1.04, wz = belly * 0.94
  // Rounded square seen from above, slightly pinched in the middle of each side like a real molar
  const pinch = 1 + 0.045 * Math.cos(4 * Math.atan2(z, x)) * -1
  const r = (Math.pow(Math.pow(Math.abs(x / wx), 2.9) + Math.pow(Math.abs(z / wz), 2.9), 1 / 2.9) * pinch - 1) * belly
  // Four cusps with a cross-shaped valley between them
  const cusp = (cx: number, cz: number, h: number) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / 0.085)
  const top = 0.4 + cusp(-0.36, 0.32, 0.27) + cusp(0.36, 0.32, 0.25) + cusp(-0.36, -0.32, 0.24) + cusp(0.36, -0.32, 0.26)
    - 0.05 * Math.exp(-(x * x) / 0.006) - 0.05 * Math.exp(-(z * z) / 0.006)
  const cap = (y - top) * 0.62
  const bottom = -0.42 - y
  const side = r * 0.8
  const k = 0.22
  const h = clamp(0.5 - (0.5 * (cap - side)) / k)
  const upper = mix(cap, side, h) + k * h * (1 - h)
  const j = clamp(0.5 - (0.5 * (bottom - upper)) / 0.26) // rounded at the gum line too
  return mix(bottom, upper, j) + 0.26 * j * (1 - j)
}

/** One tapering, slightly curved root. */
const root = (sx: number, sz: number): Field => (x, y, z) => {
  const t = clamp((-0.2 - y) / 1.5)
  const cx = sx * (0.3 + 0.13 * Math.sin(t * Math.PI * 0.85)), cz = sz * (0.12 + 0.06 * t)
  const rad = mix(0.4, 0.1, Math.pow(t, 0.85))
  const flat = Math.hypot((x - cx) * 1.06, (z - cz) * 0.86) - rad
  const tip = Math.hypot(x - cx, y + 1.7, z - cz) - 0.1
  return y < -1.7 ? tip : y > -0.2 ? Math.hypot(flat + rad, y + 0.2) - rad : flat * 0.92
}
const left = root(-1, 0.4), right = root(1, -0.4)

export const wholeTooth: Field = (x, y, z) => join(crown(x, y, z), Math.min(left(x, y, z), right(x, y, z)), 0.34)

/** The nerve: a small chamber in the crown with a canal down each root. */
export const nerve: Field = (x, y, z) => {
  const chamber = Math.hypot(x / 1.35, (y - 0.02) / 0.85, z) - 0.2
  const horn = (s: number) => { const t = clamp(y / 0.34); return Math.hypot(x - s * mix(0.12, 0.24, t), y - clamp(y, 0, 0.34), z) - mix(0.1, 0.035, t) }
  const canal = (s: number) => {
    const t = clamp((-0.1 - y) / 1.5)
    const cx = s * mix(0.16, 0.3 + 0.13 * Math.sin(t * Math.PI * 0.85), smooth(0, 0.3, t)), cz = s * 0.4 * (0.12 + 0.06 * t)
    return Math.hypot(x - cx, y - clamp(y, -1.6, -0.1), z - cz) - mix(0.085, 0.022, t)
  }
  return join(join(chamber, Math.min(horn(1), horn(-1)), 0.1), Math.min(canal(1), canal(-1)), 0.1)
}

export const crownOnly: Field = (x, y, z) => Math.max(crown(x, y, z), -0.36 - y)

/** Turns a field into a mesh ("surface nets"), with normals taken from the field so it stays perfectly smooth. */
export function mesh(f: Field, step: number, min: [number, number, number], max: [number, number, number]) {
  const n = min.map((m, i) => Math.ceil((max[i] - m) / step) + 1)
  const [nx, ny, nz] = n
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  const v = new Float32Array(nx * ny * nz)
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[at(i, j, k)] = f(min[0] + i * step, min[1] + j * step, min[2] + k * step)
  const id = new Int32Array(v.length).fill(-1)
  const pos: number[] = [], nor: number[] = [], idx: number[] = []
  const corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]]
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = corners.map(([a, b, d]) => v[at(i + a, j + b, k + d)])
    let count = 0, x = 0, y = 0, z = 0
    for (const [a, b] of edges) {
      if (c[a] < 0 === c[b] < 0) continue
      const t = c[a] / (c[a] - c[b])
      x += mix(corners[a][0], corners[b][0], t); y += mix(corners[a][1], corners[b][1], t); z += mix(corners[a][2], corners[b][2], t); count++
    }
    if (!count) continue
    const p = [min[0] + (i + x / count) * step, min[1] + (j + y / count) * step, min[2] + (k + z / count) * step]
    const e = step * 0.6
    const g = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]
    const l = Math.hypot(...g) || 1
    id[at(i, j, k)] = pos.length / 3
    pos.push(...p); nor.push(g[0] / l, g[1] / l, g[2] / l)
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d) }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = v[at(i, j, k)] < 0
    if (a !== v[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !a)
    if (a !== v[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !a)
    if (a !== v[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !a)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3))
  g.setIndex(idx)
  return g
}
