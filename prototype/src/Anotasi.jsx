import React, { useCallback, useMemo, useRef, useState } from 'react'
import { Player } from './cam.jsx'
import { Icon, PageBar, Modal, fmt, fmt1, dtk } from './ui.jsx'
import { refImageFor } from './sim.js'
import { JOBS, MODELS, SW_COLS, ORG, TODAY, CAT_NAME, aiCats, elementsOf, jobById } from './data.js'
import { analyze } from './ai.js'
import { useVideoUrl, uid } from './store.js'
import { FotoModal } from './PosisiKamera.jsx'
import Kesiapan from './Kesiapan.jsx'
import Tutorial from './Tutorial.jsx'
import SkeletonLayer from './Skeleton.jsx'
import { detectPose } from './pose.js'

const ANNOTATOR = 'Kristanto (GL)'
const CATS = SW_COLS.map((c) => c.key) // uk, fs, kp
const HANDS = [
  { k: 'both', label: 'Kedua tangan' },
  { k: 'right', label: 'Tangan kanan' },
  { k: 'left', label: 'Tangan kiri' },
  { k: 'any', label: 'Salah satu' },
]
const handName = (k) => HANDS.find((h) => h.k === k)?.label || 'Kedua tangan'
const AREA_MARGIN = 5 // % – area diperbesar sedikit karena pose hanya sampai pergelangan (usulan)
const MIN_IN_AREA = 0.5 // detik minimal tangan di area agar dianggap terpenuhi (usulan)
const WRIST = { left: 9, right: 10 }
const EMPTY = { start: null, end: null, labels: {}, note: '', area: [] }

/** B1 – Anotasi Video: rekam urutan kerja satu job, lalu nilai tiap poin urutan kerja langsung di list. */
export default function Anotasi(p) {
  const { annotations, setAnnotations, route, go } = p
  const sel = annotations.find((a) => a.id === route.annId)
  if (sel) return <Editor key={sel.id} a={sel} setA={(fn) => setAnnotations((x) => x.map((y) => (y.id === sel.id ? fn(y) : y)))} onBack={() => go('anotasi')} {...p} />
  return <Landing {...p} />
}

function isDone(s, cats) {
  return !!s && s.start != null && s.end != null && cats.every((c) => s.labels?.[c]) && (!cats.some((c) => s.labels[c] === 'NG') || !!s.note?.trim())
}

// ---------------- Daftar anotasi + status pembelajaran AI ----------------
function Landing({ annotations, aiModels, positions, go, setPositions, notify, review }) {
  const [adding, setAdding] = useState(false)
  const [tut, setTut] = useState(false)
  return (
    <main className="page">
      <PageBar crumbs={['SW Schedule', 'Training AI', 'Anotasi Video']} title="Anotasi Video" chip={`Annotator: ${ANNOTATOR}`}
        right={<span className="row gap-s"><button className="btn ghost big" onClick={() => setTut(true)}><Icon name="info" size={16} /> Tutorial</button><button className="btn primary big" onClick={() => setAdding(true)}><Icon name="plus" size={16} /> Tambah Anotasi</button></span>} />

      <section className="card mt">
        <h2 className="sec-h">Anotasi saya</h2>
        <table className="grid">
          <thead><tr><th>Job / Pos</th><th>Model</th><th>Kategori</th><th>Progres</th><th>Status</th><th /></tr></thead>
          <tbody>
            {annotations.map((a) => {
              const j = jobById(a.jobId)
              const els = elementsOf(a.jobId)
              const cats = a.cats || CATS
              const total = (a.cycles.length || 1) * els.length
              const done = Object.values(a.segs).filter((s) => isDone(s, cats)).length
              return (
                <tr key={a.id}>
                  <td><b>{j.name}</b><div className="muted xs">{j.pos} · {a.code}</div>{a.returnNote && a.status === 'Draft' && <div className="ret-note">Dikembalikan: {a.returnNote}</div>}</td>
                  <td>{[...new Set(a.cycles.map((c) => c.model || a.model))].join(', ')}</td>
                  <td className="small">{cats.map((c) => CAT_NAME[c]).join(', ')}</td>
                  <td><span className="row gap-s"><span className="meter sm"><div className="ok" style={{ width: `${Math.min(100, (done / total) * 100)}%` }} /></span><span className="small">{done}/{total} poin</span></span></td>
                  <td><span className={`st-pill ${a.status === 'Draft' ? 'warn' : ['Final', 'Disetujui'].includes(a.status) ? 'ok' : 'blue'}`}>{a.status}</span></td>
                  <td><span className="row gap-s">
                    <button className={`btn sm ${a.status === 'Draft' ? 'primary' : 'ghost'}`} onClick={() => go('anotasi', { annId: a.id })}>{a.status === 'Draft' ? 'Lanjutkan' : 'Lihat'}</button>
                    {a.status === 'Menunggu review' && <button className="btn sm outline" onClick={() => go('review')}>Review sekarang</button>}
                  </span></td>
                </tr>
              )
            })}
            {!annotations.length && <tr><td colSpan={6} className="center muted">Belum ada anotasi. Klik <b>Tambah Anotasi</b> untuk mulai.</td></tr>}
          </tbody>
        </table>
      </section>

      <section className="card mt-s">
        <h2 className="sec-h">Kesiapan Video AI per job × model kendaraan</h2>
        <p className="muted small">Cukup 1 anotasi per job × model kendaraan. Setelah disetujui GL/SH, anotasi itu menjadi <b>master</b> dan AI langsung bisa dipakai di Rekam dengan Video AI.</p>
        <Kesiapan aiModels={aiModels} positions={positions} review={review} annotations={annotations} go={go} />
      </section>
      {tut && <Tutorial onClose={() => setTut(false)} />}
      {adding && <TambahModal onClose={() => setAdding(false)} positions={positions} setPositions={setPositions} aiModels={aiModels} go={go} notify={notify} />}
    </main>
  )
}

// ---------------- Tambah anotasi: pilih job → posisi kamera → rekam ----------------
function TambahModal({ onClose, positions, setPositions, aiModels, go, notify }) {
  const [jobId, setJobId] = useState('J09')
  const [model, setModel] = useState('Fortuner')
  const [cats, setCats] = useState(CATS)
  const [form, setForm] = useState({ name: 'Walkway kiri', side: 'Kiri', mount: 'Tripod di walkway', img: null })
  const [foto, setFoto] = useState(false)
  const job = jobById(jobId)
  const pos = positions.filter((x) => x.jobId === jobId && x.status === 'Active')
  const m = aiModels[jobId]
  const variant = JOBS.findIndex((j) => j.id === jobId) % 4

  function savePos() {
    if (!form.name.trim()) return notify('Isi nama posisi', 'warn')
    if (!form.img) return notify('Ambil foto referensi dulu dari posisi observer', 'warn')
    const n = positions.filter((x) => x.jobId === jobId).length + 1
    const rec = {
      id: uid(), jobId, model: 'All Model', name: form.name.trim(), side: form.side, zone: `${job.pos} – dari garis awal pos sampai garis akhir pos`,
      qr: `QR-${ORG.lineCode}-P${job.pos.replace(/\D/g, '')}-${String(n).padStart(2, '0')}`, qrPlaced: true, minMatch: 85, used: 0, status: 'Active',
      dist: 2, height: 1.6, mount: form.mount, orient: 'Landscape', box: { x: 8, y: 12, w: 74, h: 74 }, ref: { variant, img: form.img }, tested: true, source: 'Dibuat dari Anotasi',
    }
    setPositions((ps) => [...ps, rec])
    notify(`Posisi "${rec.name}" disimpan ke Master Posisi Kamera`)
  }

  function start() {
    if (!cats.length) return notify('Pilih minimal 1 kategori', 'warn')
    go('video', { jobId, day: TODAY, key: `ann-${uid()}`, purpose: 'anotasi', model, cats })
  }

  return (
    <Modal onClose={onClose} wide className="tambah">
      <div className="m-head"><h2>Tambah Anotasi</h2><button className="icon-btn" onClick={onClose} aria-label="Tutup"><Icon name="x" /></button></div>
      <div className="m-body tambah-grid">
        <div>
          <div className="step-h"><span className="how-n">1</span> Pilih job</div>
          <div className="job-pick">
            {JOBS.map((j) => {
              const ok = positions.some((x) => x.jobId === j.id && x.status === 'Active')
              return (
                <button key={j.id} className={j.id === jobId ? 'on' : ''} onClick={() => setJobId(j.id)}>
                  <b>{j.name}</b><span className="muted xs">{j.pos}</span>
                  <span className={`xs ${ok ? 'txt-ok' : 'txt-warn'}`}>{ok ? 'Posisi kamera siap' : 'Posisi kamera belum ada'}</span>
                </button>
              )
            })}
          </div>
        </div>
        <div>
          <div className="step-h"><span className="how-n">2</span> Posisi kamera</div>
          {pos.length ? (
            <div className="pos-ok"><img src={pos[0].ref?.img || refImageFor(pos[0].ref?.variant || 0)} alt="" /><div><b>{pos.map((x) => x.name).join(', ')}</b><div className="txt-ok small"><Icon name="check" size={12} stroke={3} /> Terdaftar di Master Posisi Kamera</div></div></div>
          ) : (
            <div className="pos-new">
              <div className="banner warn"><Icon name="warn" size={14} /> {job.name} belum punya posisi kamera. Isi di sini, nanti tersimpan ke Master Posisi Kamera.</div>
              <div className="form-grid two mt-s">
                <label className="fld">Nama posisi<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
                <div className="fld">Sisi conveyor<span className="seg">{['Kiri', 'Kanan'].map((s) => <button key={s} className={form.side === s ? 'on' : ''} onClick={() => setForm({ ...form, side: s })}>{s}</button>)}</span></div>
                <label className="fld">Pemasangan<select value={form.mount} onChange={(e) => setForm({ ...form, mount: e.target.value })}>{['Tripod di walkway', 'Clamp di tiang', 'Dipegang'].map((x) => <option key={x}>{x}</option>)}</select></label>
                <div className="fld">Foto referensi
                  {form.img && <img className="ref-mini" src={form.img} alt="Foto referensi" />}
                  <button className="btn outline sm" onClick={() => setFoto(true)}><Icon name="camera" size={13} /> {form.img ? 'Ambil ulang' : 'Ambil dari tablet'}</button>
                </div>
              </div>
              <button className="btn primary block mt-s" onClick={savePos}>Simpan ke Master Posisi Kamera</button>
            </div>
          )}

          <div className="step-h mt"><span className="how-n">3</span> Model &amp; kategori yang dianotasi</div>
          <label className="fld">Model unit<select value={model} onChange={(e) => setModel(e.target.value)}>{MODELS.map((x) => <option key={x}>{x}</option>)}</select></label>
          <div className="cat-pick mt-s">
            {CATS.map((c) => (
              <label key={c} className={cats.includes(c) ? 'on' : ''}>
                <input type="checkbox" checked={cats.includes(c)} onChange={(e) => setCats((x) => (e.target.checked ? [...x, c] : x.filter((y) => y !== c)))} />
                <span><b>{CAT_NAME[c]}</b><small className={aiCats(m).includes(c) ? 'txt-ok' : 'txt-warn'}>{aiCats(m).includes(c) ? 'AI sudah belajar · menambah data' : 'Belum ada pembelajaran AI'}</small></span>
              </label>
            ))}
          </div>
        </div>
      </div>
      <div className="m-foot">
        <span className="muted small">Video direkam dari posisi kamera, 1 siklus (1 unit). Siklus lain bisa ditambah nanti.</span>
        <span className="grow" />
        <button className="btn ghost" onClick={onClose}>Batal</button>
        <button className="btn primary" disabled={!pos.length || !cats.length} onClick={start}><Icon name="rec" size={14} /> Mulai Rekam</button>
      </div>
      {foto && <FotoModal pos={{ name: form.name, qr: '-', ref: { variant }, box: { x: 8, y: 12, w: 74, h: 74 } }} job={job} onClose={() => setFoto(false)} onUse={(img) => { setForm((f) => ({ ...f, img })); setFoto(false) }} />}
    </Modal>
  )
}

// ---------------- Editor: list urutan kerja + video dengan alat tandai ----------------
function Editor({ a, setA, onBack, aiModels, setReview, notify, positions }) {
  const job = jobById(a.jobId)
  const els = elementsOf(a.jobId)
  const cats = a.cats || CATS
  const url = useVideoUrl(a.video.videoId)
  const pRef = useRef(null)
  const [t, setT] = useState(0)
  const [rate, setRate] = useState(1)
  const [cyc, setCyc] = useState(a.cycles[0]?.c || 1)
  const [elNo, setElNo] = useState(1)
  const [tool, setTool] = useState(null) // 'area' saat menggambar area kerja
  const [skel, setSkel] = useState(false)
  const [skelSt, setSkelSt] = useState(null)
  const [live, setLive] = useState(null) // { left, right } pergelangan di area (frame sekarang)
  const [checking, setChecking] = useState(null)
  const layerRef = useRef(null)
  const getSrc = useCallback(() => pRef.current?.source?.(), [])
  const [tut, setTut] = useState(false)
  const [drag, setDrag] = useState(null)
  const [range, setRange] = useState(null)
  const [adding, setAdding] = useState(false)
  const [newModel, setNewModel] = useState(a.model)
  const [, force] = useState(0)
  const last = useRef(0)
  const ro = a.status !== 'Draft'
  const model = aiModels[a.jobId]
  const learned = aiCats(model)
  const cycleDef = a.cycles.find((c) => c.c === cyc) || a.cycles[0]
  const pos = positions.find((x) => x.id === a.posId)

  // saran AI hanya untuk kategori yang sudah dipelajari
  const aiFor = useCallback((cy) => analyze({ jobId: a.jobId, model: cy.model || a.model, cycles: [{ c: 1, start: cy.start, end: cy.end, sec: cy.end - cy.start }], aiModel: model, seed: `${a.id}|${cy.c}` }), [a.jobId, a.id, a.model, model])
  const ai = useMemo(() => aiFor(cycleDef), [aiFor, cycleDef])

  const segOf = (n) => a.segs[`${cyc}|${n}`] || EMPTY
  const seg = segOf(elNo)
  const setSegN = (n, patch) => setA((x) => {
    const k = `${cyc}|${n}`
    return { ...x, segs: { ...x.segs, [k]: { ...(x.segs[k] || EMPTY), ...patch } } }
  })
  const startOf = (n) => segOf(n).start ?? (n === 1 ? cycleDef.start : segOf(n - 1).end)
  const doneCount = (c) => els.filter((e) => isDone(a.segs[`${c}|${e.no}`], cats)).length
  const fullCycles = a.cycles.filter((c) => doneCount(c.c) === els.length).length
  const totalDone = a.cycles.reduce((s, c) => s + doneCount(c.c), 0)

  const onTime = useCallback((x) => {
    if (range && x >= range[1]) { pRef.current?.pause(); setRange(null); force((v) => v + 1) }
    const n = performance.now()
    if (n - last.current > 100) { last.current = n; setT(x) }
  }, [range])

  function select(n, seek = true) {
    setElNo(n)
    const s = startOf(n)
    if (seek && s != null) pRef.current?.seek(s)
  }
  function playEl(n) {
    const s = startOf(n), e = segOf(n).end
    if (s == null) return
    setElNo(n)
    pRef.current.seek(s)
    setRange(e != null ? [s, e] : null)
    pRef.current.play(); setTimeout(() => force((v) => v + 1), 30)
  }
  const now = () => Math.round((pRef.current?.time() || 0) * 10) / 10
  function setStart(n) {
    const v = now()
    const e = segOf(n).end
    if (e != null && v >= e) return notify('Awal harus sebelum akhir', 'warn')
    setSegN(n, { start: v })
  }
  // tandai akhir poin ini = awal poin berikutnya, lalu pindah ke poin berikutnya
  function setEnd(n) {
    const v = now()
    const s = startOf(n)
    if (s != null && v <= s) return notify('Putar video sampai poin ini selesai, lalu tekan "Selesai di sini"', 'warn')
    setA((x) => {
      const segs = { ...x.segs }
      const k = `${cyc}|${n}`
      segs[k] = { ...(segs[k] || EMPTY), start: s, end: v }
      const nk = `${cyc}|${n + 1}`
      if (n < els.length && segs[nk]?.start == null) segs[nk] = { ...(segs[nk] || EMPTY), start: v }
      return { ...x, segs }
    })
    if (n < els.length) setElNo(n + 1)
  }
  function label(n, c, v) {
    setElNo(n)
    const cur = segOf(n)
    setSegN(n, { labels: { ...cur.labels, [c]: cur.labels[c] === v ? undefined : v }, ...(c === 'uk' ? { autoUk: false } : {}) })
  }
  function autoTimes() {
    setA((x) => {
      const segs = { ...x.segs }
      ai.segments[0].forEach((s) => { const k = `${cyc}|${s.elNo}`; segs[k] = { ...(segs[k] || EMPTY), start: s.start, end: s.end } })
      return { ...x, segs }
    })
    notify('Waktu tiap poin diisi dari pola AI – periksa dengan tombol Putar')
  }
  function addCycle() {
    const lc = a.cycles[a.cycles.length - 1]
    if (lc.end >= a.video.dur - 1) return notify('Video sudah habis. Rekam lagi untuk unit berikutnya.', 'warn')
    const cy = { c: lc.c + 1, start: lc.end, end: a.video.dur, model: newModel }
    setA((x) => ({ ...x, cycles: [...x.cycles, cy] }))
    setAdding(false); setCyc(cy.c); setElNo(1); pRef.current?.seek(cy.start)
    notify(`Siklus ${cy.c} (${newModel}) ditambahkan`)
  }
  function removeCycle(c) {
    if (!window.confirm(`Hapus siklus ${c} beserta labelnya?`)) return
    setA((x) => ({ ...x, cycles: x.cycles.filter((y) => y.c !== c), segs: Object.fromEntries(Object.entries(x.segs).filter(([k]) => !k.startsWith(`${c}|`))) }))
    setCyc(a.cycles[0].c)
  }
  function submit() {
    if (!fullCycles) return notify('Lengkapi semua poin urutan kerja di 1 siklus dulu', 'warn')
    const items = []
    for (const cy of a.cycles) {
      const cells = aiFor(cy).cells
      for (const e of els) {
        const s = a.segs[`${cy.c}|${e.no}`]
        if (!isDone(s, cats)) continue
        for (const c of cats) {
          const sug = cells[`${e.no}|${c}`]
          items.push({ id: uid(), annId: a.id, jobId: a.jobId, elNo: e.no, cycle: cy.c, col: c, label: s.labels[c], ai: sug ? (sug.ai === 'MANUAL' ? 'cek manual' : sug.ai) : 'belum belajar', aiConf: sug?.conf || 0, annotator: a.annotator.split(' ')[0], ts: s.start, te: s.end, note: s.labels[c] === 'NG' ? s.note : '', area: s.area, status: 'Menunggu', video: a.video, vehicle: cy.model || a.model, source: `Anotasi · ${cy.model || a.model}` })
        }
      }
    }
    setReview((r) => [...items, ...r])
    setA((x) => ({ ...x, status: 'Menunggu review', submittedAt: new Date().toISOString() }))
    notify(`${items.length} label dikirim ke Review & Validasi`)
  }

  // gambar 1 area kerja per poin urutan kerja
  const boxEvt = {
    onPointerDown: (e) => {
      if (tool !== 'area' || ro) return
      const r = e.currentTarget.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
      setDrag({ r, x0: x, y0: y, x1: x, y1: y })
    },
    onPointerMove: (e) => drag && setDrag((d) => ({ ...d, x1: (e.clientX - d.r.left) / d.r.width, y1: (e.clientY - d.r.top) / d.r.height })),
    onPointerUp: () => {
      if (!drag) return
      const b = { x: Math.min(drag.x0, drag.x1) * 100, y: Math.min(drag.y0, drag.y1) * 100, w: Math.abs(drag.x1 - drag.x0) * 100, h: Math.abs(drag.y1 - drag.y0) * 100, tag: 'area kerja' }
      setDrag(null)
      if (b.w > 2 && b.h > 2) { setSegN(elNo, { area: [b], hand: seg.hand || 'both', auto: null }); setTool(null) }
    },
  }

  // pergelangan (koordinat 0..1 dari sumber video) → apakah di dalam area (persen kotak player)
  function wristIn(kp, area, src) {
    const el = layerRef.current
    if (!kp || kp[2] < 0.4 || !area || !el || !src) return null
    const W = el.clientWidth, H = el.clientHeight
    const w = src.videoWidth || src.width, h = src.videoHeight || src.height
    const sc = Math.min(W / w, H / h)
    const X = ((W - w * sc) / 2 + kp[0] * w * sc) / W * 100, Y = ((H - h * sc) / 2 + kp[1] * h * sc) / H * 100
    return X >= area.x - AREA_MARGIN && X <= area.x + area.w + AREA_MARGIN && Y >= area.y - AREA_MARGIN && Y <= area.y + area.h + AREA_MARGIN
  }
  const onPose = useCallback((people) => {
    const ar = segOf(elNo).area?.[0]
    const p = people[0]
    if (!ar || !p) return setLive(p ? { none: true } : null)
    const src = getSrc()
    setLive({ left: wristIn(p.kps[WRIST.left], ar, src), right: wristIn(p.kps[WRIST.right], ar, src) })
  }, [elNo, a.segs, cyc]) // eslint-disable-line react-hooks/exhaustive-deps

  const handOk = (hand, l, r) => (hand === 'right' ? r : hand === 'left' ? l : hand === 'any' ? l || r : l && r)
  // cek otomatis 1 poin: ambil frame tiap ±0,25 dtk di rentang poin, hitung lama pergelangan di area
  async function autoCheck(n) {
    const s = segOf(n), s0 = startOf(n), ar = s.area?.[0]
    if (!ar || s0 == null || s.end == null) return notify('Tentukan waktu poin & gambar area kerja dulu', 'warn')
    const hand = s.hand || 'both'
    pRef.current.pause(); setRange(null)
    const dur = s.end - s0
    const step = Math.max(0.25, dur / 24)
    let inL = 0, inR = 0, ok = 0, seen = 0, frames = 0
    setChecking({ n, p: 0 })
    for (let t = s0; t <= s.end; t += step) {
      await seekFrame(t)
      const src = getSrc()
      const p = (await detectPose(src).catch(() => []))[0]
      frames++
      if (p) {
        const l = wristIn(p.kps[WRIST.left], ar, src), r = wristIn(p.kps[WRIST.right], ar, src)
        const need = hand === 'right' ? [r] : hand === 'left' ? [l] : [l, r]
        if (need.some((x) => x !== null)) seen++
        if (l) inL += step
        if (r) inR += step
        if (handOk(hand, !!l, !!r)) ok += step
      }
      setChecking({ n, p: Math.min(100, Math.round(((t - s0) / (dur || 1)) * 100)) })
    }
    setChecking(null)
    const detail = `kanan ${dtk(inR)}, kiri ${dtk(inL)} di area`
    let res
    if (seen < Math.max(1, frames * 0.3)) res = { res: 'CEK', text: `Perlu dicek – pergelangan ${hand === 'right' ? 'kanan' : hand === 'left' ? 'kiri' : ''} tidak terlihat jelas` }
    else if (ok >= Math.min(MIN_IN_AREA, dur * 0.5)) res = { res: 'OK', text: `OK – ${handName(hand).toLowerCase()} masuk area kerja (${detail})` }
    else res = { res: 'NG', text: `NG – ${handName(hand).toLowerCase()} tidak masuk area kerja (${detail})` }
    setA((x) => {
      const k = `${cyc}|${n}`
      const cur = x.segs[k] || EMPTY
      const labels = { ...cur.labels }
      let note = cur.note
      // isi Urutan Kerja dari hasil cek bila masih kosong atau sebelumnya diisi oleh cek otomatis
      const autoNote = (h) => `${handName(h)} tidak masuk area kerja`
      if (res.res !== 'CEK' && cats.includes('uk') && (!labels.uk || cur.autoUk)) {
        labels.uk = res.res
        if (res.res === 'NG' && (!note?.trim() || cur.autoUk)) note = autoNote(hand)
        if (res.res === 'OK' && cur.autoUk && note?.endsWith('tidak masuk area kerja')) note = ''
        return { ...x, segs: { ...x.segs, [k]: { ...cur, labels, note, auto: res, autoUk: true } } }
      }
      return { ...x, segs: { ...x.segs, [k]: { ...cur, labels, note, auto: res } } }
    })
    pRef.current.seek(s0)
    notify(`Poin ${n}: ${res.text}`, res.res === 'OK' ? 'ok' : 'warn')
  }
  function seekFrame(t) {
    return new Promise((resolve) => {
      const src = getSrc()
      pRef.current.seek(t)
      if (src?.tagName === 'VIDEO') {
        const done = () => { src.removeEventListener('seeked', done); resolve() }
        src.addEventListener('seeked', done)
        setTimeout(done, 800)
      } else requestAnimationFrame(() => requestAnimationFrame(resolve))
    })
  }
  const playing = pRef.current?.playing?.()
  const togglePlay = () => { setRange(null); playing ? pRef.current.pause() : pRef.current.play(); setTimeout(() => force((v) => v + 1), 30) }
  const cs = cycleDef.start, ce = cycleDef.end
  const pct = (x) => `${Math.max(0, Math.min(100, ((x - cs) / (ce - cs || 1)) * 100))}%`
  const curEl = els.find((e) => e.no === elNo)
  const st = (s) => (isDone(s, cats) ? (cats.some((c) => s.labels[c] === 'NG') ? 'ng' : 'ok') : s?.end != null ? 'time' : '')

  const total = a.cycles.length * els.length
  const sCur = segOf(elNo)
  const s0Cur = startOf(elNo)
  return (
    <main className="page an3 an4">
      <PageBar crumbs={['Training AI', 'Anotasi Video', job.name]} title={`Anotasi · ${job.name}`} chip={`${job.pos} · ${pos?.name || 'posisi kamera'} · ${a.code}`}
        right={(
          <span className="row gap-s">
            <span className="an4-prog" title="Poin selesai dinilai"><span className="meter sm"><div className="ok" style={{ width: `${(totalDone / total) * 100}%` }} /></span>{totalDone}/{total} poin</span>
            <button className="btn ghost" onClick={() => setTut(true)} aria-label="Tutorial"><Icon name="info" size={14} /> Tutorial</button>
            <button className="btn ghost" onClick={onBack}><Icon name="back" size={14} /> Daftar</button>
            {ro ? <span className="st-pill ok">{a.status}</span>
              : <button className="btn success" disabled={!fullCycles} title={fullCycles ? '' : 'Nilai semua poin di 1 siklus dulu'} onClick={submit}>Kirim untuk Review</button>}
          </span>
        )} />

      <div className="an4-cats">
        <span className="lbl-caps">Kategori dinilai:</span>
        {CATS.map((c) => (
          <label key={c} className={`cat-chip ${cats.includes(c) ? 'on' : ''}`} title={learned.includes(c) ? `Saran AI aktif (${model.version})` : 'AI belum bisa dipakai – belum ada pembelajaran'}>
            <input type="checkbox" disabled={ro} checked={cats.includes(c)} onChange={(e) => setA((x) => ({ ...x, cats: e.target.checked ? [...cats, c] : cats.filter((y) => y !== c) }))} />
            {CAT_NAME[c]}{!learned.includes(c) && <small className="ai-none">AI belum belajar</small>}
          </label>
        ))}
      </div>

      <div className="an4-grid">
        <div className="card pad-s an4-left">
          <Player ref={pRef} url={url} sim={a.video.sim} rate={rate} onTime={onTime} className="an-player">
            <SkeletonLayer on={skel && !checking} getSource={getSrc} onStatus={setSkelSt} onResult={onPose} />
            <div ref={layerRef} className={`box-layer ${tool ? 'on' : ''}`} {...boxEvt}>
              {(seg.area || []).filter((b) => !b.point).slice(0, 1).map((b, i) => (
                <div key={i} className={`abox area ${skel && live && !live.none ? (handOk(seg.hand || 'both', live.left, live.right) ? 'hit' : 'miss') : ''}`} style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}><span>Area kerja poin {elNo} · {handName(seg.hand)}</span></div>
              ))}
              {drag && <div className="abox draw" style={{ left: `${Math.min(drag.x0, drag.x1) * 100}%`, top: `${Math.min(drag.y0, drag.y1) * 100}%`, width: `${Math.abs(drag.x1 - drag.x0) * 100}%`, height: `${Math.abs(drag.y1 - drag.y0) * 100}%` }} />}
            </div>
            {!ro && (
              <div className="vtools" role="toolbar" aria-label="Alat tandai di video">
                <button className={`t0 ${tool === 'area' ? 'on' : ''}`} aria-pressed={tool === 'area'} onClick={() => { setTool(tool === 'area' ? null : 'area'); pRef.current?.pause(); setTimeout(() => force((v) => v + 1), 30) }}>
                  <Icon name="box" size={13} /> {seg.area?.length ? 'Ubah area kerja' : 'Area kerja'}</button>
                <button className={`sk ${skel ? 'on' : ''}`} aria-pressed={skel} onClick={() => setSkel(!skel)} title="Deteksi skeleton operator (YOLO26n-pose)"><Icon name="user" size={13} /> Skeleton</button>
                {seg.area?.length > 0 && <button className="del" onClick={() => setSegN(elNo, { area: [], auto: null })} aria-label="Hapus area kerja"><Icon name="trash" size={13} /></button>}
              </div>
            )}
            {tool === 'area' && <div className="box-hint">Seret kotak area kerja poin {elNo} (tempat tangan harus berada)</div>}
          </Player>
          <div className="ctl">
            <button className="icon-btn lg" aria-label="Mundur 1 frame" onClick={() => pRef.current.seek(pRef.current.time() - 1 / 30)}><Icon name="frameprev" size={18} /></button>
            <button className="play-btn" aria-label={playing ? 'Jeda' : 'Putar'} onClick={togglePlay}><Icon name={playing ? 'stop' : 'play'} size={20} /></button>
            <button className="icon-btn lg" aria-label="Maju 1 frame" onClick={() => pRef.current.seek(pRef.current.time() + 1 / 30)}><Icon name="framenext" size={18} /></button>
            <span className="seg sm">{[0.5, 1, 2].map((r) => <button key={r} className={rate === r ? 'on' : ''} onClick={() => setRate(r)}>{r}×</button>)}</span>
            <span className="grow" /><b className="tnum">{fmt1(t)} / {fmt(a.video.dur)}</b>
          </div>
          <div className="scrub" role="slider" aria-label="Posisi video siklus ini" aria-valuenow={Math.round(t)} tabIndex={0}
            onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); pRef.current.seek(cs + ((e.clientX - r.left) / r.width) * (ce - cs)) }}>
            {els.map((e) => { const s = segOf(e.no); const s0 = startOf(e.no); return s0 != null && s.end != null ? <span key={e.no} className={`sblk ${st(s)} ${e.no === elNo ? 'on' : ''}`} style={{ left: pct(s0), width: `calc(${pct(s.end)} - ${pct(s0)})` }}>{e.no}</span> : null })}
            {t >= cs && t <= ce && <span className="playhead" style={{ left: pct(t) }} />}
          </div>

          {curEl && (
            <div className="mark-bar">
              <div className="mb-info">
                <span className="mb-n">{curEl.no}</span>
                <div className="grow"><b>{curEl.kata} {curEl.name}</b>
                  <div className="tnum small">{s0Cur != null ? fmt1(s0Cur) : '--'} → {sCur.end != null ? fmt1(sCur.end) : '--'}{s0Cur != null && sCur.end != null && <span className="muted"> ({dtk(sCur.end - s0Cur)})</span>}</div></div>
                <button className="icon-btn" aria-label="Poin sebelumnya" disabled={elNo <= 1} onClick={() => select(elNo - 1)}><Icon name="chevron" size={18} className="rot90" /></button>
                <button className="icon-btn" aria-label="Poin berikutnya" disabled={elNo >= els.length} onClick={() => select(elNo + 1)}><Icon name="chevron" size={18} className="rot-90" /></button>
              </div>
              <div className="mb-btns">
                <button className="btn ghost" disabled={s0Cur == null} onClick={() => playEl(elNo)}><Icon name="play" size={13} /> Putar poin</button>
                {!ro && <button className="btn outline" onClick={() => setStart(elNo)}><Icon name="bracketL" size={14} /> Mulai di sini</button>}
                {!ro && <button className="btn primary" onClick={() => setEnd(elNo)}><Icon name="bracketR" size={14} /> Selesai di sini</button>}
              </div>
              <div className="area-bar">
                <span className="lbl-caps">Tangan wajib di area:</span>
                <span className="seg sm" role="radiogroup" aria-label="Tangan wajib di area kerja">
                  {HANDS.map((h) => <button key={h.k} role="radio" aria-checked={(sCur.hand || 'both') === h.k} disabled={ro} className={(sCur.hand || 'both') === h.k ? 'on' : ''} onClick={() => setSegN(elNo, { hand: h.k, auto: null })}>{h.label}</button>)}
                </span>
                {!sCur.area?.length && !ro && <button className="btn sm outline" onClick={() => { setTool('area'); pRef.current?.pause() }}><Icon name="box" size={12} /> Gambar area kerja</button>}
                {sCur.area?.length > 0 && !ro && <button className="btn sm primary" disabled={!!checking || s0Cur == null || sCur.end == null} onClick={() => autoCheck(elNo)}>
                  <Icon name="user" size={12} /> {checking?.n === elNo ? `Mengecek… ${checking.p}%` : 'Cek tangan otomatis'}</button>}
              </div>
              {sCur.auto && <div className={`auto-res ${sCur.auto.res.toLowerCase()}`}>{sCur.auto.text}</div>}
              {skel && (
                <div className="skel-bar">
                  {!skelSt || skelSt.state === 'load' ? 'Memuat model YOLO26n-pose…' : skelSt.state === 'error' ? `Model gagal dimuat: ${skelSt.msg}` : !skelSt.n ? 'Belum ada orang terdeteksi di frame ini'
                    : !sCur.area?.length ? `Skeleton: ${skelSt.n} orang terdeteksi · gambar area kerja untuk cek tangan`
                      : live && !live.none ? <>Frame ini: tangan kanan {live.right == null ? 'tidak terlihat' : live.right ? 'di area ✓' : 'di luar area'} · tangan kiri {live.left == null ? 'tidak terlihat' : live.left ? 'di area ✓' : 'di luar area'}</> : 'Mendeteksi…'}
                </div>
              )}
              {range && <div className="pill-ai">Memutar poin {elNo}: {fmt(range[0])}–{fmt(range[1])}</div>}
            </div>
          )}
        </div>

        <section className="card an4-right">
          <div className="cyc-tabs2" role="tablist">
            {a.cycles.map((c) => (
              <button key={c.c} role="tab" aria-selected={c.c === cyc} className={c.c === cyc ? 'on' : ''} onClick={() => { setCyc(c.c); setElNo(1); pRef.current?.seek(c.start) }}>
                Siklus {c.c} · {c.model || a.model} <small>{doneCount(c.c)}/{els.length}</small>
              </button>
            ))}
            {!ro && (adding ? (
              <span className="add-inline"><select value={newModel} onChange={(e) => setNewModel(e.target.value)} aria-label="Model unit berikutnya">{MODELS.map((x) => <option key={x}>{x}</option>)}</select>
                <button className="btn primary sm" onClick={addCycle}>Tambah</button><button className="btn ghost sm" onClick={() => setAdding(false)}>Batal</button></span>
            ) : <button className="add-link" onClick={() => setAdding(true)}><Icon name="plus" size={14} /> Siklus lain</button>)}
            {a.cycles.length > 1 && !ro && cyc !== a.cycles[0].c && <button className="link small" onClick={() => removeCycle(cyc)}>Hapus siklus ini</button>}
          </div>
          {!ro && learned.length > 0 && <button className="btn ghost sm mt-s" onClick={autoTimes}><Icon name="sparkle" size={13} /> Isi waktu dari pola AI</button>}

          <ol className="pt-list">
            {els.map((e) => {
              const s = segOf(e.no)
              const s0 = startOf(e.no)
              const hasNg = cats.some((c) => s.labels[c] === 'NG')
              return (
                <li key={e.no} className={`pt ${e.no === elNo ? 'sel' : ''} ${st(s)}`} onClick={() => select(e.no)}>
                  <div className="pt-top">
                    <span className={`seq-n ${st(s)}`}>{isDone(s, cats) ? <Icon name={st(s) === 'ng' ? 'x' : 'check'} size={12} stroke={3} /> : e.no}</span>
                    <div className="grow"><b>{e.kata}</b> {e.name}
                      <div className="muted xs tnum">{s0 != null ? fmt1(s0) : '--'} → {s.end != null ? fmt1(s.end) : '--'} · {e.eis}{s.pose ? ' · pose ✓' : ''}</div></div>
                    <button className="btn ghost xs" disabled={s0 == null || s.end == null} onClick={(ev) => { ev.stopPropagation(); playEl(e.no) }} aria-label={`Putar poin ${e.no}`}><Icon name="play" size={11} /></button>
                  </div>
                  <div className="pt-cats" onClick={(ev) => ev.stopPropagation()}>
                    {cats.map((c) => {
                      const sug = ai.cells[`${e.no}|${c}`]
                      const v = s.labels[c]
                      return (
                        <div key={c} className="pt-cat">
                          <small>{CAT_NAME[c]}{sug ? <span className={`sug ${v && sug.ai !== 'MANUAL' && v !== sug.ai ? 'diff' : ''}`}> · AI {sug.ai === 'MANUAL' ? 'cek' : sug.ai}</span> : ''}</small>
                          <span className="okng sm" role="radiogroup" aria-label={`${CAT_NAME[c]} poin ${e.no}`}>
                            {['OK', 'NG'].map((x) => <button key={x} role="radio" aria-checked={v === x} disabled={ro} className={v === x ? `on ${x.toLowerCase()}` : ''} onClick={() => label(e.no, c, x)}>{x}</button>)}
                          </span>
                        </div>
                      )
                    })}
                    <button className={`btn xs pt-mark ${s.area?.length ? 'ghost' : 'outline'}`} onClick={() => { select(e.no); if (!s.area?.length) setTool('area') }} title="Area kerja poin ini">
                      <Icon name="box" size={12} /> {s.area?.length ? `${handName(s.hand)}${s.auto ? ` · ${s.auto.res}` : ''}` : 'Area'}</button>
                  </div>
                  {hasNg && <input className={`ng-note ${!s.note?.trim() ? 'need' : ''}`} onClick={(ev) => ev.stopPropagation()} disabled={ro} placeholder="Wajib: kenapa NG" value={s.note} onChange={(ev) => setSegN(e.no, { note: ev.target.value })} aria-label={`Catatan NG poin ${e.no}`} />}
                </li>
              )
            })}
          </ol>
        </section>
      </div>
      {tut && <Tutorial onClose={() => setTut(false)} />}
    </main>
  )
}
