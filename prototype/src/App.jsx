import React, { useCallback, useMemo, useRef, useState } from 'react'
import { OBSERVER, SCHEDULE, JOBS, ELEMENTS, ALL_COLS, TAKT_TIME, MODELS, mockAnalyze } from './data.js'
import { DEFAULT_THRESHOLD, colLabel, fmtTs } from './logic.js'
import { usePersisted, resetAll, videoDb, uid } from './store.js'
import CameraModal from './CameraModal.jsx'
import Analysis from './Analysis.jsx'
import AiResult, { SourceBadge } from './AiResult.jsx'
import Checksheet from './Checksheet.jsx'
import MasterArea from './MasterArea.jsx'
import MainSchedule from './MainSchedule.jsx'
import DetailSW from './DetailSW.jsx'
import Stopwatch, { evalCycles } from './Stopwatch.jsx'
import Summary from './Summary.jsx'
import Annotation from './Annotation.jsx'

const ITEM_OF_COL = { uk: 'Check urutan kerja', fs: 'Fundamental Skill', kpm: 'Key Point (mata)', kpt: 'Key Point (tangan)', kpk: 'Key Point (kaki)', muri: 'Muri', mura: 'Mura', muda: 'Muda' }
const MAX_MB = 100 // VA-04

export default function App() {
  const [jobs, setJobs] = usePersisted('jobs', JOBS)
  const [schedule, setSchedule] = usePersisted('schedule', {}) // jobId → { status, model }
  const [obsAll, setObsAll] = usePersisted('obs', {}) // `${job}|${model}` → { sheet, cycles, evidence, ai }
  const [findings, setFindings] = usePersisted('findings', [])
  const [threshold, setThreshold] = usePersisted('threshold', DEFAULT_THRESHOLD)
  const [runs, setRuns] = usePersisted('runs', 0)
  const [annotations, setAnnotations] = usePersisted('annotations', [])
  const [aiModels, setAiModels] = usePersisted('aiModels', {}) // jobId → model hasil latih anotasi
  const [nav, setNav] = useState({ screen: 'schedule' }) // schedule | detail | sw | 3m | ai | summary | master
  const [jobId, setJobId] = useState(null)
  const [model, setModel] = useState('Veloz')
  const [modal, setModal] = useState(null) // { type: camera|analysis|stopwatch|saved|reset, ... }
  const [toast, setToast] = useState('')
  const toastTimer = useRef(0)
  const evFileRef = useRef(null)

  const job = jobs.find((j) => j.id === jobId)
  const ctxKey = `${jobId}|${model}`
  const obs = obsAll[ctxKey] || {}
  const elements = useMemo(() => (jobId ? ELEMENTS[jobId].filter((e) => e.variant === 'All' || e.variant === model) : []), [jobId, model])
  const go = (screen) => { setNav({ screen }); window.scrollTo(0, 0) }

  const flash = (m) => {
    setToast(m)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 3200)
  }
  const updObs = (patch) => setObsAll((o) => ({ ...o, [ctxKey]: { ...(o[ctxKey] || {}), ...(typeof patch === 'function' ? patch(o[ctxKey] || {}) : patch) } }))
  const setCell = (key, val) => updObs((o) => ({ sheet: { ...(o.sheet || {}), [key]: val } }))

  function openJob(id) {
    setJobId(id)
    setModel(schedule[id]?.model || MODELS[0])
    go('detail')
  }

  // ---- Video AI ----
  function onRecorded(video) {
    if (modal.purpose === 'ai') setModal({ type: 'analysis', video })
    else { updObs({ evidence: video }); setModal(null); flash('Evidence video tersimpan.') }
  }
  const onAnalyzed = useCallback(() => {
    const video = modal.video
    const run = runs + 1
    setRuns(run)
    const result = mockAnalyze({ jobId, model, durationSec: video.durationSec, run, trained: aiModels[jobId] })
    updObs({ ai: { video, result, overrides: {}, applied: false, status: 'DONE', analyzedAt: new Date().toISOString() } })
    setModal(null)
    go('ai')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modal, runs, jobId, model, ctxKey, aiModels])

  const setOverrides = (fn) => updObs((o) => ({ ai: { ...o.ai, overrides: fn(o.ai.overrides) } }))

  function applyAi(finals) {
    updObs((o) => {
      const sheet = { ...(o.sheet || {}) }
      for (const [k, f] of Object.entries(finals)) {
        sheet[k] = { final: f.final, source: f.source, detail: f.detail, foto: f.foto, aiFinal: f.eff === 'UNKNOWN' ? null : f.eff, needsManual: f.eff === 'UNKNOWN', ts: o.ai.result.cells[k].ts, conf: o.ai.result.cells[k].conf }
      }
      return { sheet, ai: { ...o.ai, applied: true } }
    })
    // hasil yang dikonfirmasi observer jadi anotasi "Feedback observer" (data latih ulang)
    const r = obs.ai.result
    const fb = {
      id: `fb-${obs.ai.video.videoId || uid()}`, jobId, model, videoId: obs.ai.video.videoId, videoName: obs.ai.video.name,
      durationSec: r.durationSec, source: 'FEEDBACK', status: 'Final', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      segments: r.elements.map((e) => {
        const c0 = r.cells[`${e.no}|${ALL_COLS[0].key}`]
        return { elNo: e.no, start: c0.seg[0], end: c0.seg[1], labels: Object.fromEntries(ALL_COLS.map((c) => [c.key, finals[`${e.no}|${c.key}`].final || 'OK'])) }
      }),
    }
    if (obs.ai.video.videoId) setAnnotations((as) => [...as.filter((a) => a.id !== fb.id), fb])
    go('detail')
    flash('Hasil AI diterapkan ke checksheet sebagai saran. Periksa dulu sebelum Simpan & Rekam Actual.')
  }

  // ---- Evidence file (F-10 existing) ----
  async function pickEvidence(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!/^video\//.test(f.type) && !/\.(mp4|mov|webm)$/i.test(f.name)) return flash('Format harus MP4 / MOV.')
    if (f.size > MAX_MB * 1e6) return flash(`Ukuran video melebihi ${MAX_MB} MB.`)
    const id = uid()
    const url = await videoDb.put(id, f)
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.onloadedmetadata = () => { updObs({ evidence: { videoId: id, name: f.name, source: 'File', durationSec: isFinite(v.duration) ? v.duration : 0 } }); flash('Evidence video tersimpan.') }
    v.onerror = () => flash('Video tidak bisa dibaca browser ini.')
    v.src = url
  }

  // ---- Simpan & Rekam Actual ----
  function save() {
    const sheet = obs.sheet || {}
    const cells = elements.flatMap((e) => ALL_COLS.map((c) => ({ e, col: c.key, v: sheet[`${e.no}|${c.key}`] })))
    const pending = cells.filter((x) => x.v?.needsManual && !x.v.final).length
    const ng = cells.filter((x) => x.v?.final === 'NG')
    const noDetail = ng.filter((x) => !x.v.detail?.trim()).length
    const filled = cells.filter((x) => x.v?.final).length
    if (!filled && !obs.cycles) return flash('Belum ada hasil observasi. Isi checksheet atau pakai Rekam Video AI.')
    if (pending) return flash(`${pending} sel "Tidak Terdeteksi" wajib dinilai manual dulu (VA-02). Buka checksheet SW / 3M.`)
    if (noDetail) return flash(`${noDetail} temuan NG belum punya detail (BR-05).`)

    const ev = obs.cycles ? evalCycles(obs.cycles) : null
    const base = { jobId, jobName: job.name, model, tanggal: SCHEDULE.tanggal, shift: SCHEDULE.shift, observer: OBSERVER.name, status: 'Open', countermeasure: '', due: '', bukti: null, feedback: '' }
    const fresh = ng.map((x) => ({
      ...base, id: uid(), col: x.col, item: ITEM_OF_COL[x.col], elNo: x.e.no, elName: x.e.el, detail: x.v.detail, source: x.v.source,
      foto: x.v.foto || null, ts: x.v.ts, videoId: x.v.ts !== undefined ? obs.ai?.video?.videoId : obs.evidence?.videoId,
    }))
    if (ev?.over) fresh.push({ ...base, id: uid(), col: 'cycle', item: 'Ukur waktu kerja 1 Cycle : 5X', detail: `Over Cycle: rata-rata ${ev.avg}s > takt ${TAKT_TIME}s (C: ${obs.cycles.join(', ')})`, source: 'MANUAL' })
    // simpan ulang: temuan Open lama untuk job+tanggal ini diganti, yang sudah Close dipertahankan
    setFindings((fs) => [...fs.filter((f) => !(f.jobId === jobId && f.tanggal === SCHEDULE.tanggal && f.status === 'Open')), ...fresh])
    setSchedule((s) => ({ ...s, [jobId]: { status: 'Actual', model, at: new Date().toISOString() } }))
    setModal({ type: 'saved', fresh })
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand"><span className="logo">SWO</span> SW Observation</div>
        <nav>
          <button className={['schedule', 'detail', 'sw', '3m', 'ai'].includes(nav.screen) ? 'on' : ''} onClick={() => go('schedule')}>Main Schedule</button>
          <button className={nav.screen === 'summary' ? 'on' : ''} onClick={() => go('summary')}>
            Summary Temuan {findings.some((f) => f.status === 'Open') && <span className="count">{findings.filter((f) => f.status === 'Open').length}</span>}
          </button>
          <button className={nav.screen === 'annot' ? 'on' : ''} onClick={() => go('annot')}>Anotasi Video AI</button>
          <button className={nav.screen === 'master' ? 'on' : ''} onClick={() => go('master')}>Master Area Kerja Job</button>
        </nav>
        <div className="user">
          <span className="proto" title="Analisa AI masih data dummy">PROTOTIPE · AI dummy</span>
          {OBSERVER.name} <span className="muted">({OBSERVER.badge})</span>
          <button className="btn ghost sm" onClick={() => setModal({ type: 'reset' })}>Reset data</button>
        </div>
      </header>

      {nav.screen === 'schedule' && <MainSchedule jobs={jobs} schedule={schedule} findings={findings} onOpen={openJob} />}

      {nav.screen === 'detail' && job && (
        <DetailSW job={job} model={model} trained={aiModels[jobId]} onAnnot={() => go('annot')} setModel={setModel} elements={elements} obs={obs}
          isActual={schedule[jobId]?.status === 'Actual' && schedule[jobId]?.model === model}
          onOpenSheet={go}
          onStopwatch={() => setModal({ type: 'stopwatch' })}
          onCamera={(p) => (p === 'evidence-file' ? evFileRef.current.click() : setModal({ type: 'camera', purpose: p }))}
          onAiResult={() => go('ai')}
          onSave={save}
          onClose={() => { go('schedule'); if (obs.sheet || obs.cycles) flash('Isian tersimpan sebagai draft.') }}
          onDeleteEvidence={() => updObs({ evidence: null })} />
      )}

      {(nav.screen === 'sw' || nav.screen === '3m') && job && (
        <Checksheet kind={nav.screen} job={job} model={model} elements={elements} sheet={obs.sheet || {}} setCell={setCell} onBack={() => go('detail')} />
      )}

      {nav.screen === 'ai' && job && obs.ai && (
        <AiResult job={job} model={model} video={obs.ai.video} result={obs.ai.result} threshold={threshold} setThreshold={setThreshold}
          overrides={obs.ai.overrides} setOverrides={setOverrides} onApply={applyAi}
          onBack={() => go('detail')} onRerecord={() => { go('detail'); setModal({ type: 'camera', purpose: 'ai' }) }} />
      )}

      {nav.screen === 'summary' && <Summary findings={findings} setFindings={setFindings} />}
      {nav.screen === 'annot' && (
        <Annotation jobs={jobs} annotations={annotations} setAnnotations={setAnnotations} models={aiModels} setModels={setAiModels} flash={flash}
          recordings={Object.entries(obsAll).flatMap(([k, o]) => {
            const [jid, mdl] = k.split('|')
            return [o.ai?.video && { ...o.ai.video, jobId: jid, model: mdl, kind: 'Video AI' }, o.evidence && { ...o.evidence, jobId: jid, model: mdl, kind: 'Evidence' }].filter((x) => x?.videoId)
          })} />
      )}
      {nav.screen === 'master' && <MasterArea jobs={jobs} setJobs={setJobs} onBack={() => go('schedule')} />}

      <input ref={evFileRef} type="file" accept="video/mp4,video/quicktime,video/webm" hidden onChange={pickEvidence} />

      {modal?.type === 'camera' && <CameraModal job={job} purpose={modal.purpose} onCancel={() => setModal(null)} onDone={onRecorded} />}
      {modal?.type === 'analysis' && <Analysis video={modal.video} onDone={onAnalyzed} />}
      {modal?.type === 'stopwatch' && (
        <Stopwatch initial={obs.cycles} aiCycle={obs.ai?.result?.cycleSec}
          onClose={() => setModal(null)}
          onApply={(c) => { updObs({ cycles: c }); setModal(null); const ev = evalCycles(c); flash(ev.over ? `OVER: rata-rata ${ev.avg}s > takt ${TAKT_TIME}s → Temuan "Over Cycle".` : `Waktu siklus OK (rata-rata ${ev.avg}s).`) }} />
      )}

      {modal?.type === 'saved' && (
        <div className="modal-back">
          <div className="modal">
            <h3>✓ Tersimpan – status jadwal menjadi Actual</h3>
            <p className="muted">{modal.fresh.length} temuan masuk Summary Temuan SW dengan status Open (BR-07).</p>
            <table className="grid">
              <thead><tr><th>Item</th><th>Temuan</th><th>Sumber (VA-01)</th><th>Evidence</th></tr></thead>
              <tbody>
                {modal.fresh.map((f) => (
                  <tr key={f.id}><td>{f.item}{f.elNo ? ` – elemen ${f.elNo}` : ''}</td><td>{f.detail}</td><td><SourceBadge source={f.source} /></td><td>{f.foto ? 'foto' : ''}{f.foto && f.ts !== undefined ? ' + ' : ''}{f.ts !== undefined ? `video ${fmtTs(f.ts)}` : ''}{!f.foto && f.ts === undefined ? '-' : ''}</td></tr>
                ))}
                {!modal.fresh.length && <tr><td colSpan={4} className="muted">Tidak ada temuan. Semua item OK.</td></tr>}
              </tbody>
            </table>
            <div className="modal-actions spread">
              <button className="btn ghost" onClick={() => { setModal(null) }}>Tetap di Detail SW</button>
              <div className="row">
                <button className="btn ghost" onClick={() => { setModal(null); go('summary') }}>Buka Summary Temuan</button>
                <button className="btn primary" onClick={() => { setModal(null); go('schedule') }}>Kembali ke Main Schedule</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {modal?.type === 'reset' && (
        <div className="modal-back" onClick={() => setModal(null)}>
          <div className="modal sm" onClick={(e) => e.stopPropagation()}>
            <h3>Reset semua data prototipe?</h3>
            <p className="muted">Jadwal, isian checksheet, hasil AI, video, temuan dan setelan Area Kerja Job di browser ini akan dikosongkan.</p>
            <div className="modal-actions">
              <div className="row">
                <button className="btn ghost" onClick={() => setModal(null)}>Batal</button>
                <button className="btn primary" onClick={async () => { await resetAll(); location.reload() }}>Reset</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}

export { colLabel }
