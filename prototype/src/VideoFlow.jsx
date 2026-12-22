import React, { useEffect, useMemo, useRef, useState } from 'react'
import { CamView, useRecorder, Player } from './cam.jsx'
import { Icon, PageBar, Stepper, fmt, dtk } from './ui.jsx'
import { SHIFT, TAKT, jobById, elementsOf } from './data.js'
import { refImageFor, signature, matchScore, loadImage } from './sim.js'
import { cyclesFromMarkers, analyze, cycleStats } from './ai.js'
import { obsKey, emptyObs } from './obs.js'
import { videoDb, useVideoUrl, uid } from './store.js'

const NEED = 5 // siklus minimal (usulan, mengikuti Stopwatch 5X)

/** Alur Rekam Video AI: A1–A2 Cek Posisi → A3 Rekam → A4 Ringkasan → A5 Upload & Proses / A6 Gagal → check sheet */
export default function VideoFlow({ route, go, notify, obs, updObs, positions, setPositions, aiModels, queue, setQueue, setAnnotations }) {
  const forAnn = route.purpose === 'anotasi'
  const { jobId, day } = route
  const key = obsKey(jobId, day)
  const job = jobById(jobId)
  const o = obs[key] || emptyObs(jobId, day)
  const resumeItem = route.resume ? queue.find((q) => q.id === route.resume) : null
  const posList = positions.filter((p) => p.jobId === jobId && p.status === 'Active')
  const [posId, setPosId] = useState(resumeItem?.posId || posList[0]?.id)
  const pos = positions.find((p) => p.id === posId) || posList[0]
  const [step, setStep] = useState(resumeItem ? 'upload' : 'cek')
  const [rec, setRec] = useState(resumeItem || null) // hasil rekam {video, cycles, quality}
  const chip = `${job.pos} · ${job.name} · ${(forAnn ? route.model : o.model) || '-'} · Shift ${SHIFT}`
  const stepNo = { cek: 1, rekam: 2, ringkasan: 3, upload: 3, gagal: 3 }[step]
  const title = { cek: 'Cek Posisi Kamera', rekam: 'Rekam Observasi', ringkasan: 'Ringkasan Rekaman', upload: 'Upload & Proses', gagal: 'Upload Gagal' }[step]
  const back = () => (forAnn ? go('anotasi') : go('checksheet', { jobId, day, key, part: 'sw' }))

  if (!pos && !resumeItem) {
    return <main className="page"><div className="card">Job ini belum punya posisi kamera Active. <button className="link" onClick={back}>Kembali</button></div></main>
  }

  return (
    <main className="page vf">
      <PageBar crumbs={forAnn ? ['Training AI', 'Anotasi Video', 'Rekam untuk anotasi'] : ['SW Schedule', 'Observasi Video AI', title]} title={title} chip={chip} right={<Stepper step={stepNo} />} />
      {(step === 'cek' || step === 'rekam') && (
        <Capture step={step} setStep={setStep} pos={pos} posList={posList} setPosId={setPosId} job={job} setPositions={setPositions}
          onCancel={back} notify={notify} forAnn={forAnn}
          onDone={(r) => { setRec({ ...r, posId: pos.id }); setStep('ringkasan') }} />
      )}
      {step === 'ringkasan' && rec && (
        <Ringkasan rec={rec} job={job} forAnn={forAnn} onRedo={() => { setRec(null); setStep('cek') }} onUpload={() => {
          if (!forAnn) return setStep('upload')
          const id = uid()
          const cycles = rec.cycles.map((c) => ({ c: c.c, start: c.start, end: c.end, model: route.model }))
          setAnnotations((x) => [{ id, jobId, model: route.model, posId: rec.posId, cats: route.cats, video: rec.video, cycles: cycles.length ? cycles : [{ c: 1, start: 0, end: rec.video.dur, model: route.model }], segs: {}, status: 'Draft', annotator: 'Kristanto (GL)', day: 19, code: `ANT-${jobId}-${id.slice(0, 4).toUpperCase()}`, createdAt: new Date().toISOString() }, ...x])
          setPositions((ps) => ps.map((p) => (p.id === rec.posId ? { ...p, used: (p.used || 0) + 1 } : p)))
          notify('Video tersimpan · lanjut anotasi urutan kerja')
          go('anotasi', { annId: id })
        }} />
      )}
      {(step === 'upload' || step === 'gagal') && rec && (
        <Upload rec={rec} job={job} model={o.model} aiModel={aiModels[jobId]} failed={step === 'gagal'} setStep={setStep} go={go} onOpen={back}
          onLater={() => {
            const item = { ...rec, id: rec.id || uid(), key, jobId, day }
            setQueue((q) => [...q.filter((x) => x.id !== item.id), item])
            updObs(key, (x) => ({ ...(x || emptyObs(jobId, day)), video: rec.video, ai: null, cycles: rec.cycles.slice(0, 5).map((c) => c.sec), cycleVideo: rec.cycles.slice(0, 5).map(() => true) }))
            notify('Video disimpan di antrian tablet · upload saat koneksi kembali', 'warn')
            back()
          }}
          onDone={(ai) => {
            updObs(key, (x) => {
              const b = x || emptyObs(jobId, day)
              return { ...b, video: rec.video, ai, cycles: rec.cycles.slice(0, 5).map((c) => c.sec), cycleVideo: rec.cycles.slice(0, 5).map(() => true), sw: { ...b.sw, aiPrefilled: false, saved: false }, posId: rec.posId, quality: rec.quality }
            })
            setQueue((q) => q.filter((x) => x.id !== rec.id))
            setPositions((ps) => ps.map((p) => (p.id === rec.posId ? { ...p, used: (p.used || 0) + 1 } : p)))
          }} />
      )}
    </main>
  )
}

// ---------------- A1–A3: kamera + cek posisi + rekam ----------------
function Capture({ step, setStep, pos, posList, setPosId, job, setPositions, onCancel, onDone, notify, forAnn }) {
  const need = forAnn ? 1 : NEED
  const camRef = useRef(null)
  const [mode, setMode] = useState('init')
  const [off, setOff] = useState({ dx: 70, dy: 24, rot: 5 })
  const [scale, setScale] = useState(10)
  const [m, setM] = useState({ match: 0, light: 0 })
  const [tilt, setTilt] = useState(0)
  const [ghost, setGhost] = useState(true)
  const refSig = useRef(null)
  const recorder = useRecorder()
  const [t, setT] = useState(0)
  const t0 = useRef(0)
  const [marks, setMarks] = useState([]) // detik akhir tiap siklus
  const hist = useRef([])
  const sc = mode === 'sim' ? scale : 1
  const refImg = pos.ref?.img || refImageFor(pos.ref?.variant || 0)

  useEffect(() => { let live = true; refSig.current = null; loadImage(refImg).then((i) => { if (live) refSig.current = signature(i) }); return () => { live = false } }, [refImg])

  // kemiringan dari sensor tablet (bila ada)
  useEffect(() => {
    const h = (e) => { if (e.gamma != null) setTilt(Math.round(Math.abs(window.innerWidth > window.innerHeight ? e.beta : e.gamma) || 0)) }
    window.addEventListener('deviceorientation', h)
    return () => window.removeEventListener('deviceorientation', h)
  }, [])

  // ukur kecocokan & cahaya tiap 400 ms
  useEffect(() => {
    const id = setInterval(() => {
      const src = camRef.current?.source()
      if (!src || !refSig.current) return
      const s = signature(src)
      if (!s) return
      const light = s.reduce((a, b) => a + b, 0) / s.length
      const match = matchScore(s, refSig.current)
      setM({ match, light })
      if (step === 'rekam') hist.current.push({ match, light })
    }, 400)
    return () => clearInterval(id)
  }, [step, mode])

  useEffect(() => {
    if (step !== 'rekam') return
    const id = setInterval(() => setT(((performance.now() - t0.current) / 1000) * sc), 200)
    return () => clearInterval(id)
  }, [step, sc])

  const rot = mode === 'sim' ? Math.abs(off.rot) : tilt
  const checks = [
    { ok: m.match >= 55, label: `QR tiang pos terbaca (${pos.qr})` },
    { ok: m.match >= pos.minMatch, label: `Zona ${job.pos.toLowerCase()} penuh (awal – akhir pos)` },
    { ok: m.match >= 45, label: 'Body mobil & operator terlihat' },
    { ok: m.light > 60 && m.light < 235, label: 'Cahaya cukup' },
  ]
  const fails = checks.filter((c) => !c.ok).length
  const aligned = fails === 0

  function start() {
    const stream = mode === 'camera' ? camRef.current.stream() : null
    recorder.start(stream)
    hist.current = []
    t0.current = performance.now()
    setT(0); setMarks([])
    setStep('rekam')
  }
  function lap() {
    setMarks((mk) => [...mk, Math.round(t * 10) / 10])
  }
  async function stop() {
    const end = Math.round(t * 10) / 10
    const done = marks.length
    if (!forAnn && done < NEED && !window.confirm(`Baru ${done} siklus lengkap (minimal ${NEED}). Tetap hentikan? Stopwatch harus dilengkapi manual.`)) return
    const blob = await recorder.stop()
    let video
    if (mode === 'camera' && blob) {
      const id = uid()
      await videoDb.put(id, blob)
      video = { videoId: id, dur: end, source: 'Kamera tablet', sizeMb: Math.round((blob.size / 1e6) * 10) / 10 }
    } else video = { sim: { variant: pos.ref?.variant || 0, duration: end }, dur: end, source: 'Simulasi', sizeMb: Math.round(end * 0.35 * 10) / 10 }
    const starts = [0, ...marks].slice(0, Math.max(1, marks.length))
    let cycles = cyclesFromMarkers(starts, marks.length ? marks[marks.length - 1] : end).filter((c) => c.sec > 0)
    if (forAnn && !cycles.length) cycles = [{ c: 1, start: 0, end, sec: end }]
    const h = hist.current.length ? hist.current : [{ match: m.match, light: m.light }]
    const quality = {
      avgMatch: Math.round(h.reduce((a, b) => a + b.match, 0) / h.length),
      minMatch: Math.min(...h.map((x) => x.match)),
      lightOk: h.every((x) => x.light > 60 && x.light < 235),
      cyclesOk: cycles.length >= (forAnn ? 1 : NEED),
      minRequired: pos.minMatch,
    }
    onDone({ video, cycles, quality })
  }

  const curCycle = marks.length + 1
  const curStart = marks.length ? marks[marks.length - 1] : 0
  const curSec = t - curStart
  const moved = step === 'rekam' && m.match < pos.minMatch

  return (
    <div className="vf-grid">
      <div className="stage">
        <CamView ref={camRef} variant={pos.ref?.variant || 0} simOff={off} timeScale={sc} onMode={setMode} className="stage-cam">
          {ghost && step === 'cek' && <img className="refghost" src={refImg} alt="" />}
          <div className="zone" style={{ left: `${pos.box.x}%`, top: `${pos.box.y}%`, width: `${pos.box.w}%`, height: `${pos.box.h}%` }}>
            <span className={`zone-tag ${checks[1].ok ? 'ok' : 'bad'}`}>{checks[1].ok ? `Zona ${job.pos.toLowerCase()} terdeteksi` : 'Arahkan kamera ke zona pos'}</span>
            {step === 'cek' && <><span className="pos-tag l">Awal pos</span><span className="pos-tag r">Akhir pos</span></>}
          </div>
        </CamView>
        <div className="stage-top">
          {step === 'cek' ? <span className="pill-dark">Referensi: {pos.name}</span> : <span className="pill-rec"><span className="dot" /> REC {fmt(t)}</span>}
          <span className="grow" />
          {step === 'cek' ? <span className={`pill-st ${checks[1].ok ? 'ok' : 'bad'}`}>Kecocokan {m.match}%</span>
            : <><span className={`pill-st ${checks[3].ok ? 'ok' : 'bad'}`}><Icon name={checks[3].ok ? 'check' : 'warn'} size={13} /> Cahaya {checks[3].ok ? 'OK' : 'kurang'}</span>
              <span className={`pill-st ${moved ? 'bad' : 'ok'}`}><Icon name={moved ? 'warn' : 'check'} size={13} /> {moved ? 'Bergeser' : 'Stabil'}</span></>}
        </div>
        <div className="stage-mid">
          {step === 'cek' ? <span className={`pill-big ${aligned ? 'ok' : 'bad'}`}><Icon name={aligned ? 'check' : 'warn'} size={16} /> {aligned ? 'Posisi sesuai – siap rekam' : `Sesuaikan posisi kamera (${fails} syarat)`}</span>
            : <span className="pill-dark"><Icon name="info" size={13} /> Zona {job.pos.toLowerCase()} &amp; operator harus masuk bingkai</span>}
        </div>
        <div className="stage-bot">
          {step === 'cek' && (
            <>
              <span className="tilt info" title="Info saja – yang menentukan adalah kecocokan dengan foto referensi posisi kamera"><span className="tilt-line" style={{ transform: `rotate(${mode === 'sim' ? off.rot : 0}deg)` }} />Sudut {rot}°</span>
              {mode === 'sim' && (
                <span className="simpad" aria-label="Geser kamera simulasi">
                  <span className="xs">Geser kamera (simulasi):</span>
                  <button onClick={() => setOff((o) => ({ ...o, dx: o.dx - 15 }))} aria-label="Geser kiri">←</button>
                  <button onClick={() => setOff((o) => ({ ...o, dx: o.dx + 15 }))} aria-label="Geser kanan">→</button>
                  <button onClick={() => setOff((o) => ({ ...o, dy: o.dy - 12 }))} aria-label="Geser atas">↑</button>
                  <button onClick={() => setOff((o) => ({ ...o, dy: o.dy + 12 }))} aria-label="Geser bawah">↓</button>
                  <button onClick={() => setOff((o) => ({ ...o, rot: o.rot - 1 }))} aria-label="Putar kiri">↺</button>
                  <button onClick={() => setOff((o) => ({ ...o, rot: o.rot + 1 }))} aria-label="Putar kanan">↻</button>
                </span>
              )}
            </>
          )}
          {step === 'rekam' && moved && <span className="pill-warn big"><Icon name="warn" size={14} /> Operator hampir keluar bingkai – kembalikan posisi kamera</span>}
          {step === 'rekam' && mode === 'sim' && <span className="simpad"><button onClick={() => setOff((o) => ({ ...o, dx: o.dx + 40 }))}>Goyang kamera</button><button onClick={() => setOff({ dx: 0, dy: 0, rot: 0 })}>Luruskan</button></span>}
        </div>
      </div>

      <aside className="card side">
        {step === 'cek' ? (
          <>
            <b>Posisi kamera</b>
            <div className="pos-thumbs">
              {posList.map((p, i) => (
                <button key={p.id} className={p.id === pos.id ? 'on' : ''} onClick={() => setPosId(p.id)}>
                  <img src={p.ref?.img || refImageFor(p.ref?.variant || 0)} alt="" />
                  <b>{p.name}</b>{i === 0 && <span className="rek">Rekomendasi</span>}
                </button>
              ))}
            </div>
            <div className="row between mt"><span>Kecocokan dengan referensi</span><b className={checks[1].ok ? 'txt-ok' : 'txt-ng'}>{m.match}%</b></div>
            <div className="meter"><div style={{ width: `${m.match}%` }} className={checks[1].ok ? 'ok' : 'bad'} /><i style={{ left: `${pos.minMatch}%` }} /></div>
            <div className="muted small">Batas minimal {pos.minMatch}%</div>
            <ul className="checks">{checks.map((c) => <li key={c.label} className={c.ok ? 'ok' : 'bad'}><Icon name={c.ok ? 'check' : 'x'} size={13} stroke={3} /> {c.label}</li>)}</ul>
            <div className="muted xs mt-s">Kamera tidak harus tegak. Asal kecocokan dengan foto referensi master sudah memenuhi batas, rekaman boleh dimulai, walaupun posisi master disimpan miring.</div>
            <div className="tips">Tips: berdiri di stiker lantai "Posisi Observer – {pos.name}" di {job.pos}. Jangan masuk jalur conveyor.{mode === 'sim' && ' (Simulasi: pakai tombol panah di bawah video untuk meluruskan kamera.)'}</div>
            <label className="row gap-s small mt-s"><input type="checkbox" checked={ghost} onChange={(e) => setGhost(e.target.checked)} /> Tampilkan bayangan foto referensi</label>
            {mode === 'sim' && (
              <label className="row gap-s small">Kecepatan waktu demo
                <select value={scale} onChange={(e) => setScale(Number(e.target.value))}><option value={1}>1× (nyata)</option><option value={10}>10× (1 siklus ±6 dtk)</option></select></label>
            )}
            {mode === 'camera' && !pos.ref?.img && (
              <button className="link small" onClick={() => {
                const img = camRef.current.snapshot()
                setPositions((ps) => ps.map((p) => (p.id === pos.id ? { ...p, ref: { ...p.ref, img } } : p)))
                notify('Foto referensi posisi diganti dengan tampilan kamera sekarang (demo)')
              }}>Belum ada foto referensi asli – pakai tampilan sekarang sebagai referensi (demo)</button>
            )}
            <span className="grow" />
            <button className="btn ghost block" onClick={onCancel}>Batal</button>
            <button className="btn primary big block" disabled={!aligned || mode === 'init'} onClick={start}>
              {aligned ? <><span className="recdot" /> Mulai Rekam</> : <><Icon name="warn" size={15} /> Rekam terkunci ({fails} syarat)</>}
            </button>
          </>
        ) : (
          <>
            <div className="row between"><b className="h3">Siklus {Math.min(curCycle, need)} dari {need}</b>
              <span className="dots">{Array.from({ length: need }, (_, i) => <i key={i} className={i < marks.length ? 'done' : i === marks.length ? 'cur' : ''} />)}</span></div>
            {forAnn && <div className="muted small">Rekam 1 siklus (1 unit) dari elemen pertama sampai terakhir, lalu Stop. Siklus berikutnya boleh ditambah bila perlu.</div>}
            {marks.length < need ? (
              <div className="cur-cycle">
                <span className="lbl-caps blue">Siklus berjalan · C{curCycle}</span>
                <div className={`big-time ${curSec > TAKT ? 'txt-ng' : ''}`}>{fmt(curSec)}</div>
                <div className="small">Takt {TAKT} dtk · tap <b>Mulai Siklus Baru</b> saat operator mulai mobil berikutnya{mode === 'sim' && sc > 1 ? ` · waktu demo ${sc}×` : ''}</div>
              </div>
            ) : <div className="banner ok"><Icon name="check" size={14} /> {need} siklus lengkap – tekan Stop Rekam.</div>}
            <b className="small mt">Waktu siklus</b>
            <ol className="cyc-list">
              {Array.from({ length: need }, (_, i) => {
                const s = i < marks.length ? marks[i] - (i ? marks[i - 1] : 0) : null
                return (
                  <li key={i} className={i < marks.length ? 'done' : i === marks.length ? 'cur' : ''}>
                    <span className="n">{i + 1}</span>
                    {s != null ? <span className={s > TAKT ? 'txt-ng' : ''}>C{i + 1} · {dtk(s)}</span> : i === marks.length ? <b>C{i + 1} · berjalan {fmt(curSec)}</b> : <span className="muted">C{i + 1} · belum</span>}
                  </li>
                )
              })}
            </ol>
            <div className="muted small"><Icon name="info" size={13} /> Elemen dipotong otomatis setelah upload</div>
            <span className="grow" />
            <button className="btn primary big block" disabled={marks.length >= need} onClick={lap}>{forAnn ? 'Tandai Akhir Siklus' : 'Mulai Siklus Baru'}</button>
            <button className="btn danger big block" onClick={stop}><Icon name="stop" size={14} /> Stop Rekam</button>
          </>
        )}
      </aside>
    </div>
  )
}

// ---------------- A4: Ringkasan ----------------
function Ringkasan({ rec, job, onRedo, onUpload, forAnn }) {
  const url = useVideoUrl(rec.video.videoId)
  const pRef = useRef(null)
  const secs = rec.cycles.map((c) => c.sec)
  const st = cycleStats(secs.slice(0, 5))
  const q = rec.quality
  const total = rec.video.dur || 1
  const checks = [
    { ok: q.cyclesOk, label: `Durasi ${fmt(total)} · ${rec.cycles.length} siklus lengkap`, warn: `Hanya ${rec.cycles.length} siklus (minimal ${forAnn ? 1 : NEED})` },
    { ok: q.avgMatch >= q.minRequired, label: `Posisi kamera rata-rata cocok ${q.avgMatch}%`, warn: `Posisi rata-rata hanya ${q.avgMatch}% (min ${q.minRequired}%) – analisa AI kurang yakin` },
    { ok: q.minMatch >= q.minRequired - 15, label: 'Kamera stabil selama rekam', warn: `Kamera sempat bergeser (terendah ${q.minMatch}%)` },
    { ok: q.lightOk, label: 'Cahaya cukup', warn: 'Cahaya sempat kurang' },
  ]
  return (
    <div className="vf-grid">
      <div className="card">
        <Player ref={pRef} url={url} sim={rec.video.sim} controls={!rec.video.sim} className="rk-player" />
        {rec.video.sim && <div className="row gap-s mt-s"><button className="btn ghost sm" onClick={() => pRef.current.play()}><Icon name="play" size={13} /> Putar</button><button className="btn ghost sm" onClick={() => pRef.current.pause()}><Icon name="stop" size={13} /> Jeda</button><span className="muted xs">Video simulasi · {fmt(total)}</span></div>}
        <b className="small mt db">Penanda siklus</b>
        <div className="cyc-bar">
          {rec.cycles.map((c) => (
            <button key={c.c} className={c.sec > TAKT ? 'over' : ''} style={{ left: `${(c.start / total) * 100}%`, width: `${(c.sec / total) * 100}%` }} onClick={() => pRef.current.seek(c.start)} title={`C${c.c} · ${dtk(c.sec)}`}>C{c.c}</button>
          ))}
        </div>
        <div className="muted xs">Merah = siklus melebihi takt {TAKT} dtk · klik penanda untuk lompat</div>
      </div>
      <aside className="card side">
        <b>Cek kualitas video</b>
        <ul className="checks">{checks.map((c) => <li key={c.label} className={c.ok ? 'ok' : 'warn'}><Icon name={c.ok ? 'check' : 'warn'} size={13} stroke={2.6} /> {c.ok ? c.label : c.warn}</li>)}</ul>
        <b className="mt">Waktu siklus</b>
        <table className="grid mini">
          <tbody>
            {rec.cycles.map((c) => <tr key={c.c}><td>C{c.c}</td><td>{dtk(c.sec)}</td><td className={c.sec > TAKT ? 'txt-ng' : 'txt-ok'}>{c.sec > TAKT ? `+${Math.round(c.sec - TAKT)} dtk` : 'OK'}</td></tr>)}
            {!rec.cycles.length && <tr><td className="muted">Tidak ada siklus</td></tr>}
          </tbody>
        </table>
        {st && <div className="row between small"><span>Rata-rata <b>{dtk(st.avg)}</b></span><span>Efisiensi <b>{String(st.eff).replace('.', ',')}%</b></span><b className={st.over ? 'txt-ng' : 'txt-ok'}>{st.over ? 'OVER' : 'OK'}</b></div>}
        <div className="muted small">Ukuran ±{rec.video.sizeMb} MB · {rec.video.source}</div>
        <span className="grow" />
        <button className="btn ghost block" onClick={onRedo}><Icon name="refresh" size={14} /> Rekam Ulang</button>
        <button className="btn primary big block" disabled={!rec.cycles.length} onClick={onUpload}>{forAnn ? <><Icon name="next" size={15} /> Lanjut Anotasi</> : <><Icon name="upload" size={15} /> Upload &amp; Lanjut</>}</button>
      </aside>
    </div>
  )
}

// ---------------- A5–A6: Upload & proses ----------------
function Upload({ rec, job, model, aiModel, failed, setStep, go, onLater, onDone, onOpen }) {
  const [p, setP] = useState(0)
  const [offline, setOffline] = useState(false)
  const [done, setDone] = useState(false)
  const [res, setRes] = useState(null)
  const [run, setRun] = useState(0)
  const steps = useMemo(() => [
    [`Upload video (${rec.video.sizeMb} MB)`, 35],
    [`Potong per siklus (${rec.cycles.length} siklus)`, 50],
    [`Deteksi elemen kerja · model ${aiModel?.version || 'baseline'}`, 75],
    ['Bandingkan dengan standar TSKK / EIS', 92],
    ['Siapkan check sheet', 100],
  ], [rec, aiModel])

  useEffect(() => {
    if (failed) return
    let v = 0
    setP(0); setDone(false)
    const id = setInterval(() => {
      v += 2.5
      if (v >= 30 && (offline || !navigator.onLine)) { clearInterval(id); setP(30); setStep('gagal'); return }
      setP(Math.min(100, v))
      if (v >= 100) {
        clearInterval(id)
        const ai = analyze({ jobId: job.id, model, cycles: rec.cycles, aiModel, seed: rec.id || rec.video.dur })
        setRes(ai); onDone(ai); setDone(true)
      }
    }, 90)
    return () => clearInterval(id)
  }, [run, failed]) // eslint-disable-line

  const ng = res ? Object.values(res.cells).filter((c) => c.ai === 'NG').length : 0
  const man = res ? Object.values(res.cells).filter((c) => c.ai === 'MANUAL').length : 0

  if (failed) {
    return (
      <div className="card center-card">
        <div className="big-ic bad"><Icon name="wifioff" size={34} /></div>
        <h2>Upload gagal – tidak ada koneksi</h2>
        <p className="muted">Video ({rec.video.sizeMb} MB, {rec.cycles.length} siklus) aman tersimpan di tablet. Upload otomatis bisa dilanjutkan dari Jadwal atau check sheet saat koneksi kembali.</p>
        <div className="queue-box"><Icon name="video" size={16} /> Antrian upload: <b>{job.name}</b> · {fmt(rec.video.dur)} · {rec.video.source}</div>
        <label className="row gap-s small"><input type="checkbox" checked={offline} onChange={(e) => setOffline(e.target.checked)} /> Simulasikan tetap tanpa koneksi</label>
        <div className="row gap center-x mt">
          <button className="btn ghost" onClick={onLater}>Upload Nanti</button>
          <button className="btn primary" onClick={() => { setStep('upload'); setRun((x) => x + 1) }}><Icon name="refresh" size={14} /> Coba Lagi</button>
        </div>
      </div>
    )
  }

  return (
    <div className="card center-card">
      <div className={`big-ic ${done ? 'ok' : 'blue'}`}><Icon name={done ? 'check' : 'upload'} size={34} /></div>
      <h2>{done ? 'Checksheet siap' : 'Upload & proses video'}</h2>
      <div className="meter wide"><div className="ok" style={{ width: `${p}%` }} /></div>
      <div className="muted small">{Math.round(p)}% {done ? '' : '· perkiraan ±1 menit di server (dipercepat untuk prototipe)'}</div>
      <ul className="proc">
        {steps.map(([l, at], i) => {
          const prev = i ? steps[i - 1][1] : 0
          const s = p >= at ? 'done' : p > prev ? 'cur' : ''
          return <li key={l} className={s}><span className="n">{s === 'done' ? <Icon name="check" size={12} stroke={3} /> : i + 1}</span>{l}</li>
        })}
      </ul>
      {!done && <label className="row gap-s small"><input type="checkbox" checked={offline} onChange={(e) => setOffline(e.target.checked)} /> Simulasikan koneksi putus (uji layar A6)</label>}
      {done && res && (
        <div className="banner ai">
          <Icon name="sparkle" size={14} /> Hasil AI: {Object.keys(res.cells).length - ng - man} OK · <b className="txt-ng">{ng} NG</b> · {man} cek manual · waktu siklus terisi otomatis ke Stopwatch 5X.
        </div>
      )}
      <div className="row gap center-x mt">
        <button className="btn ghost" onClick={() => go('jadwal')}>Kembali ke Main Schedule</button>
        <button className="btn primary" disabled={!done} onClick={onOpen}>Buka Check Sheet</button>
      </div>
    </div>
  )
}
