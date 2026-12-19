import React, { useCallback, useMemo, useState } from 'react'
import { OBSERVER, SCHEDULE, MODELS, JOBS, ELEMENTS, ITEM_CHECKS, ALL_COLS, TAKT_TIME, mockAnalyze } from './data.js'
import { DEFAULT_THRESHOLD, deriveItem, fmtTs, colLabel, isM3 } from './logic.js'
import CameraModal from './CameraModal.jsx'
import Analysis from './Analysis.jsx'
import AiResult, { ResultChip, SourceBadge } from './AiResult.jsx'
import Checksheet from './Checksheet.jsx'
import MasterArea from './MasterArea.jsx'

const FSD_EXAMPLE_5X = [58, 62, 59, 75, 60] // contoh FSD F-07

export default function App() {
  const [jobs, setJobs] = useState(JOBS)
  const [jobId, setJobId] = useState('J01')
  const [model, setModel] = useState('Veloz')
  const [screen, setScreen] = useState('detail') // detail | sw | 3m | ai | master
  const [modal, setModal] = useState(null) // camera | analysis | temuan | saved
  const [sheets, setSheets] = useState({}) // `${job}|${model}` → { "no|col": cell }
  const [videoAi, setVideoAi] = useState({}) // `${job}|${model}` → { video, result, overrides, applied }
  const [cycles, setCycles] = useState({})
  const [threshold, setThreshold] = useState(DEFAULT_THRESHOLD)
  const [runs, setRuns] = useState(0)
  const [toast, setToast] = useState('')
  const [pendingVideo, setPendingVideo] = useState(null)

  const job = jobs.find((j) => j.id === jobId)
  const ctxKey = `${jobId}|${model}`
  const sheet = sheets[ctxKey] || {}
  const va = videoAi[ctxKey]
  const elements = useMemo(() => ELEMENTS[jobId].filter((e) => e.variant === 'All' || e.variant === model), [jobId, model])
  const c5 = cycles[ctxKey]

  const flash = (m) => { setToast(m); setTimeout(() => setToast(''), 2600) }
  const setCell = (key, val) => setSheets((s) => ({ ...s, [ctxKey]: { ...(s[ctxKey] || {}), [key]: val } }))

  // ---- alur Video AI ----
  const onRecorded = (video) => { setPendingVideo(video); setModal('analysis') }
  const onAnalyzed = useCallback(() => {
    const run = runs + 1
    setRuns(run)
    const result = mockAnalyze({ jobId, model, durationSec: pendingVideo.durationSec, run })
    setVideoAi((v) => ({ ...v, [ctxKey]: { video: pendingVideo, result, overrides: {}, applied: false, status: 'DONE' } }))
    setModal(null)
    setScreen('ai')
  }, [runs, jobId, model, pendingVideo, ctxKey])

  const setOverrides = (fn) => setVideoAi((v) => ({ ...v, [ctxKey]: { ...v[ctxKey], overrides: fn(v[ctxKey].overrides) } }))

  function applyAi(finals) {
    const next = { ...sheet }
    for (const [k, f] of Object.entries(finals)) {
      next[k] = { final: f.final, source: f.source, detail: f.detail, aiFinal: f.eff === 'UNKNOWN' ? null : f.eff, needsManual: f.eff === 'UNKNOWN', ts: va.result.cells[k].ts }
    }
    setSheets((s) => ({ ...s, [ctxKey]: next }))
    setVideoAi((v) => ({ ...v, [ctxKey]: { ...v[ctxKey], applied: true } }))
    setScreen('detail')
    flash('Hasil AI diterapkan ke checksheet sebagai saran. Silakan periksa sebelum Simpan & Rekam Actual.')
  }

  // ---- ringkasan Detail SW ----
  const items = ITEM_CHECKS.map((it) => {
    if (it.stopwatch) {
      if (!c5) return { ...it, result: null }
      const avg = c5.reduce((a, b) => a + b, 0) / 5
      return { ...it, result: avg > TAKT_TIME ? 'NG' : 'OK', avg, over: avg > TAKT_TIME }
    }
    return { ...it, ...deriveItem(it, elements, sheet) }
  })

  const findings = []
  for (const e of elements)
    for (const c of ALL_COLS) {
      const v = sheet[`${e.no}|${c.key}`]
      if (v?.final === 'NG') findings.push({ e, col: c.key, ...v })
    }
  const pendingManual = elements.flatMap((e) => ALL_COLS.map((c) => sheet[`${e.no}|${c.key}`])).filter((v) => v?.needsManual && !v.final).length
  const ngNoDetail = findings.filter((f) => !f.detail).length

  function save() {
    if (pendingManual) return flash(`${pendingManual} sel "Tidak Terdeteksi" wajib dinilai manual dulu (VA-02).`)
    if (ngNoDetail) return flash(`${ngNoDetail} temuan NG belum punya detail (BR-05).`)
    setModal('saved')
  }

  function changeCtx(nextJob, nextModel) {
    setJobId(nextJob); setModel(nextModel)
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand"><span className="logo">SWO</span> SW Observation</div>
        <nav>
          <button className={screen !== 'master' ? 'on' : ''} onClick={() => setScreen('detail')}>Main Schedule › Detail SW</button>
          <button className={screen === 'master' ? 'on' : ''} onClick={() => setScreen('master')}>Master › Area Kerja Job</button>
        </nav>
        <div className="user"><span className="proto">PROTOTIPE · data dummy</span>{OBSERVER.name} <span className="muted">({OBSERVER.badge})</span></div>
      </header>

      {screen === 'detail' && (
        <div className="screen">
          <div className="page-head">
            <div className="crumb muted">Main Schedule › Tanggal Berjalan {SCHEDULE.tanggal}</div>
            <div className="page-title">Detail SW Observasi</div>
            <div className="head-actions">
              <button className="btn ghost" onClick={() => flash('Tutup (prototipe): kembali ke Main Schedule.')}>Tutup</button>
              <button className="btn primary" onClick={save}>Simpan &amp; Rekam Actual</button>
            </div>
          </div>

          <div className="card hdr">
            <div><label>Observer / PIC</label><div>{OBSERVER.name} <span className="pill">{SCHEDULE.line}</span></div></div>
            <div><label>Tanggal</label><div>{SCHEDULE.tanggal}</div></div>
            <div><label>Shift</label><div><span className="pill red">{SCHEDULE.shift}</span></div></div>
            <div><label>Department / Section</label><div>{SCHEDULE.department} / {SCHEDULE.section}</div></div>
            <div><label>Line / Group</label><div>{SCHEDULE.line} / {SCHEDULE.group}</div></div>
            <div>
              <label>Job (demo: bisa diganti)</label>
              <select value={jobId} onChange={(e) => changeCtx(e.target.value, model)}>
                {jobs.map((j) => <option key={j.id} value={j.id}>{j.name} – {j.pos}</option>)}
              </select>
            </div>
            <div className="span2">
              <label>Model Kendaraan</label>
              <div className="toggle">
                {MODELS.map((m) => <button key={m} className={m === model ? 'on' : ''} onClick={() => changeCtx(jobId, m)}>{m}</button>)}
              </div>
            </div>
          </div>

          <div className="detail-grid">
            <div className="card">
              <table className="grid">
                <thead>
                  <tr><th>Kategori</th><th>Item Check</th><th>Alat Check</th><th>Metode</th><th>Standar</th><th className="center" style={{ width: 130 }}>Hasil</th><th style={{ width: 150 }}>Temuan Problem</th></tr>
                </thead>
                <tbody>
                  {items.map((it, i) => {
                    const first = i === 0 || items[i - 1].cat !== it.cat
                    const span = items.filter((x) => x.cat === it.cat).length
                    return (
                      <tr key={it.id}>
                        {first && (
                          <td rowSpan={span} className="cat">
                            <button className="catbtn" onClick={() => setScreen(it.cat === '3M' ? '3m' : 'sw')}>
                              {it.cat === '3M' ? '3M (MURI MURA MUDA)' : 'STANDARIZE WORK'}
                            </button>
                          </td>
                        )}
                        <td>{it.item}</td><td>{it.alat}</td><td>{it.metode}</td><td>{it.standar}</td>
                        <td className="center">
                          {it.stopwatch ? (
                            <div>
                              {c5 ? <div className={it.over ? 'txt-ng' : 'txt-ok'}><b>{it.avg.toFixed(1)} s</b> · {it.over ? `OVER (Lebih ${Math.round(it.avg - TAKT_TIME)}s)` : 'OK'}</div> : null}
                              <button className="btn ghost sm" onClick={() => { setCycles((c) => ({ ...c, [ctxKey]: FSD_EXAMPLE_5X })); flash('Layar existing F-07 (tidak dibuat ulang). Diisi contoh FSD: 58, 62, 59, 75, 60.') }}>
                                {c5 ? 'Edit' : 'Input'} Waktu Siklus (5X)
                              </button>
                              {va?.result && <div className="muted small">AI: 1 cycle ≈ {va.result.cycleSec} s (fase 2)</div>}
                            </div>
                          ) : (
                            <div className="res">
                              <ResultChip value={it.result} />
                              {it.anyAi && <SourceBadge source="AI" />}
                              {it.pending > 0 && <div className="txt-warn small">{it.pending} perlu dinilai</div>}
                            </div>
                          )}
                        </td>
                        <td>
                          {it.stopwatch
                            ? (it.over ? <span className="txt-ng">Over Cycle</span> : c5 ? 'No Finding' : '')
                            : it.result === 'NG' ? <button className="link" onClick={() => setModal({ type: 'temuan', item: it })}>Detail temuan</button>
                              : it.result === 'OK' ? 'No Finding' : ''}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="side">
              <div className="card evidence">
                <div className="ev-title">Evidence Video Observasi</div>
                <div className="ev-box">
                  {va?.video?.url ? <video src={va.video.url} muted playsInline controls /> : <span className="muted">{va ? 'Rekaman simulasi' : 'Belum Ada Rekaman Evidance'}</span>}
                </div>
                <div className="ev-actions">
                  <button className="btn ghost sm" onClick={() => flash('Fitur existing F-10 (tidak diubah).')}>Pilih file video</button>
                  <button className="btn ghost sm" onClick={() => flash('Fitur existing F-10 (tidak diubah).')}>Kamera</button>
                </div>

                <div className="ai-block">
                  <div className="ai-block-head">Video AI <span className="tag-new">BARU</span></div>
                  <p className="small">Rekam 1 job di pos <b>{job.pos}</b>, AI memberi saran OK / NG per item check. Observer tetap mengkonfirmasi.</p>
                  <button className="btn ai" onClick={() => setModal('camera')}>● Rekam Video AI</button>
                  {va && (
                    <div className="ai-status">
                      <div><span className="status done">Analisa selesai</span> {va.applied ? <span className="status applied">Sudah diterapkan</span> : <span className="status wait">Belum diterapkan</span>}</div>
                      <div className="muted small">{va.video.source} · {fmtTs(va.video.durationSec)} · {va.result.model_version}</div>
                      <button className="btn ghost sm" onClick={() => setScreen('ai')}>Lihat Hasil AI</button>
                    </div>
                  )}
                </div>
              </div>

              <div className="card legend">
                <div className="ev-title">Ringkasan</div>
                <div className="small">Temuan NG: <b>{findings.length}</b> · AI: {findings.filter((f) => f.source === 'AI').length} · Override: {findings.filter((f) => f.source === 'AI_OVERRIDDEN').length} · Manual: {findings.filter((f) => f.source === 'MANUAL').length}</div>
                {pendingManual > 0 && <div className="warn-box">{pendingManual} sel Tidak Terdeteksi perlu dinilai manual di checksheet.</div>}
              </div>
            </div>
          </div>
        </div>
      )}

      {(screen === 'sw' || screen === '3m') && (
        <Checksheet kind={screen} job={job} model={model} elements={elements} sheet={sheet} setCell={setCell} onBack={() => setScreen('detail')} />
      )}

      {screen === 'ai' && va && (
        <AiResult job={job} model={model} video={va.video} result={va.result} threshold={threshold} setThreshold={setThreshold}
          overrides={va.overrides} setOverrides={setOverrides} onApply={applyAi}
          onBack={() => setScreen('detail')} onRerecord={() => { setScreen('detail'); setModal('camera') }} />
      )}

      {screen === 'master' && <MasterArea jobs={jobs} setJobs={setJobs} onBack={() => setScreen('detail')} />}

      {modal === 'camera' && <CameraModal job={job} onCancel={() => setModal(null)} onDone={onRecorded} />}
      {modal === 'analysis' && pendingVideo && <Analysis video={pendingVideo} onDone={onAnalyzed} />}

      {modal?.type === 'temuan' && (
        <div className="modal-back" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Detail Temuan Problem – {modal.item.item}</h3>
            <table className="grid">
              <thead><tr><th>Elemen</th><th>Kolom</th><th>Deskripsi Temuan (NG)</th><th>Sumber</th><th>Video</th></tr></thead>
              <tbody>
                {findings.filter((f) => modal.item.cols.includes(f.col)).map((f) => (
                  <tr key={`${f.e.no}${f.col}`}><td>{f.e.no}. {f.e.el}</td><td>{colLabel(f.col)}</td><td>{f.detail || <i className="txt-warn">belum diisi</i>}</td><td><SourceBadge source={f.source} /></td><td>{f.ts !== undefined ? fmtTs(f.ts) : '-'}</td></tr>
                ))}
              </tbody>
            </table>
            <div className="modal-actions"><button className="btn primary" onClick={() => setModal(null)}>Tutup</button></div>
          </div>
        </div>
      )}

      {modal === 'saved' && (
        <div className="modal-back">
          <div className="modal">
            <h3>✓ Tersimpan – status jadwal menjadi Actual</h3>
            <p className="muted">{findings.length + (c5 && items[6].over ? 1 : 0)} temuan masuk Summary Temuan SW dengan status Open (BR-07).</p>
            <table className="grid">
              <thead><tr><th>Item</th><th>Temuan</th><th>Sumber (VA-01)</th><th>Evidence</th></tr></thead>
              <tbody>
                {findings.map((f) => (
                  <tr key={`${f.e.no}${f.col}`}><td>{colLabel(f.col)} – elemen {f.e.no}</td><td>{f.detail}</td><td><code>{f.source}</code></td><td>{f.ts !== undefined ? `video ${fmtTs(f.ts)}` : '-'}</td></tr>
                ))}
                {c5 && items[6].over && <tr><td>Ukur waktu kerja 5X</td><td>Over Cycle</td><td><code>MANUAL</code></td><td>-</td></tr>}
                {!findings.length && !(c5 && items[6].over) && <tr><td colSpan={4} className="muted">Tidak ada temuan.</td></tr>}
              </tbody>
            </table>
            <div className="modal-actions"><button className="btn primary" onClick={() => setModal(null)}>OK</button></div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

export { isM3 }
