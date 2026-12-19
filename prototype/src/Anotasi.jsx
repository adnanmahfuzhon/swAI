import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Player } from './cam.jsx'
import { Icon, PageBar, fmt, fmt1, dtk } from './ui.jsx'
import { refImageFor } from './sim.js'
import { JOBS, MODELS, SW_COLS, SHIFT, YEAR, TAKT, elementsOf, jobById } from './data.js'
import { analyze } from './ai.js'
import { videoDb, useVideoUrl, uid } from './store.js'

const ANNOTATOR = 'Kristanto (GL)'
const AREA_TAGS = ['tangan kiri', 'tangan kanan', 'part', 'tool']

// Video contoh (simulasi) supaya anotasi bisa dicoba tanpa rekam dulu
const SAMPLES = [
  { id: 'S1', code: 'SWO-2026-1218-014', jobId: 'J09', model: 'Fortuner', day: 18, sim: { variant: 0, duration: 312 }, dur: 312 },
  { id: 'S2', code: 'SWO-2026-1216-007', jobId: 'J07', model: 'Avanza', day: 16, sim: { variant: 3, duration: 296 }, dur: 296 },
]

/** B1 – Anotasi Video (annotator GL) */
export default function Anotasi(p) {
  const { annotations, setAnnotations, obs, notify } = p
  const [selId, setSelId] = useState(null)
  const sel = annotations.find((a) => a.id === selId)

  // daftar video yang bisa dianotasi: contoh + hasil observasi Video AI
  const fromObs = Object.values(obs).filter((o) => o.video).map((o) => ({ id: `O-${o.jobId}-${o.day}`, code: `SWO-${YEAR}-12${String(o.day).padStart(2, '0')}-${o.jobId}`, jobId: o.jobId, model: o.model, day: o.day, sim: o.video.sim, videoId: o.video.videoId, dur: o.video.dur, cycles: o.ai?.segments ? o.ai.segments.map((s, i) => ({ c: i + 1, start: s[0].start, end: s[s.length - 1].end })) : null }))
  const sources = [...fromObs, ...SAMPLES]

  function open(src) {
    const exist = annotations.find((a) => a.srcId === src.id && a.status === 'Draft')
    if (exist) return setSelId(exist.id)
    const a = {
      id: uid(), srcId: src.id, code: src.code, jobId: src.jobId, model: src.model || 'All Model', operator: jobById(src.jobId).observee, day: src.day,
      video: { sim: src.sim, videoId: src.videoId, dur: src.dur }, cycles: src.cycles || [], segs: {}, status: 'Draft', annotator: ANNOTATOR, createdAt: new Date().toISOString(),
    }
    setAnnotations((x) => [a, ...x])
    setSelId(a.id)
  }

  async function upload(e, jobId, model) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!/^video\//.test(f.type) && !/\.(mp4|mov|webm)$/i.test(f.name)) return notify('Format harus MP4 / MOV / WEBM', 'warn')
    if (f.size > 200e6) return notify('Maks 200 MB', 'warn')
    const id = uid()
    const url = await videoDb.put(id, f)
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.onloadedmetadata = () => open({ id: `U-${id}`, code: f.name, jobId, model, day: 19, videoId: id, dur: isFinite(v.duration) ? Math.round(v.duration * 10) / 10 : 60 })
    v.onerror = () => notify('Video tidak bisa dibaca browser ini', 'warn')
    v.src = url
  }

  if (sel) return <Editor a={sel} setA={(fn) => setAnnotations((x) => x.map((y) => (y.id === sel.id ? fn(y) : y)))} onBack={() => setSelId(null)} {...p} />
  return <Picker sources={sources} annotations={annotations} open={open} upload={upload} setSelId={setSelId} />
}

const STEPS = [
  ['Pilih video', 'Rekaman observasi atau upload'],
  ['Potong urutan kerja', 'Elemen kerja 1 siklus, rapikan bila perlu'],
  ['Beri label', 'OK / NG per item check'],
  ['Kirim review', 'Divalidasi SH, lalu melatih AI'],
]
const statusOf = (a, els) => {
  if (!a) return { label: 'Belum dianotasi', cls: 'grey', btn: 'Mulai Anotasi' }
  if (a.status !== 'Draft') return { label: a.status, cls: a.status === 'Final' ? 'ok' : 'blue', btn: 'Lihat' }
  const total = (a.cycles.length || 1) * els
  const done = Object.values(a.segs).filter((s) => s.saved).length
  return { label: `Draft · ${Math.round((done / total) * 100)}%`, cls: 'warn', btn: 'Lanjutkan' }
}

function Picker({ sources, annotations, open, upload, setSelId }) {
  const [jobId, setJobId] = useState('J09')
  const [model, setModel] = useState('Fortuner')
  const fRef = useRef(null)
  const latest = (srcId) => annotations.find((a) => a.srcId === srcId)
  return (
    <main className="page">
      <PageBar crumbs={['SW Schedule', 'Training AI', 'Anotasi Video']} title="Anotasi Video" chip={`Annotator: ${ANNOTATOR}`} />
      <ol className="how mt">
        {STEPS.map(([t, d], i) => <li key={t}><span className="how-n">{i + 1}</span><div><b>{t}</b><span>{d}</span></div></li>)}
      </ol>
      <div className="an-pick mt">
        <section className="card">
          <h2 className="sec-h">Video siap dianotasi</h2>
          <ul className="vid-list">
            {sources.map((s) => {
              const a = latest(s.id)
              const st = statusOf(a, elementsOf(s.jobId).length)
              const j = jobById(s.jobId)
              return (
                <li key={s.id}>
                  <img src={refImageFor(s.sim?.variant ?? 1)} alt="" className="vid-thumb" />
                  <div className="vid-info">
                    <b>{j.name} · {s.model}</b>
                    <span className="muted small">{s.code} · {fmt(s.dur)} · {s.id.startsWith('S') ? 'Contoh (simulasi)' : s.id.startsWith('O') ? 'Dari observasi Video AI' : 'Upload'}</span>
                  </div>
                  <span className={`st-pill ${st.cls}`}>{st.label}</span>
                  <button className={`btn ${st.btn === 'Lihat' ? 'ghost' : 'primary'}`} onClick={() => (a && a.status !== 'Draft' ? setSelId(a.id) : open(s))}>{st.btn}</button>
                </li>
              )
            })}
          </ul>
        </section>
        <section className="card">
          <h2 className="sec-h">Upload video lain</h2>
          <p className="muted small">Rekaman urutan kerja minimal 1 siklus dari posisi kamera yang terdaftar. MP4 / MOV, maks 200 MB.</p>
          <label className="fld">Job / Pos<select value={jobId} onChange={(e) => setJobId(e.target.value)}>{JOBS.map((j) => <option key={j.id} value={j.id}>{j.name} · {j.pos}</option>)}</select></label>
          <label className="fld mt-s">Model kendaraan<select value={model} onChange={(e) => setModel(e.target.value)}>{MODELS.map((m) => <option key={m}>{m}</option>)}</select></label>
          <button className="btn ghost block mt" onClick={() => fRef.current.click()}><Icon name="upload" size={15} /> Pilih file video</button>
          <input ref={fRef} type="file" accept="video/*" hidden onChange={(e) => upload(e, jobId, model)} />
        </section>
      </div>
    </main>
  )
}

const ITEM_HELP = { uk: 'Urutan sesuai TSKK?', fs: 'Gerakan sesuai standar FS?', kp: 'Key point EIS / SOP dipenuhi?' }

function Editor({ a, setA, onBack, aiModels, setReview, notify }) {
  const job = jobById(a.jobId)
  const els = elementsOf(a.jobId)
  const url = useVideoUrl(a.video.videoId)
  const pRef = useRef(null)
  const [t, setT] = useState(0)
  const [rate, setRate] = useState(1)
  const [cyc, setCyc] = useState(1)
  const [elNo, setElNo] = useState(1)
  const [loopSeg, setLoopSeg] = useState(false)
  const [boxMode, setBoxMode] = useState(false)
  const [drag, setDrag] = useState(null)
  const [areaTag, setAreaTag] = useState(AREA_TAGS[0])
  const [showArea, setShowArea] = useState(false)
  const [adding, setAdding] = useState(false)
  const [newModel, setNewModel] = useState(a.model)
  const [, force] = useState(0)
  const last = useRef(0)
  const ro = a.status !== 'Draft'
  const hasCycles = a.cycles.length > 0

  const ai = useMemo(() => {
    const cycles = hasCycles ? a.cycles.map((c) => ({ ...c, sec: c.end - c.start })) : [{ c: 1, start: 0, end: a.video.dur, sec: a.video.dur }]
    return analyze({ jobId: a.jobId, model: a.model, cycles, aiModel: aiModels[a.jobId], seed: a.srcId })
  }, [a.jobId, a.model, a.srcId, a.cycles, a.video.dur, aiModels, hasCycles])

  const k = `${cyc}|${elNo}`
  const EMPTY = { start: null, end: null, labels: {}, note: '', area: [] }
  const seg = a.segs[k] || EMPTY
  const complete = (s) => s && s.start != null && s.end != null && SW_COLS.every((c) => s.labels?.[c.key]) && (!SW_COLS.some((c) => s.labels[c.key] === 'NG') || !!s.note?.trim())
  // label tersimpan otomatis; segmen "selesai" bila semua item terisi (+ alasan bila NG)
  const setSeg = (patch) => setA((x) => {
    const cur = { ...(x.segs[k] || EMPTY), ...patch }
    cur.saved = complete(cur)
    return { ...x, segs: { ...x.segs, [k]: cur } }
  })
  const total = a.cycles.length * els.length
  const labeled = Object.values(a.segs).filter((s) => s.saved).length
  const cycDone = (c) => els.filter((e) => a.segs[`${c}|${e.no}`]?.saved).length
  const fullCycles = a.cycles.filter((c) => cycDone(c.c) === els.length).length
  const cycleDef = a.cycles.find((c) => c.c === cyc)
  const curEl = els.find((e) => e.no === elNo)

  // pemutar: loop segmen terpilih bila diminta
  const loop = useMemo(() => (loopSeg && seg.start != null && seg.end != null ? [seg.start, seg.end] : null), [loopSeg, seg.start, seg.end])
  const onTime = useCallback((x) => {
    const n = performance.now()
    if (loop && x >= loop[1]) pRef.current?.seek(loop[0])
    if (n - last.current > 120) { last.current = n; setT(x) }
  }, [loop])

  // panjang 1 siklus (1 unit mobil): contoh simulasi berisi 5 unit; video lain ±takt
  const firstLen = () => { const d = a.video.dur; return Math.round((a.video.sim ? d / 5 : d <= 90 ? d : TAKT) * 10) / 10 }
  function cutCycle(cy, segs) {
    const r = analyze({ jobId: a.jobId, model: cy.model, cycles: [{ ...cy, c: 1, sec: cy.end - cy.start }], aiModel: aiModels[a.jobId], seed: `${a.srcId}|${cy.c}` })
    const out = { ...segs }
    r.segments[0].forEach((s) => { const kk = `${cy.c}|${s.elNo}`; if (!out[kk]?.saved) out[kk] = { ...(out[kk] || EMPTY), start: s.start, end: s.end, auto: true } })
    return { out, first: r.segments[0][0]?.start ?? cy.start }
  }
  function autoCut() {
    const cy = { c: 1, start: 0, end: firstLen(), model: a.model }
    const { out, first } = cutCycle(cy, a.segs)
    setA((x) => ({ ...x, cycles: [cy], segs: out }))
    pick(1, 1, first)
    notify(`Urutan kerja dipotong jadi ${els.length} elemen untuk 1 siklus. Periksa tiap elemen lalu beri label.`)
  }
  function addCycle() {
    const lastC = a.cycles[a.cycles.length - 1]
    const len = lastC.end - lastC.start
    if (lastC.end >= a.video.dur - 1) return notify('Video sudah habis – tidak ada siklus berikutnya.', 'warn')
    const cy = { c: lastC.c + 1, start: lastC.end, end: Math.round(Math.min(a.video.dur, lastC.end + len) * 10) / 10, model: newModel }
    const { out, first } = cutCycle(cy, a.segs)
    setA((x) => ({ ...x, cycles: [...x.cycles, cy], segs: out }))
    setAdding(false)
    pick(cy.c, 1, first)
    notify(`Siklus ${cy.c} (${cy.model}) ditambahkan`)
  }
  function removeCycle(c) {
    if (!window.confirm(`Hapus siklus ${c} beserta labelnya?`)) return
    setA((x) => {
      const segs = Object.fromEntries(Object.entries(x.segs).filter(([k]) => !k.startsWith(`${c}|`)))
      return { ...x, cycles: x.cycles.filter((y) => y.c !== c), segs }
    })
    pick(1, 1)
  }

  function pick(c, e, seekTo) {
    setCyc(c); setElNo(e)
    const s = a.segs[`${c}|${e}`]
    const tt = seekTo ?? s?.start
    if (tt != null) pRef.current?.seek(tt)
  }

  function setBound(which) {
    const now = Math.round((pRef.current?.time() || 0) * 10) / 10
    if (which === 'start') {
      if (seg.end != null && now >= seg.end) return notify('Awal harus sebelum akhir elemen', 'warn')
      setSeg({ start: now })
    } else {
      if (seg.start != null && now <= seg.start) return notify('Akhir harus setelah awal elemen', 'warn')
      setSeg({ end: now })
    }
  }

  function next() {
    if (elNo < els.length) return pick(cyc, elNo + 1)
    if (cyc < a.cycles.length) return pick(cyc + 1, 1)
    notify('Ini elemen terakhir. Kirim untuk review bila sudah selesai.')
  }
  function prev() {
    if (elNo > 1) return pick(cyc, elNo - 1)
    if (cyc > 1) pick(cyc - 1, els.length)
  }

  function acceptAi() {
    const labels = {}
    for (const c of SW_COLS) { const s = ai.cells[`${elNo}|${c.key}`]; if (s.ai !== 'MANUAL') labels[c.key] = s.ai }
    setSeg({ labels: { ...seg.labels, ...labels }, note: seg.note || (Object.values(labels).includes('NG') ? ai.cells[`${elNo}|${SW_COLS.find((c) => labels[c.key] === 'NG').key}`].detail : '') })
  }

  function submit() {
    if (!fullCycles) return notify('Lengkapi label minimal 1 siklus penuh dulu', 'warn')
    const items = []
    for (const [kk, s] of Object.entries(a.segs)) {
      if (!s.saved) continue
      const [c, e] = kk.split('|').map(Number)
      for (const col of SW_COLS) {
        const sug = ai.cells[`${e}|${col.key}`]
        items.push({ id: uid(), annId: a.id, jobId: a.jobId, elNo: e, cycle: c, col: col.key, label: s.labels[col.key], ai: sug.ai === 'MANUAL' ? 'cek manual' : sug.ai, aiConf: sug.conf, annotator: a.annotator.split(' ')[0], ts: s.start, te: s.end, note: s.labels[col.key] === 'NG' ? s.note : '', status: 'Menunggu', video: a.video, source: `Anotasi · ${a.cycles.find((y) => y.c === c)?.model || a.model}` })
      }
    }
    setReview((r) => [...items, ...r])
    setA((x) => ({ ...x, status: 'Menunggu review', submittedAt: new Date().toISOString() }))
    notify(`${items.length} label dikirim ke Review & Validasi`)
  }

  const boxEvt = {
    onPointerDown: (e) => { if (!boxMode || ro) return; const r = e.currentTarget.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; setDrag({ r, x0: x, y0: y, x1: x, y1: y }) },
    onPointerMove: (e) => { if (!drag) return; setDrag((d) => ({ ...d, x1: (e.clientX - d.r.left) / d.r.width, y1: (e.clientY - d.r.top) / d.r.height })) },
    onPointerUp: () => {
      if (!drag) return
      const b = { x: Math.min(drag.x0, drag.x1) * 100, y: Math.min(drag.y0, drag.y1) * 100, w: Math.abs(drag.x1 - drag.x0) * 100, h: Math.abs(drag.y1 - drag.y0) * 100, tag: areaTag }
      setDrag(null)
      if (b.w > 2 && b.h > 2) setSeg({ area: [...(seg.area || []), b] })
    },
  }
  const playing = pRef.current?.playing?.()
  const togglePlay = () => { playing ? pRef.current.pause() : pRef.current.play(); setTimeout(() => force((x) => x + 1), 30) }
  const diff = SW_COLS.filter((c) => seg.labels[c.key] && ai.cells[`${elNo}|${c.key}`]?.ai !== 'MANUAL' && seg.labels[c.key] !== ai.cells[`${elNo}|${c.key}`]?.ai).length
  const hasNg = SW_COLS.some((c) => seg.labels[c.key] === 'NG')
  const step = !hasCycles ? 2 : ro ? 4 : 3
  const segStatus = (s) => (s?.saved ? (Object.values(s.labels).includes('NG') ? 'ng' : 'ok') : 'todo')

  // timeline siklus terpilih: blok elemen proporsional terhadap durasi
  const cs = cycleDef?.start ?? 0
  const ce = cycleDef?.end ?? a.video.dur
  const pct = (x) => `${Math.max(0, Math.min(100, ((x - cs) / (ce - cs || 1)) * 100))}%`

  return (
    <main className="page an">
      <PageBar crumbs={['SW Schedule', 'Training AI', 'Anotasi Video']} title="Anotasi Video" chip={`${job.name} · ${a.model} · ${a.code}`}
        right={<div className="row gap"><ol className="mini-steps">{STEPS.map(([s], i) => <li key={s} className={i + 1 < step ? 'done' : i + 1 === step ? 'cur' : ''}><span>{i + 1 < step ? <Icon name="check" size={12} stroke={3} /> : i + 1}</span>{s}</li>)}</ol>
          <button className="btn ghost" onClick={onBack}><Icon name="back" size={14} /> Daftar video</button></div>} />

      <div className="an-grid mt">
        <div className="col">
          <div className="card pad-s">
            <Player ref={pRef} url={url} sim={a.video.sim} rate={rate} onTime={onTime} className="an-player">
              <div className={`box-layer ${boxMode ? 'on' : ''}`} {...boxEvt}>
                {(seg.area || []).map((b, i) => <div key={i} className={`abox t${AREA_TAGS.indexOf(b.tag)}`} style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}><span>{b.tag}</span></div>)}
                {drag && <div className="abox draw" style={{ left: `${Math.min(drag.x0, drag.x1) * 100}%`, top: `${Math.min(drag.y0, drag.y1) * 100}%`, width: `${Math.abs(drag.x1 - drag.x0) * 100}%`, height: `${Math.abs(drag.y1 - drag.y0) * 100}%` }} />}
              </div>
              {hasCycles && curEl && <div className="el-label">Urutan {curEl.no} · {curEl.kata} {curEl.name}</div>}
              {boxMode && <div className="box-hint">Seret di video untuk menandai area: {areaTag}</div>}
            </Player>
            <div className="ctl">
              <button className="icon-btn lg" aria-label="Mundur 1 frame" title="Mundur 1 frame" onClick={() => pRef.current.seek(pRef.current.time() - 1 / 30)}><Icon name="frameprev" size={18} /></button>
              <button className="play-btn" aria-label={playing ? 'Jeda' : 'Putar'} onClick={togglePlay}><Icon name={playing ? 'stop' : 'play'} size={20} /></button>
              <button className="icon-btn lg" aria-label="Maju 1 frame" title="Maju 1 frame" onClick={() => pRef.current.seek(pRef.current.time() + 1 / 30)}><Icon name="framenext" size={18} /></button>
              <span className="seg sm">{[0.5, 1, 2].map((r) => <button key={r} className={rate === r ? 'on' : ''} onClick={() => setRate(r)}>{r}×</button>)}</span>
              {hasCycles && <label className="row gap-s small"><input type="checkbox" checked={loopSeg} onChange={(e) => { setLoopSeg(e.target.checked); if (e.target.checked && seg.start != null) { pRef.current.seek(seg.start); pRef.current.play(); setTimeout(() => force((x) => x + 1), 30) } }} /> Ulangi elemen ini</label>}
              <span className="grow" /><b className="tnum">{fmt1(t)} / {fmt(a.video.dur)}</b>
            </div>

            {hasCycles && (
              <div className="tl2">
                <div className="tl2-cyc" role="tablist" aria-label="Siklus">
                  {a.cycles.map((c) => {
                    const d = cycDone(c.c)
                    return (
                      <button key={c.c} role="tab" aria-selected={c.c === cyc} className={`${c.c === cyc ? 'on' : ''} ${d === els.length ? 'full' : ''}`} onClick={() => pick(c.c, 1)}>
                        <b>Siklus {c.c} · {c.model || a.model}</b><span>{d === els.length ? <><Icon name="check" size={11} stroke={3} /> lengkap</> : `${d}/${els.length} elemen`}</span>
                      </button>
                    )
                  })}
                  {!ro && (adding ? (
                    <div className="add-cyc">
                      <label className="small">Model unit berikutnya
                        <select value={newModel} onChange={(e) => setNewModel(e.target.value)}>{MODELS.map((m) => <option key={m}>{m}</option>)}</select></label>
                      <span className="row gap-s"><button className="btn primary sm" onClick={addCycle}>Tambah</button><button className="btn ghost sm" onClick={() => setAdding(false)}>Batal</button></span>
                    </div>
                  ) : <button className="add-btn" onClick={() => setAdding(true)}><Icon name="plus" size={15} /> Tambah siklus</button>)}
                </div>
                {a.cycles.length > 1 && !ro && cyc !== 1 && <button className="link small self-end" onClick={() => removeCycle(cyc)}>Hapus siklus {cyc}</button>}
                <div className="tl2-track" aria-label={`Elemen siklus ${cyc}`}>
                  {els.map((e) => {
                    const s = a.segs[`${cyc}|${e.no}`]
                    if (!s || s.start == null || s.end == null) return null
                    return (
                      <button key={e.no} className={`blk ${segStatus(s)} ${e.no === elNo ? 'on' : ''}`} style={{ left: pct(s.start), width: `calc(${pct(s.end)} - ${pct(s.start)})` }}
                        onClick={() => pick(cyc, e.no)} title={`${e.no}. ${e.kata} ${e.name}`} aria-label={`Elemen ${e.no} ${e.kata} ${e.name}`}>
                        {e.no}{s.saved && <Icon name={segStatus(s) === 'ng' ? 'x' : 'check'} size={11} stroke={3} />}
                      </button>
                    )
                  })}
                  {t >= cs && t <= ce && <span className="playhead" style={{ left: pct(t) }} />}
                </div>
                <div className="tl2-legend"><span className="lg ok">Label OK</span><span className="lg ng">Ada NG</span><span className="lg">Belum dilabel</span><span className="muted">Klik blok untuk memilih elemen</span></div>
                <div className="seq">
                  <b className="small">Urutan kerja {job.name} · Siklus {cyc} ({cycleDef?.model || a.model})</b>
                  <ol>
                    {els.map((e) => {
                      const s2 = a.segs[`${cyc}|${e.no}`]
                      const stt = segStatus(s2)
                      return (
                        <li key={e.no}>
                          <button className={`${e.no === elNo ? 'on' : ''} ${stt}`} onClick={() => pick(cyc, e.no)}>
                            <span className="seq-n">{s2?.saved ? <Icon name={stt === 'ng' ? 'x' : 'check'} size={12} stroke={3} /> : e.no}</span>
                            <span className="grow"><b>{e.kata}</b> {e.name}</span>
                            <span className="muted xs tnum">{s2?.start != null ? `${fmt(s2.start)}–${fmt(s2.end)}` : ''}</span>
                          </button>
                        </li>
                      )
                    })}
                  </ol>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="col">
          {!hasCycles ? (
            <div className="card start-card">
              <span className="big-ic blue"><Icon name="layers" size={30} /></span>
              <h2>Langkah 1 · Potong urutan kerja</h2>
              <p className="muted">Video dipotong mengikuti urutan kerja {job.name} untuk <b>1 siklus</b> (1 unit {a.model}), mulai dari {els[0].kata.toLowerCase()} {els[0].name} sampai elemen terakhir. Batas tiap elemen bisa dirapikan setelahnya.</p>
              <button className="btn primary big block" onClick={autoCut}><Icon name="sparkle" size={16} /> Potong Urutan Kerja</button>
              <p className="muted xs">Siklus berikutnya tidak wajib. Tambahkan hanya bila perlu, misalnya unit berikutnya model berbeda.</p>
              <ol className="small left muted">{els.map((e) => <li key={e.no}>{e.kata} {e.name}</li>)}</ol>
            </div>
          ) : (
            <div className="card lab-card">
              <div className="lab-head">
                <button className="icon-btn lg" aria-label="Elemen sebelumnya" onClick={prev} disabled={cyc === 1 && elNo === 1}><Icon name="back" size={18} /></button>
                <div className="grow">
                  <span className="muted small">Urutan ke-{elNo} dari {els.length} · Siklus {cyc} ({cycleDef?.model || a.model})</span>
                  <h2>{curEl.kata} <span>{curEl.name}</span></h2>
                </div>
                <button className="icon-btn lg" aria-label="Elemen berikutnya" onClick={next}><Icon name="next" size={18} /></button>
              </div>

              <div className="bounds">
                {[['start', 'Awal'], ['end', 'Akhir']].map(([w, l]) => (
                  <div key={w} className="bound">
                    <span className="small muted">{l} elemen</span>
                    <b className="tnum">{seg[w] != null ? fmt1(seg[w]) : '--'}</b>
                    {!ro && <button className="btn outline sm" onClick={() => setBound(w)}>Set ke {fmt1(t)}</button>}
                  </div>
                ))}
                <div className="bound"><span className="small muted">Durasi</span><b className="tnum">{seg.start != null && seg.end != null ? dtk(seg.end - seg.start) : '--'}</b></div>
              </div>

              <div className="row between mt">
                <b>Hasil per item check</b>
                {!ro && <button className="btn ghost sm" onClick={acceptAi}><Icon name="sparkle" size={13} /> Pakai saran AI</button>}
              </div>
              {SW_COLS.map((c) => {
                const sug = ai.cells[`${elNo}|${c.key}`]
                const v = seg.labels[c.key]
                return (
                  <div key={c.key} className="lab-row2">
                    <div className="grow">
                      <b>{c.short}</b>
                      <div className="muted xs">{ITEM_HELP[c.key]}</div>
                      <span className="sug">Saran AI: {sug.ai === 'MANUAL' ? 'cek manual' : `${sug.ai} ${Math.round(sug.conf * 100)}%`}{v && sug.ai !== 'MANUAL' && v !== sug.ai && <em> · beda dengan AI</em>}</span>
                    </div>
                    <span className="okng" role="radiogroup" aria-label={c.short}>
                      {['OK', 'NG'].map((x) => (
                        <button key={x} role="radio" aria-checked={v === x} disabled={ro} className={v === x ? `on ${x.toLowerCase()}` : ''} onClick={() => setSeg({ labels: { ...seg.labels, [c.key]: x } })}>
                          <Icon name={x === 'OK' ? 'check' : 'x'} size={15} stroke={3} /> {x}</button>
                      ))}
                    </span>
                  </div>
                )
              })}
              {hasNg && (
                <label className="fld mt-s"><span>Alasan NG <span className="req">· wajib</span></span>
                  <textarea rows={2} disabled={ro} className={!seg.note?.trim() ? 'need' : ''} value={seg.note} onChange={(e) => setSeg({ note: e.target.value })} placeholder="Contoh: ambil pillar sebelum fitting anchor cover" /></label>
              )}
              {diff > 0 && <div className="cmp diff">{diff} item berbeda dengan saran AI. Label ini akan diprioritaskan saat review.</div>}

              <details className="area-opt" open={showArea} onToggle={(e) => setShowArea(e.currentTarget.open)}>
                <summary>Tandai area di video <span className="muted">(opsional)</span></summary>
                <div className="row gap-s wrap mt-s">
                  <select className="sm" value={areaTag} onChange={(e) => setAreaTag(e.target.value)} aria-label="Jenis area">{AREA_TAGS.map((x) => <option key={x}>{x}</option>)}</select>
                  <button className={`btn sm ${boxMode ? 'primary' : 'outline'}`} disabled={ro} onClick={() => setBoxMode(!boxMode)}><Icon name="box" size={13} /> {boxMode ? 'Selesai menandai' : 'Gambar kotak'}</button>
                  {seg.area?.length > 0 && !ro && <button className="link small" onClick={() => setSeg({ area: [] })}>Hapus {seg.area.length} kotak</button>}
                </div>
              </details>

              <div className={`seg-state ${seg.saved ? 'ok' : ''}`}>
                {seg.saved ? <><Icon name="check" size={14} stroke={3} /> Elemen ini selesai – tersimpan otomatis</> : <>Pilih OK / NG untuk ketiga item{hasNg ? ' dan isi alasan NG' : ''}</>}
              </div>
              {!ro && <button className="btn primary big block mt-s" onClick={next}>Elemen Berikutnya <Icon name="next" size={16} /></button>}
            </div>
          )}

          <div className="card submit-card mt-s">
            <div className="row between"><b>Progres</b><span className="muted small">{labeled}/{total || els.length} elemen · {fullCycles} dari {a.cycles.length || 1} siklus lengkap</span></div>
            <div className="meter mt-s"><div className="ok" style={{ width: `${total ? (labeled / total) * 100 : 0}%` }} /></div>
            {ro ? <div className="banner ok mt-s"><Icon name="check" size={14} /> Terkirim · {a.status}</div> : (
              <>
                <button className="btn success big block mt-s" disabled={!fullCycles} onClick={submit}>Kirim untuk Review</button>
                <div className="muted xs mt-s">{fullCycles ? 'Elemen yang sudah berlabel ikut dikirim. Sisanya boleh dilanjutkan di anotasi berikutnya.' : 'Bisa dikirim setelah semua elemen urutan kerja di 1 siklus dilabel.'}</div>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
