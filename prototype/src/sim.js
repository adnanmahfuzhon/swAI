// Adegan pabrik simulasi (dipakai bila kamera tablet tidak tersedia) + perbandingan gambar.

const VARIANTS = [
  { floor: '#c9ced4', wall: '#dfe3e8', body: '#c3c8cf', carX: 0.08, opX: 0.62, pillarX: 0.84 }, // walkway kiri
  { floor: '#c4c9cf', wall: '#d9dee4', body: '#bfc5cc', carX: 0.04, opX: 0.55, pillarX: 0.12 }, // tiang pos depan
  { floor: '#cdd1d6', wall: '#e2e5ea', body: '#c9ced4', carX: 0.18, opX: 0.40, pillarX: 0.9 }, // bumper
  { floor: '#c6cbd1', wall: '#dde1e6', body: '#c0c6cd', carX: 0.12, opX: 0.70, pillarX: 0.06 }, // console
]

/**
 * Gambar adegan line perakitan.
 * t: detik (animasi operator & unit), off: {dx, dy, rot} goyangan/geser kamera (piksel, derajat).
 */
export function drawScene(ctx, w, h, { variant = 0, t = 0, off = { dx: 0, dy: 0, rot: 0 }, label = true } = {}) {
  const v = VARIANTS[variant % VARIANTS.length]
  ctx.save()
  ctx.fillStyle = '#1d2433'
  ctx.fillRect(0, 0, w, h)
  ctx.translate(w / 2 + off.dx, h / 2 + off.dy)
  ctx.rotate((off.rot * Math.PI) / 180)
  ctx.translate(-w / 2, -h / 2)
  // dinding & atap
  ctx.fillStyle = v.wall; ctx.fillRect(-w * 0.2, -h * 0.2, w * 1.4, h * 0.75)
  ctx.fillStyle = '#9aa3ad'
  for (let i = -1; i < 9; i++) ctx.fillRect(i * w * 0.14, -h * 0.2, 6, h * 0.75)
  ctx.fillStyle = '#f7f7ef'
  for (let i = 0; i < 7; i++) ctx.fillRect(i * w * 0.15 + 20, h * 0.05, w * 0.09, 6)
  // rak biru
  ctx.fillStyle = '#7b8794'; ctx.fillRect(w * 0.66, h * 0.3, w * 0.2, h * 0.3)
  ctx.fillStyle = '#2f6fd6'
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) ctx.fillRect(w * 0.67 + c * w * 0.048, h * 0.31 + r * h * 0.072, w * 0.04, h * 0.05)
  // lantai
  ctx.fillStyle = v.floor; ctx.fillRect(-w * 0.2, h * 0.55, w * 1.4, h * 0.65)
  ctx.fillStyle = '#f2c400'
  ctx.fillRect(-w * 0.2, h * 0.6, w * 1.4, 8); ctx.fillRect(-w * 0.2, h * 0.86, w * 1.4, 10)
  // conveyor
  ctx.fillStyle = '#d8b400'; ctx.fillRect(-w * 0.2, h * 0.64, w * 1.4, h * 0.05)
  // body mobil (bergerak pelan)
  const cx = w * (v.carX + Math.sin((t / 60) * Math.PI * 2) * 0.008)
  const cy = h * 0.28
  ctx.fillStyle = v.body
  ctx.beginPath()
  ctx.moveTo(cx, cy + h * 0.32); ctx.lineTo(cx, cy + h * 0.16); ctx.lineTo(cx + w * 0.1, cy + h * 0.1)
  ctx.lineTo(cx + w * 0.18, cy); ctx.lineTo(cx + w * 0.42, cy); ctx.lineTo(cx + w * 0.5, cy + h * 0.12)
  ctx.lineTo(cx + w * 0.56, cy + h * 0.16); ctx.lineTo(cx + w * 0.56, cy + h * 0.32); ctx.closePath(); ctx.fill()
  ctx.fillStyle = '#8796a8'
  ctx.fillRect(cx + w * 0.19, cy + h * 0.03, w * 0.1, h * 0.09); ctx.fillRect(cx + w * 0.31, cy + h * 0.03, w * 0.1, h * 0.09)
  ctx.fillStyle = '#20252c'
  ctx.beginPath(); ctx.arc(cx + w * 0.1, cy + h * 0.33, h * 0.05, 0, 7); ctx.arc(cx + w * 0.46, cy + h * 0.33, h * 0.05, 0, 7); ctx.fill()
  // tiang pos + QR
  const px = w * v.pillarX
  ctx.fillStyle = '#9ea7b1'; ctx.fillRect(px - 22, -h * 0.2, 44, h * 0.98)
  ctx.fillStyle = '#fff'; ctx.fillRect(px - 18, h * 0.34, 36, 36)
  ctx.fillStyle = '#111'
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i * 3 + j * 7) % 3 !== 0) ctx.fillRect(px - 15 + i * 6.5, h * 0.34 + 3 + j * 6.5, 5.5, 5.5)
  // operator
  const ox = w * v.opX + Math.sin(t * 1.1) * w * 0.02
  const oy = h * 0.82
  ctx.strokeStyle = '#d5d9df'; ctx.lineCap = 'round'; ctx.lineWidth = 16
  ctx.beginPath(); ctx.moveTo(ox, oy - h * 0.3); ctx.lineTo(ox, oy - h * 0.14); ctx.stroke()
  ctx.lineWidth = 11
  ctx.beginPath(); ctx.moveTo(ox, oy - h * 0.14); ctx.lineTo(ox - 12, oy); ctx.moveTo(ox, oy - h * 0.14); ctx.lineTo(ox + 12, oy)
  const arm = Math.sin(t * 2) * 0.05
  ctx.moveTo(ox, oy - h * 0.27); ctx.lineTo(ox - w * 0.05, oy - h * (0.2 + arm))
  ctx.moveTo(ox, oy - h * 0.27); ctx.lineTo(ox - w * 0.035, oy - h * (0.16 - arm)); ctx.stroke()
  ctx.fillStyle = '#f0c9a0'; ctx.beginPath(); ctx.arc(ox, oy - h * 0.34, 13, 0, 7); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ox, oy - h * 0.355, 14, Math.PI, 0); ctx.fill()
  ctx.restore()
  if (label) {
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = '600 13px Poppins, system-ui'
    ctx.fillText('SIMULASI KAMERA · data dummy', 14, h - 12)
  }
}

const refCache = {}
/** Foto referensi (dataURL) untuk posisi kamera yang belum punya foto. */
export function refImageFor(variant = 0) {
  if (refCache[variant]) return refCache[variant]
  const c = document.createElement('canvas')
  c.width = 640; c.height = 360
  drawScene(c.getContext('2d'), c.width, c.height, { variant, t: 0, label: false })
  refCache[variant] = c.toDataURL('image/jpeg', 0.8)
  return refCache[variant]
}

/** Ambil sidik kecil (32×18 grayscale) dari canvas/video/img untuk perbandingan. */
export function signature(src) {
  const c = document.createElement('canvas')
  c.width = 32; c.height = 18
  const ctx = c.getContext('2d', { willReadFrequently: true })
  try { ctx.drawImage(src, 0, 0, 32, 18) } catch { return null }
  const d = ctx.getImageData(0, 0, 32, 18).data
  const g = new Float32Array(32 * 18)
  for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11
  return g
}

/** Kecocokan dua sidik (korelasi, 0–100%). */
export function matchScore(a, b) {
  if (!a || !b) return 0
  let ma = 0, mb = 0
  for (let i = 0; i < a.length; i++) { ma += a[i]; mb += b[i] }
  ma /= a.length; mb /= b.length
  let num = 0, da = 0, db = 0
  for (let i = 0; i < a.length; i++) { const x = a[i] - ma, y = b[i] - mb; num += x * y; da += x * x; db += y * y }
  const r = num / Math.sqrt(da * db || 1)
  return Math.max(0, Math.min(100, Math.round(((r - 0.3) / 0.6) * 100)))
}

export function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src })
}
