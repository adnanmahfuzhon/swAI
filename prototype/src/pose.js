// Deteksi skeleton operator dengan YOLO26n-pose (Ultralytics, ONNX) langsung di browser tablet.
// Model: 17 titik tubuh COCO (tanpa jari). Lisensi model AGPL-3.0 – pemakaian internal perusahaan butuh Enterprise License (usulan).
export const KP_NAMES = ['Hidung', 'Mata kiri', 'Mata kanan', 'Telinga kiri', 'Telinga kanan', 'Bahu kiri', 'Bahu kanan', 'Siku kiri', 'Siku kanan',
  'Pergelangan kiri', 'Pergelangan kanan', 'Pinggul kiri', 'Pinggul kanan', 'Lutut kiri', 'Lutut kanan', 'Pergelangan kaki kiri', 'Pergelangan kaki kanan']
export const SKELETON = [[5, 6], [5, 7], [7, 9], [6, 8], [8, 10], [5, 11], [6, 12], [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 6]]
const SIZE = 640
const BASE = typeof document !== 'undefined' ? new URL(import.meta.env.BASE_URL, document.baseURI).href : '/'

let sessP = null
let ortMod = null
/** Muat model sekali (±10 MB). */
export function loadPose() {
  if (!sessP) {
    sessP = (async () => {
      ortMod = await import('onnxruntime-web/wasm')
      ortMod.env.wasm.wasmPaths = `${BASE}ort/`
      ortMod.env.wasm.numThreads = 1
      return ortMod.InferenceSession.create(`${BASE}models/yolo26n-pose.onnx`, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' })
    })()
    sessP.catch(() => { sessP = null })
  }
  return sessP
}

const cv = typeof document !== 'undefined' ? document.createElement('canvas') : null
/** Deteksi orang + 17 keypoint pada frame video/canvas. Koordinat hasil 0..1 relatif terhadap sumber. */
export async function detectPose(src, minScore = 0.35) {
  const sess = await loadPose()
  const w = src.videoWidth || src.width, h = src.videoHeight || src.height
  if (!w || !h) return []
  const r = Math.min(SIZE / w, SIZE / h)
  const nw = Math.round(w * r), nh = Math.round(h * r)
  const px = (SIZE - nw) / 2, py = (SIZE - nh) / 2
  cv.width = SIZE; cv.height = SIZE
  const ctx = cv.getContext('2d', { willReadFrequently: true })
  ctx.fillStyle = 'rgb(114,114,114)'; ctx.fillRect(0, 0, SIZE, SIZE)
  ctx.drawImage(src, px, py, nw, nh)
  const d = ctx.getImageData(0, 0, SIZE, SIZE).data
  const n = SIZE * SIZE
  const arr = new Float32Array(3 * n)
  for (let i = 0; i < n; i++) { arr[i] = d[i * 4] / 255; arr[n + i] = d[i * 4 + 1] / 255; arr[2 * n + i] = d[i * 4 + 2] / 255 }
  const input = new ortMod.Tensor('float32', arr, [1, 3, SIZE, SIZE])
  const out = await sess.run({ [sess.inputNames[0]]: input })
  const o = out[sess.outputNames[0]]
  const v = o.data
  const people = []
  const nx = (x) => (x - px) / r / w, ny = (y) => (y - py) / r / h
  if (o.dims.length === 3 && o.dims[1] === 56) {
    // keluaran mentah (1, 56, N): cx, cy, w, h, skor, 17×(x, y, conf) per anchor → perlu NMS
    const N = o.dims[2]
    const cand = []
    for (let i = 0; i < N; i++) {
      const sc = v[4 * N + i]
      if (sc < minScore) continue
      const cx = v[i], cy = v[N + i], bw = v[2 * N + i], bh = v[3 * N + i]
      const kps = []
      for (let k = 0; k < 17; k++) kps.push([nx(v[(5 + k * 3) * N + i]), ny(v[(6 + k * 3) * N + i]), v[(7 + k * 3) * N + i]])
      cand.push({ score: sc, box: [nx(cx - bw / 2), ny(cy - bh / 2), nx(cx + bw / 2), ny(cy + bh / 2)], kps })
    }
    cand.sort((p, q) => q.score - p.score)
    for (const c of cand) if (!people.some((p) => iou(p.box, c.box) > 0.5)) people.push(c)
  } else {
    // keluaran end-to-end (1, 300, 57): x1, y1, x2, y2, skor, kelas, 17×(x, y, conf)
    const [, rows, cols] = o.dims
    for (let i = 0; i < rows; i++) {
      const b = i * cols
      if (v[b + 4] < minScore) continue
      const kps = []
      for (let k = 0; k < 17; k++) kps.push([nx(v[b + 6 + k * 3]), ny(v[b + 7 + k * 3]), v[b + 8 + k * 3]])
      people.push({ score: v[b + 4], box: [nx(v[b]), ny(v[b + 1]), nx(v[b + 2]), ny(v[b + 3])], kps })
    }
  }
  return people.sort((a, b) => b.score - a.score).slice(0, 3)
}

function iou(a, b) {
  const x1 = Math.max(a[0], b[0]), y1 = Math.max(a[1], b[1]), x2 = Math.min(a[2], b[2]), y2 = Math.min(a[3], b[3])
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1)
  const u = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter
  return u > 0 ? inter / u : 0
}
