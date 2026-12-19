import React, { useCallback, useMemo, useRef, useState } from 'react'
import { Player } from './cam.jsx'
import { Icon, PageBar, Modal, fmt, fmt1, dtk } from './ui.jsx'
import { refImageFor } from './sim.js'
import { JOBS, MODELS, SW_COLS, ORG, TODAY, CAT_NAME, aiCats, elementsOf, jobById } from './data.js'
import { analyze } from './ai.js'
import { useVideoUrl, uid } from './store.js'
import { FotoModal } from './PosisiKamera.jsx'

const ANNOTATOR = 'Kristanto (GL)'
const CATS = SW_COLS.map((c) => c.key) // uk, fs, kp
const TOOLS = [
  { k: 'tangan kiri', label: 'Tangan kiri', cls: 't0' },
  { k: 'tangan kanan', label: 'Tangan kanan', cls: 't1' },
  { k: 'part', label: 'Part', cls: 't2' },
  { k: 'titik tekan', label: 'Titik tekan', cls: 't3', point: true },
]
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
function Landing({ annotations, aiModels, positions, go, setPositions, notify }) {
  const [adding, setAdding] = useState(false)
  return (
    <main className="page">
      <PageBar crumbs={['SW Schedule', 'Training AI', 'Anotasi Video']} title="Anotasi Video" chip={`Annotator: ${ANNOTATOR}`}
        right={<button className="btn primary big" onClick={() => setAdding(true)}><Icon name="plus" size={16} /> Tambah Anotasi</button>} />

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
                  <td><b>{j.name}</b><div className="muted xs">{j.pos} · {a.code}</div></td>
                  <td>{[...new Set(a.cycles.map((c) => c.model || a.model))].join(', ')}</td>
                  <td className="small">{cats.map((c) => CAT_NAME[c]).join(', ')}</td>
                  <td><span className="row gap-s"><span className="meter sm"><div className="ok" style={{ width: `${Math.min(100, (done / total) * 100)}%` }} /></span><span className="small">{done}/{total} poin</span></span></td>
                  <td><span className={`st-pill ${a.status === 'Draft' ? 'warn' : a.status === 'Final' ? 'ok' : 'blue'}`}>{a.status}</span></td>
                  <td><button className={`btn sm ${a.status === 'Draft' ? 'primary' : 'ghost'}`} onClick={() => go('anotasi', { annId: a.id })}>{a.status === 'Draft' ? 'Lanjutkan' : 'Lihat'}</button></td>
                </tr>
              )
            })}
            {!annotations.length && <tr><td colSpan={6} className="center muted">Belum ada anotasi. Klik <b>Tambah Anotasi</b> untuk mulai.</td></tr>}
          </tbody>
        </table>
      </section>

      <section className="card mt-s">
        <h2 className="sec-h">Status pembelajaran AI per job</h2>
        <p className="muted small">AI hanya bisa dipakai di Rekam Video AI untuk kategori yang sudah dipelajari dari anotasi yang divalidasi.</p>
        <div className="tbl-scroll"><table className="grid">
          <thead><tr><th>Job / Pos</th><th>Posisi kamera</th>{CATS.map((c) => <th key={c}>{CAT_NAME[c]}</th>)}</tr></thead>
          <tbody>
            {JOBS.map((j) => {
              const m = aiModels[j.id]
              const pos = positions.filter((x) => x.jobId === j.id && x.status === 'Active')
              return (
                <tr key={j.id}>
                  <td><b>{j.name}</b><div className="muted xs">{j.pos}</div></td>
                  <td>{pos.length ? <span className="st-pill ok">{pos.length} posisi aktif</span> : <span className="st-pill grey">Belum diatur</span>}</td>
                  {CATS.map((c) => (
                    <td key={c}>{aiCats(m).includes(c) ? <span className="st-pill ok">AI siap · {m.version}</span> : <span className="ai-none">Belum ada pembelajaran – AI belum bisa dipakai</span>}</td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table></div>
      </section>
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
  const [tool, setTool] = useState(null)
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
    setSegN(n, { labels: { ...cur.labels, [c]: cur.labels[c] === v ? undefined : v } })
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
          items.push({ id: uid(), annId: a.id, jobId: a.jobId, elNo: e.no, cycle: cy.c, col: c, label: s.labels[c], ai: sug ? (sug.ai === 'MANUAL' ? 'cek manual' : sug.ai) : 'belum belajar', aiConf: sug?.conf || 0, annotator: a.annotator.split(' ')[0], ts: s.start, te: s.end, note: s.labels[c] === 'NG' ? s.note : '', area: s.area, status: 'Menunggu', video: a.video, source: `Anotasi · ${cy.model || a.model}` })
        }
      }
    }
    setReview((r) => [...items, ...r])
    setA((x) => ({ ...x, status: 'Menunggu review', submittedAt: new Date().toISOString() }))
    notify(`${items.length} label dikirim ke Review & Validasi`)
  }

  // alat tandai di atas video
  const boxEvt = {
    onPointerDown: (e) => {
      if (!tool || ro) return
      const r = e.currentTarget.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
      if (TOOLS.find((z) => z.k === tool).point) return setSegN(elNo, { area: [...(seg.area || []), { x: x * 100, y: y * 100, w: 0, h: 0, tag: tool, point: true }] })
      setDrag({ r, x0: x, y0: y, x1: x, y1: y })
    },
    onPointerMove: (e) => drag && setDrag((d) => ({ ...d, x1: (e.clientX - d.r.left) / d.r.width, y1: (e.clientY - d.r.top) / d.r.height })),
    onPointerUp: () => {
      if (!drag) return
      const b = { x: Math.min(drag.x0, drag.x1) * 100, y: Math.min(drag.y0, drag.y1) * 100, w: Math.abs(drag.x1 - drag.x0) * 100, h: Math.abs(drag.y1 - drag.y0) * 100, tag: tool }
      setDrag(null)
      if (b.w > 2 && b.h > 2) setSegN(elNo, { area: [...(seg.area || []), b] })
    },
  }
  const playing = pRef.current?.playing?.()
  const togglePlay = () => { setRange(null); playing ? pRef.current.pause() : pRef.current.play(); setTimeout(() => force((v) => v + 1), 30) }
  const cs = cycleDef.start, ce = cycleDef.end
  const pct = (x) => `${Math.max(0, Math.min(100, ((x - cs) / (ce - cs || 1)) * 100))}%`
  const curEl = els.find((e) => e.no === elNo)
  const st = (s) => (isDone(s, cats) ? (cats.some((c) => s.labels[c] === 'NG') ? 'ng' : 'ok') : s?.end != null ? 'time' : '')

  return (
    <main className="page an3">
      <PageBar crumbs={['Training AI', 'Anotasi Video', job.name]} title={`Anotasi · ${job.name}`} chip={`${job.pos} · ${pos?.name || 'posisi kamera'} · ${a.code}`}
        right={<button className="btn ghost" onClick={onBack}><Icon name="back" size={14} /> Daftar anotasi</button>} />

      <div className="an3-top mt">
        <div className="card pad-s">
          <Player ref={pRef} url={url} sim={a.video.sim} rate={rate} onTime={onTime} className="an-player">
            <div className={`box-layer ${tool ? 'on' : ''}`} {...boxEvt}>
              {(seg.area || []).map((b, i) => b.point
                ? <span key={i} className="apoint" style={{ left: `${b.x}%`, top: `${b.y}%` }}><span>{b.tag}</span></span>
                : <div key={i} className={`abox ${TOOLS.find((z) => z.k === b.tag)?.cls || ''}`} style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}><span>{b.tag}</span></div>)}
              {drag && <div className="abox draw" style={{ left: `${Math.min(drag.x0, drag.x1) * 100}%`, top: `${Math.min(drag.y0, drag.y1) * 100}%`, width: `${Math.abs(drag.x1 - drag.x0) * 100}%`, height: `${Math.abs(drag.y1 - drag.y0) * 100}%` }} />}
            </div>
            {curEl && <div className="el-label">Poin {curEl.no} · {curEl.kata} {curEl.name}</div>}
            {!ro && (
              <div className="vtools" role="toolbar" aria-label="Alat tandai di video">
                <span className="vt-h">Tandai poin {elNo}:</span>
                {TOOLS.map((z) => (
                  <button key={z.k} className={`${z.cls} ${tool === z.k ? 'on' : ''}`} aria-pressed={tool === z.k} onClick={() => { setTool(tool === z.k ? null : z.k); pRef.current?.pause(); setTimeout(() => force((v) => v + 1), 30) }}>
                    <Icon name={z.point ? 'rec' : 'box'} size={13} /> {z.label}</button>
                ))}
                {seg.area?.length > 0 && <button className="del" onClick={() => setSegN(elNo, { area: [] })}><Icon name="trash" size={13} /> Hapus ({seg.area.length})</button>}
              </div>
            )}
            {tool && <div className="box-hint">{TOOLS.find((z) => z.k === tool).point ? 'Ketuk posisi titik tekan' : `Seret untuk menandai ${tool}`} · poin {elNo} · ketuk alat lagi untuk selesai</div>}
          </Player>
          <div className="ctl">
            <button className="icon-btn lg" aria-label="Mundur 1 frame" onClick={() => pRef.current.seek(pRef.current.time() - 1 / 30)}><Icon name="frameprev" size={18} /></button>
            <button className="play-btn" aria-label={playing ? 'Jeda' : 'Putar'} onClick={togglePlay}><Icon name={playing ? 'stop' : 'play'} size={20} /></button>
            <button className="icon-btn lg" aria-label="Maju 1 frame" onClick={() => pRef.current.seek(pRef.current.time() + 1 / 30)}><Icon name="framenext" size={18} /></button>
            <span className="seg sm">{[0.5, 1, 2].map((r) => <button key={r} className={rate === r ? 'on' : ''} onClick={() => setRate(r)}>{r}×</button>)}</span>
            {range && <span className="pill-ai">Memutar poin {elNo}: {fmt(range[0])}–{fmt(range[1])}</span>}
            <span className="grow" /><b className="tnum">{fmt1(t)} / {fmt(a.video.dur)}</b>
          </div>
          <div className="scrub" role="slider" aria-label="Posisi video siklus ini" aria-valuenow={Math.round(t)} tabIndex={0}
            onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); pRef.current.seek(cs + ((e.clientX - r.left) / r.width) * (ce - cs)) }}>
            {els.map((e) => { const s = segOf(e.no); const s0 = startOf(e.no); return s0 != null && s.end != null ? <span key={e.no} className={`sblk ${st(s)} ${e.no === elNo ? 'on' : ''}`} style={{ left: pct(s0), width: `calc(${pct(s.end)} - ${pct(s0)})` }}>{e.no}</span> : null })}
            {t >= cs && t <= ce && <span className="playhead" style={{ left: pct(t) }} />}
          </div>
        </div>

        <aside className="card side">
          <b>Kategori dianotasi</b>
          <div className="cat-status">
            {CATS.map((c) => (
              <div key={c} className={cats.includes(c) ? '' : 'off'}>
                <label className="row gap-s"><input type="checkbox" disabled={ro} checked={cats.includes(c)} onChange={(e) => setA((x) => ({ ...x, cats: e.target.checked ? [...cats, c] : cats.filter((y) => y !== c) }))} /><b>{CAT_NAME[c]}</b></label>
                {learned.includes(c) ? <small className="txt-ok">Saran AI aktif ({model.version})</small> : <small className="ai-none">AI belum bisa dipakai – belum ada pembelajaran</small>}
              </div>
            ))}
          </div>
          <div className="row between mt-s"><b>Progres</b><span className="muted small">{totalDone}/{a.cycles.length * els.length} poin</span></div>
          <div className="meter"><div className="ok" style={{ width: `${(totalDone / (a.cycles.length * els.length)) * 100}%` }} /></div>
          <ol className="howto small">
            <li>Tekan <b>Putar</b>. Saat satu poin selesai, tekan <b>Selesai di sini</b> di barisnya – poin berikutnya otomatis mulai dari situ.</li>
            <li>Nilai <b>OK / NG</b> per kategori langsung di baris. NG wajib catatan.</li>
            <li>Tandai posisi tangan / titik tekan dengan alat di atas video.</li>
          </ol>
          <span className="grow" />
          {ro ? <div className="banner ok"><Icon name="check" size={14} /> {a.status}</div> : (
            <>
              <button className="btn success big block" disabled={!fullCycles} onClick={submit}>Kirim untuk Review</button>
              {!fullCycles && <div className="muted xs">Bisa dikirim setelah semua poin urutan kerja di 1 siklus dinilai.</div>}
            </>
          )}
        </aside>
      </div>

      <section className="card mt-s">
        <div className="row between wrap gap">
          <div className="cyc-tabs2" role="tablist">
            {a.cycles.map((c) => (
              <button key={c.c} role="tab" aria-selected={c.c === cyc} className={c.c === cyc ? 'on' : ''} onClick={() => { setCyc(c.c); setElNo(1); pRef.current?.seek(c.start) }}>
                Siklus {c.c} · {c.model || a.model} <small>{doneCount(c.c)}/{els.length}</small>
              </button>
            ))}
            {!ro && (adding ? (
              <span className="add-inline"><select value={newModel} onChange={(e) => setNewModel(e.target.value)} aria-label="Model unit berikutnya">{MODELS.map((x) => <option key={x}>{x}</option>)}</select>
                <button className="btn primary sm" onClick={addCycle}>Tambah</button><button className="btn ghost sm" onClick={() => setAdding(false)}>Batal</button></span>
            ) : <button className="add-link" onClick={() => setAdding(true)}><Icon name="plus" size={14} /> Tambah siklus (model lain)</button>)}
            {a.cycles.length > 1 && !ro && cyc !== a.cycles[0].c && <button className="link small" onClick={() => removeCycle(cyc)}>Hapus siklus ini</button>}
          </div>
          {!ro && learned.length > 0 && <button className="btn ghost sm" onClick={autoTimes}><Icon name="sparkle" size={13} /> Isi waktu dari pola AI</button>}
        </div>

        <div className="tbl-scroll mt-s">
          <table className="grid seqtbl">
            <thead><tr>
              <th className="center">No</th><th>Urutan kerja {job.name}</th><th>Waktu di video</th>
              {cats.map((c) => <th key={c} className="center">{CAT_NAME[c]}</th>)}
              <th>Catatan NG</th><th className="center">Tanda</th>
            </tr></thead>
            <tbody>
              {els.map((e) => {
                const s = segOf(e.no)
                const s0 = startOf(e.no)
                const hasNg = cats.some((c) => s.labels[c] === 'NG')
                return (
                  <tr key={e.no} className={`${e.no === elNo ? 'sel' : ''} ${st(s)}`} onClick={() => select(e.no)}>
                    <td className="center"><span className={`seq-n ${st(s)}`}>{isDone(s, cats) ? <Icon name={st(s) === 'ng' ? 'x' : 'check'} size={12} stroke={3} /> : e.no}</span></td>
                    <td><b>{e.kata}</b> {e.name}<div className="muted xs">{e.eis} · Rank {e.rank} · {e.variant}</div></td>
                    <td className="timecell" onClick={(ev) => { ev.stopPropagation(); setElNo(e.no) }}>
                      <div className="tnum">{s0 != null ? fmt1(s0) : '--'} → {s.end != null ? fmt1(s.end) : '--'} {s0 != null && s.end != null && <span className="muted xs">({dtk(s.end - s0)})</span>}</div>
                      <div className="row gap-s mt-xs">
                        <button className="btn ghost xs" disabled={s0 == null} onClick={() => playEl(e.no)} aria-label={`Putar poin ${e.no}`}><Icon name="play" size={11} /> Putar</button>
                        {!ro && <button className="btn ghost xs" onClick={() => { setElNo(e.no); setStart(e.no) }}>Mulai di sini</button>}
                        {!ro && <button className={`btn xs ${e.no === elNo && s.end == null ? 'primary' : 'outline'}`} onClick={() => { setElNo(e.no); setEnd(e.no) }}>Selesai di sini</button>}
                      </div>
                    </td>
                    {cats.map((c) => {
                      const sug = ai.cells[`${e.no}|${c}`]
                      const v = s.labels[c]
                      return (
                        <td key={c} className="center" onClick={(ev) => { ev.stopPropagation(); setElNo(e.no) }}>
                          <span className="okng sm" role="radiogroup" aria-label={`${CAT_NAME[c]} poin ${e.no}`}>
                            {['OK', 'NG'].map((x) => <button key={x} role="radio" aria-checked={v === x} disabled={ro} className={v === x ? `on ${x.toLowerCase()}` : ''} onClick={() => label(e.no, c, x)}>{x}</button>)}
                          </span>
                          <div className="xs mt-xs">{sug ? <span className={`sug ${v && sug.ai !== 'MANUAL' && v !== sug.ai ? 'diff' : ''}`}>AI: {sug.ai === 'MANUAL' ? 'cek manual' : `${sug.ai} ${Math.round(sug.conf * 100)}%`}</span> : <span className="ai-none">AI belum belajar</span>}</div>
                        </td>
                      )
                    })}
                    <td onClick={(ev) => { ev.stopPropagation(); setElNo(e.no) }}>{hasNg ? <input className={`ng-note ${!s.note?.trim() ? 'need' : ''}`} disabled={ro} placeholder="Wajib: kenapa NG" value={s.note} onChange={(ev) => setSegN(e.no, { note: ev.target.value })} aria-label={`Catatan NG poin ${e.no}`} /> : <span className="muted">-</span>}</td>
                    <td className="center" onClick={(ev) => { ev.stopPropagation(); setElNo(e.no) }}>
                      <button className="btn ghost xs" onClick={() => { select(e.no); setTool(tool || TOOLS[0].k) }} title="Tandai posisi tangan di video"><Icon name="box" size={12} /> {s.area?.length || 0}</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}
