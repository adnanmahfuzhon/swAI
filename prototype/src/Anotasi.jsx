import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Player } from './cam.jsx'
import { Icon, PageBar, AiChip, fmt, fmt1 } from './ui.jsx'
import { JOBS, MODELS, SW_COLS, SHIFT, YEAR, elementsOf, jobById } from './data.js'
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

function Picker({ sources, annotations, open, upload, setSelId }) {
  const [jobId, setJobId] = useState('J09')
  const [model, setModel] = useState('Fortuner')
  const fRef = useRef(null)
  return (
    <main className="page">
      <PageBar crumbs={['SW Schedule', 'Training AI', 'Anotasi Video']} title="Anotasi Video" chip={`Annotator: ${ANNOTATOR}`} />
      <div className="banner ai mt-s"><Icon name="info" size={14} /> AI belajar dari anotasi: tandai potongan tiap elemen kerja per siklus, beri label OK/NG per item check, lalu kirim untuk review. Label yang divalidasi SH masuk dataset dan dipakai melatih ulang model job tersebut.</div>
      <div className="an-pick mt">
        <section className="card">
          <b>Pilih video untuk dianotasi</b>
          <table className="grid mt-s">
            <thead><tr><th>Video</th><th>Job</th><th>Model</th><th>Durasi</th><th>Sumber</th><th /></tr></thead>
            <tbody>
              {sources.map((s) => (
                <tr key={s.id}><td className="b">{s.code}</td><td>{jobById(s.jobId).name}</td><td>{s.model}</td><td>{fmt(s.dur)}</td><td className="small">{s.id.startsWith('S') ? 'Contoh (simulasi)' : s.id.startsWith('O') ? 'Observasi Video AI' : 'Upload'}</td>
                  <td><button className="btn primary sm" onClick={() => open(s)}>Anotasi</button></td></tr>
              ))}
            </tbody>
          </table>
          <div className="row gap wrap mt upl">
            <b className="small">Upload video lain:</b>
            <select value={jobId} onChange={(e) => setJobId(e.target.value)}>{JOBS.map((j) => <option key={j.id} value={j.id}>{j.name}</option>)}</select>
            <select value={model} onChange={(e) => setModel(e.target.value)}>{MODELS.map((m) => <option key={m}>{m}</option>)}</select>
            <button className="btn ghost sm" onClick={() => fRef.current.click()}><Icon name="upload" size={13} /> Pilih file video</button>
            <input ref={fRef} type="file" accept="video/*" hidden onChange={(e) => upload(e, jobId, model)} />
          </div>
        </section>
        <section className="card">
          <b>Riwayat anotasi</b>
          <table className="grid mt-s">
            <thead><tr><th>Video</th><th>Job</th><th>Label</th><th>Status</th></tr></thead>
            <tbody>
              {annotations.map((a) => (
                <tr key={a.id} className="click" onClick={() => setSelId(a.id)}>
                  <td className="small">{a.code}</td><td>{jobById(a.jobId).name}</td><td>{Object.values(a.segs).filter((s) => s.saved).length} segmen</td>
                  <td><span className={`st-pill ${a.status === 'Draft' ? 'warn' : a.status === 'Final' ? 'ok' : 'blue'}`}>{a.status}</span></td>
                </tr>
              ))}
              {!annotations.length && <tr><td colSpan={4} className="muted small">Belum ada anotasi.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  )
}

function Editor({ a, setA, onBack, aiModels, setReview, notify }) {
  const job = jobById(a.jobId)
  const els = elementsOf(a.jobId)
  const url = useVideoUrl(a.video.videoId)
  const pRef = useRef(null)
  const [t, setT] = useState(0)
  const [rate, setRate] = useState(1)
  const [cyc, setCyc] = useState(1)
  const [elNo, setElNo] = useState(1)
  const [boxMode, setBoxMode] = useState(false)
  const [drag, setDrag] = useState(null)
  const [areaTag, setAreaTag] = useState(AREA_TAGS[0])
  const [, force] = useState(0)
  const last = useRef(0)
  const ro = a.status !== 'Draft'
  const onTime = useCallback((x) => { const n = performance.now(); if (n - last.current > 120) { last.current = n; setT(x) } }, [])

  // usulan AI untuk dibandingkan dengan label annotator
  const ai = useMemo(() => {
    const cycles = a.cycles.length ? a.cycles.map((c) => ({ ...c, sec: c.end - c.start })) : [{ c: 1, start: 0, end: a.video.dur, sec: a.video.dur }]
    return analyze({ jobId: a.jobId, model: a.model, cycles, aiModel: aiModels[a.jobId], seed: a.srcId })
  }, [a.jobId, a.model, a.srcId, a.cycles, a.video.dur, aiModels])

  const k = `${cyc}|${elNo}`
  const seg = a.segs[k] || { start: null, end: null, labels: {}, note: '', area: [] }
  const setSeg = (patch) => setA((x) => ({ ...x, segs: { ...x.segs, [k]: { ...(x.segs[k] || { start: null, end: null, labels: {}, note: '', area: [] }), ...patch, saved: false } } }))
  const cycleDef = a.cycles.find((c) => c.c === cyc)
  const total = a.cycles.length * els.length
  const labeled = Object.values(a.segs).filter((s) => s.saved).length
  const labeledCyc = els.filter((e) => a.segs[`${cyc}|${e.no}`]?.saved).length
  const fullCycles = a.cycles.filter((c) => els.every((e) => a.segs[`${c.c}|${e.no}`]?.saved)).length

  function autoCut() {
    const dur = a.video.dur
    const cycles = a.cycles.length ? a.cycles : Array.from({ length: 5 }, (_, i) => ({ c: i + 1, start: Math.round((dur / 5) * i * 10) / 10, end: Math.round((dur / 5) * (i + 1) * 10) / 10 }))
    const r = analyze({ jobId: a.jobId, model: a.model, cycles: cycles.map((c) => ({ ...c, sec: c.end - c.start })), aiModel: aiModels[a.jobId], seed: a.srcId })
    setA((x) => {
      const segs = { ...x.segs }
      r.segments.forEach((cy, i) => cy.forEach((s) => { const kk = `${i + 1}|${s.elNo}`; if (!segs[kk]?.saved) segs[kk] = { ...(segs[kk] || { labels: {}, note: '', area: [] }), start: s.start, end: s.end, auto: true } }))
      return { ...x, cycles, segs }
    })
    notify('Potongan otomatis dipasang – periksa & rapikan batas tiap elemen')
  }

  function mark(which) {
    const now = Math.round((pRef.current?.time() || 0) * 10) / 10
    if (!a.cycles.length) return notify('Pasang siklus dulu (Pakai Potongan Otomatis) atau tandai di timeline siklus.', 'warn')
    if (which === 'start') setSeg({ start: now, end: seg.end != null && seg.end > now ? seg.end : null })
    else { if (seg.start == null || now <= seg.start) return notify('Selesai harus setelah Mulai', 'warn'); setSeg({ end: now }) }
  }

  function save(goNext) {
    if (seg.start == null || seg.end == null) return notify('Tandai Mulai dan Selesai segmen dulu', 'warn')
    const miss = SW_COLS.filter((c) => !seg.labels[c.key])
    if (miss.length) return notify(`Pilih OK/NG untuk ${miss.map((c) => c.short).join(', ')}`, 'warn')
    if (SW_COLS.some((c) => seg.labels[c.key] === 'NG') && !seg.note.trim()) return notify('Alasan NG wajib diisi', 'warn')
    setA((x) => ({ ...x, segs: { ...x.segs, [k]: { ...seg, saved: true } } }))
    if (goNext) next()
    else notify(`Label elemen ${elNo} · C${cyc} tersimpan`)
  }
  function next() {
    if (elNo < els.length) setElNo(elNo + 1)
    else if (cyc < a.cycles.length) { setCyc(cyc + 1); setElNo(1) }
    const nk = elNo < els.length ? `${cyc}|${elNo + 1}` : `${cyc + 1}|1`
    const ns = a.segs[nk]
    if (ns?.start != null) pRef.current?.seek(ns.start)
  }

  function submit() {
    if (!fullCycles) return notify('Lengkapi label minimal 1 siklus penuh sebelum kirim review', 'warn')
    const items = []
    for (const [kk, s] of Object.entries(a.segs)) {
      if (!s.saved) continue
      const [c, e] = kk.split('|').map(Number)
      for (const col of SW_COLS) {
        const sug = ai.cells[`${e}|${col.key}`]
        items.push({ id: uid(), annId: a.id, jobId: a.jobId, elNo: e, cycle: c, col: col.key, label: s.labels[col.key], ai: sug.ai === 'MANUAL' ? 'cek manual' : sug.ai, aiConf: sug.conf, annotator: a.annotator.split(' ')[0], ts: s.start, te: s.end, note: s.labels[col.key] === 'NG' ? s.note : '', status: 'Menunggu', video: a.video, source: 'Anotasi' })
      }
    }
    setReview((r) => [...items, ...r])
    setA((x) => ({ ...x, status: 'Menunggu review', submittedAt: new Date().toISOString() }))
    notify(`${items.length} label dikirim ke Review & Validasi`)
  }

  // gambar kotak area di atas player
  const boxEvt = {
    onPointerDown: (e) => { if (!boxMode || ro) return; const r = e.currentTarget.getBoundingClientRect(); setDrag({ r, x0: (e.clientX - r.left) / r.width, y0: (e.clientY - r.top) / r.height, x1: (e.clientX - r.left) / r.width, y1: (e.clientY - r.top) / r.height }) },
    onPointerMove: (e) => { if (!drag) return; setDrag((d) => ({ ...d, x1: (e.clientX - d.r.left) / d.r.width, y1: (e.clientY - d.r.top) / d.r.height })) },
    onPointerUp: () => {
      if (!drag) return
      const b = { x: Math.min(drag.x0, drag.x1) * 100, y: Math.min(drag.y0, drag.y1) * 100, w: Math.abs(drag.x1 - drag.x0) * 100, h: Math.abs(drag.y1 - drag.y0) * 100, tag: areaTag }
      setDrag(null)
      if (b.w > 2 && b.h > 2) setSeg({ area: [...(seg.area || []), b] })
    },
  }
  const curEl = els.find((e) => e.no === elNo)
  const playing = pRef.current?.playing?.()
  const diff = SW_COLS.filter((c) => seg.labels[c.key] && ai.cells[`${elNo}|${c.key}`]?.ai !== 'MANUAL' && seg.labels[c.key] !== ai.cells[`${elNo}|${c.key}`]?.ai).length
  const same = SW_COLS.filter((c) => seg.labels[c.key] && seg.labels[c.key] === ai.cells[`${elNo}|${c.key}`]?.ai).length

  return (
    <main className="page">
      <PageBar crumbs={['SW Schedule', 'Training AI', 'Anotasi Video']} title="Anotasi Video" chip={`Annotator: ${a.annotator}`}
        right={<button className="btn ghost" onClick={onBack}><Icon name="back" size={14} /> Daftar video</button>} />
      <div className="an-grid mt">
        <div className="col">
          <div className="card info-row">
            {[['Video', a.code], ['Job', job.name], ['Model', a.model], ['Operator', a.operator], ['Direkam', `${a.day} Des ${YEAR} · Shift ${SHIFT}`]].map(([l, v]) => <div key={l}><span>{l}</span><b>{v}</b></div>)}
            <span className={`st-pill ${a.status === 'Draft' ? 'warn' : a.status === 'Final' ? 'ok' : 'blue'}`}>Status: {a.status}</span>
          </div>
          <div className="card mt-s">
            <Player ref={pRef} url={url} sim={a.video.sim} rate={rate} onTime={onTime} className="an-player">
              <div className={`box-layer ${boxMode ? 'on' : ''}`} {...boxEvt}>
                {(seg.area || []).map((b, i) => <div key={i} className={`abox t${AREA_TAGS.indexOf(b.tag)}`} style={{ left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%`, height: `${b.h}%` }}><span>{b.tag}</span></div>)}
                {drag && <div className="abox draw" style={{ left: `${Math.min(drag.x0, drag.x1) * 100}%`, top: `${Math.min(drag.y0, drag.y1) * 100}%`, width: `${Math.abs(drag.x1 - drag.x0) * 100}%`, height: `${Math.abs(drag.y1 - drag.y0) * 100}%` }} />}
              </div>
              {curEl && <div className="el-label">Elemen {curEl.no} · {curEl.el}</div>}
            </Player>
            <div className="row gap-s wrap mt-s">
              <button className="btn ghost sm" onClick={() => pRef.current.seek(pRef.current.time() - 1 / 30)}><Icon name="frameprev" size={13} /> -1 frame</button>
              <button className="btn ghost sm" onClick={() => { playing ? pRef.current.pause() : pRef.current.play(); setTimeout(() => force((x) => x + 1), 30) }}><Icon name={playing ? 'stop' : 'play'} size={13} /> {playing ? 'Pause' : 'Play'}</button>
              <button className="btn ghost sm" onClick={() => pRef.current.seek(pRef.current.time() + 1 / 30)}>+1 frame <Icon name="framenext" size={13} /></button>
              <button className="btn ghost sm" onClick={() => setRate(rate === 1 ? 0.5 : rate === 0.5 ? 2 : 1)}>{rate}x</button>
              <span className="grow" /><b className="small">{fmt1(t)} / {fmt(a.video.dur)}</b>
            </div>
            {!ro && (
              <div className="row gap-s wrap mt-s tools">
                <span className="small">Alat:</span>
                <button className="btn outline sm" onClick={() => mark('start')}><Icon name="bracketL" size={13} /> Tandai Awal</button>
                <button className="btn outline sm" onClick={() => mark('end')}><Icon name="bracketR" size={13} /> Tandai Akhir</button>
                <button className={`btn sm ${boxMode ? 'primary' : 'outline'}`} onClick={() => setBoxMode(!boxMode)}><Icon name="box" size={13} /> Kotak Area</button>
                {boxMode && <select className="sm" value={areaTag} onChange={(e) => setAreaTag(e.target.value)}>{AREA_TAGS.map((x) => <option key={x}>{x}</option>)}</select>}
                {boxMode && seg.area?.length > 0 && <button className="link small" onClick={() => setSeg({ area: [] })}>hapus kotak</button>}
                <button className="btn ghost sm" onClick={autoCut}>Pakai Potongan Otomatis</button>
              </div>
            )}
            {boxMode && <div className="muted xs mt-s">Seret di atas video untuk menggambar kotak area ({areaTag}).</div>}
          </div>

          <div className="card mt-s">
            <b>Timeline anotasi</b>
            <div className="tl-row"><span>Siklus</span>
              <div className="tl-cells">
                {a.cycles.length ? a.cycles.map((c) => <button key={c.c} className={`cyc ${c.c === cyc ? 'on' : ''}`} onClick={() => { setCyc(c.c); pRef.current.seek(c.start) }}>C{c.c}<small>{fmt(c.start)}–{fmt(c.end)}</small></button>)
                  : <span className="muted small">Belum ada siklus – klik "Pakai Potongan Otomatis".</span>}
              </div></div>
            <div className="tl-row"><span>Elemen (C{cyc})</span>
              <div className="tl-cells">
                {els.map((e) => {
                  const s = a.segs[`${cyc}|${e.no}`]
                  const ng = s?.saved && Object.values(s.labels).includes('NG')
                  const cls = s?.saved ? (ng ? 'ng' : 'ok') : s?.start != null ? 'pend' : ''
                  return <button key={e.no} className={`elc ${cls} ${e.no === elNo ? 'on' : ''}`} title={e.el} onClick={() => { setElNo(e.no); if (s?.start != null) pRef.current.seek(s.start) }}>
                    {s?.saved ? (ng ? '✗ ' : '✓ ') : s?.start != null ? '⚠ ' : ''}{e.no}</button>
                })}
              </div></div>
            <div className="tl-row"><span>Area</span>
              <div className="tl-cells">{els.map((e) => { const s = a.segs[`${cyc}|${e.no}`]; return <span key={e.no} className={`arc ${s?.area?.length ? 'has' : ''}`}>{s?.area?.length ? [...new Set(s.area.map((b) => b.tag.split(' ')[0]))].join(' + ') : '–'}</span> })}</div></div>
            <div className="row gap-s mt-s small"><span className="lg ok">Label OK</span><span className="lg ng">Label NG</span><span className="lg">Belum dilabel</span><span className="muted">⚠ = segmen dipotong, label belum disimpan</span></div>
          </div>
        </div>

        <div className="col">
          <div className="card">
            <div className="row between"><b>Progres anotasi</b><span className="muted small">{labeledCyc} / {els.length} elemen · C{cyc}</span></div>
            <div className="meter mt-s"><div className="blue" style={{ width: `${total ? (labeled / total) * 100 : 0}%` }} /></div>
            <div className="muted xs">Total {labeled}/{total || els.length * 5} segmen · {fullCycles} siklus lengkap</div>
          </div>
          <div className="card mt-s">
            <b>Label segmen terpilih</b>
            <label className="fld mt-s">Elemen kerja (dari TSKK)
              <select value={elNo} onChange={(e) => setElNo(Number(e.target.value))}>{els.map((e) => <option key={e.no} value={e.no}>{e.no} · {e.el}</option>)}</select></label>
            <div className="three mt-s">
              <label className="fld">Mulai<input readOnly value={seg.start != null ? fmt1(seg.start) : '--'} /></label>
              <label className="fld">Selesai<input readOnly value={seg.end != null ? fmt1(seg.end) : '--'} /></label>
              <label className="fld">Durasi<input readOnly value={seg.start != null && seg.end != null ? `${String(Math.round((seg.end - seg.start) * 10) / 10).replace('.', ',')} dtk` : '--'} /></label>
            </div>
            {cycleDef && seg.start == null && <div className="muted xs">Putar ke awal elemen lalu klik Tandai Awal / Tandai Akhir.</div>}
            <b className="small mt db">Hasil per item check</b>
            {SW_COLS.map((c) => (
              <div key={c.key} className="lab-row">
                <div><div className="small">{c.short}</div><AiChip cell={ai.cells[`${elNo}|${c.key}`]} /></div>
                <span className="confirm lg">
                  {['OK', 'NG'].map((v) => <button key={v} disabled={ro} className={seg.labels[c.key] === v ? `on ${v.toLowerCase()}` : ''} onClick={() => setSeg({ labels: { ...seg.labels, [c.key]: v } })}>{v}</button>)}
                </span>
              </div>
            ))}
            {(same + diff) > 0 && <div className={`cmp ${diff ? 'diff' : ''}`}>Label Anda sama dengan AI pada {same} item, berbeda pada {diff} item.{diff ? ' Label yang berbeda diprioritaskan di review.' : ''}</div>}
            <label className="fld mt-s">Alasan NG (wajib bila NG)
              <textarea rows={2} disabled={ro} value={seg.note} onChange={(e) => setSeg({ note: e.target.value })} placeholder="mis. Ambil pillar sebelum fitting anchor cover" /></label>
            {!ro && <div className="row gap-s mt-s">
              <button className="btn primary grow" onClick={() => save(false)}>Simpan Label</button>
              <button className="btn outline grow" onClick={() => save(true)}>Segmen Berikutnya <Icon name="next" size={13} /></button>
            </div>}
            {seg.saved && <div className="txt-ok xs mt-s">✓ Label tersimpan</div>}
          </div>
          {!ro ? <button className="btn success big block mt-s" onClick={submit}>Kirim untuk Review ({labeled}/{total || '-'} segmen)</button>
            : <div className="banner ok mt-s">Terkirim untuk review – menunggu validasi SH.</div>}
        </div>
      </div>
    </main>
  )
}
