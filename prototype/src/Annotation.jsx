import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ELEMENTS, MODELS, SW_COLS, M3_COLS, ALL_COLS, MIN_ANNOTATIONS, buildTemplate } from './data.js'
import { fmtTs, pct } from './logic.js'
import { useVideoUrl, videoDb, uid } from './store.js'

const MAX_MB = 100
const SEG_COLORS = ['#5b4bdb', '#0b8f8a', '#d97706', '#c2185b', '#2563eb', '#6d8a12', '#8e44ad']
const SRC_LABEL = { MANUAL: 'Anotasi manual', FEEDBACK: 'Feedback observer' }
const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString('id-ID', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-')

export const elementsFor = (jobId, model) => ELEMENTS[jobId].filter((e) => e.variant === 'All' || e.variant === model)

export function isComplete(a) {
  return a.segments.length > 0 && a.segments.every((s) => s.start !== null && s.end !== null && s.end > s.start && s.end <= a.durationSec + 0.05)
}

/** Editor anotasi: tandai segmen waktu tiap elemen kerja + label OK/NG per item check. */
function Editor({ job, annot, onSave, onCancel }) {
  const url = useVideoUrl(annot.videoId)
  const vref = useRef(null)
  const [t, setT] = useState(0)
  const [dur, setDur] = useState(annot.durationSec || 0)
  const [model, setModel] = useState(annot.model)
  const els = elementsFor(job.id, model)
  const [segs, setSegs] = useState(() => annot.segments)
  const [cur, setCur] = useState(els[0]?.no)
  const [err, setErr] = useState('')

  // sesuaikan daftar segmen dengan elemen model terpilih
  useEffect(() => {
    setSegs((ss) => els.map((e) => ss.find((s) => s.elNo === e.no) || { elNo: e.no, start: null, end: null, labels: Object.fromEntries(ALL_COLS.map((c) => [c.key, 'OK'])) }))
    if (!els.some((e) => e.no === cur)) setCur(els[0]?.no)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model])

  const seg = segs.find((s) => s.elNo === cur)
  const upd = (elNo, patch) => setSegs((ss) => ss.map((s) => (s.elNo === elNo ? { ...s, ...patch } : s)))
  const r1 = (x) => Math.round(x * 10) / 10
  const seek = (x) => { if (vref.current) { vref.current.currentTime = x } setT(x) }
  const idx = els.findIndex((e) => e.no === cur)

  function markStart() { upd(cur, { start: r1(t) }); setErr('') }
  function markEnd() {
    if (seg.start !== null && t <= seg.start) return setErr('Selesai harus setelah Mulai.')
    upd(cur, { end: r1(t) }); setErr('')
    if (idx < els.length - 1) { const nxt = els[idx + 1].no; setCur(nxt); const ns = segs.find((s) => s.elNo === nxt); if (ns && ns.start === null) upd(nxt, { start: r1(t) }) }
  }
  function splitEven() {
    if (!dur) return
    const step = dur / els.length
    setSegs((ss) => ss.map((s, i) => ({ ...s, start: r1(i * step), end: r1((i + 1) * step) })))
  }
  function save(final) {
    const a = { ...annot, model, segments: segs, durationSec: dur, updatedAt: new Date().toISOString() }
    if (final) {
      if (!dur) return setErr('Durasi video belum terbaca.')
      if (!isComplete(a)) return setErr('Setiap elemen kerja harus punya waktu Mulai < Selesai di dalam durasi video.')
    }
    onSave({ ...a, status: final ? 'Final' : 'Draft' })
  }

  const done = segs.filter((s) => s.start !== null && s.end !== null && s.end > s.start).length

  return (
    <div className="screen">
      <div className="page-head">
        <button className="btn ghost" onClick={onCancel}>← Kembali</button>
        <div className="page-title">Anotasi Video – {job.name} <span className="tag-new">BARU</span></div>
        <div className="head-actions">
          <button className="btn ghost" onClick={() => save(false)}>Simpan Draft</button>
          <button className="btn primary" onClick={() => save(true)}>Simpan Final ({done}/{els.length})</button>
        </div>
      </div>
      {err && <div className="warn-box" style={{ marginBottom: 10 }}>{err}</div>}
      <div className="ann-grid">
        <div className="card">
          <div className="player">
            {url ? (
              <video ref={vref} src={url} controls playsInline
                onLoadedMetadata={(e) => isFinite(e.target.duration) && setDur(e.target.duration)}
                onTimeUpdate={(e) => setT(e.target.currentTime)} onSeeked={(e) => setT(e.target.currentTime)} />
            ) : <div className="no-video">Video tidak tersedia di browser ini.</div>}
          </div>
          <div className="ann-tl" onClick={(e) => { const b = e.currentTarget.getBoundingClientRect(); if (dur) seek(((e.clientX - b.left) / b.width) * dur) }}>
            {segs.map((s, i) => s.start !== null && s.end !== null && dur ? (
              <div key={s.elNo} className={`ann-seg ${s.elNo === cur ? 'on' : ''}`} title={`Elemen ${s.elNo}`}
                style={{ left: `${(s.start / dur) * 100}%`, width: `${((s.end - s.start) / dur) * 100}%`, background: SEG_COLORS[i % SEG_COLORS.length] }}
                onClick={(ev) => { ev.stopPropagation(); setCur(s.elNo); seek(s.start) }}>
                {s.elNo}{Object.values(s.labels).includes('NG') ? ' ⚠' : ''}
              </div>
            ) : null)}
            {dur > 0 && <div className="ann-cursor" style={{ left: `${(t / dur) * 100}%` }} />}
          </div>
          <div className="row ann-ctrl">
            <span className="mono">{fmtTs(t)}.{Math.floor((t % 1) * 10)} / {fmtTs(dur)}</span>
            <button className="btn ghost sm" onClick={() => seek(Math.max(0, t - 1))}>−1 s</button>
            <button className="btn ghost sm" onClick={() => seek(Math.min(dur, t + 1))}>+1 s</button>
            <button className="btn ghost sm" onClick={splitEven}>Bagi rata otomatis</button>
            <label className="row small">Model
              <select value={model} onChange={(e) => setModel(e.target.value)}>{MODELS.map((m) => <option key={m}>{m}</option>)}</select>
            </label>
          </div>
          <p className="muted small">Putar video, lalu pada elemen terpilih tekan <b>Tandai Mulai</b> dan <b>Tandai Selesai</b>. Setelah Selesai, elemen berikutnya otomatis dipilih dan mulai dari detik yang sama.</p>
        </div>

        <div className="card">
          <div className="ann-els">
            {els.map((e, i) => {
              const s = segs.find((x) => x.elNo === e.no) || {}
              const ok = s.start !== null && s.end !== null && s.end > s.start
              return (
                <button key={e.no} className={`ann-el ${e.no === cur ? 'on' : ''}`} onClick={() => { setCur(e.no); if (ok) seek(s.start) }}>
                  <span className="dot" style={{ background: SEG_COLORS[i % SEG_COLORS.length] }} />
                  <span className="grow">{e.no}. {e.el}</span>
                  <span className={ok ? 'txt-ok small' : 'muted small'}>{ok ? `${fmtTs(s.start)}–${fmtTs(s.end)}` : 'belum'}</span>
                </button>
              )
            })}
          </div>
          {seg && (
            <div className="ann-cur">
              <div className="row">
                <button className="btn ghost" onClick={markStart}>⏵ Tandai Mulai</button>
                <button className="btn ghost" onClick={markEnd}>⏹ Tandai Selesai</button>
              </div>
              <div className="row">
                <label className="small">Mulai (s)<input type="number" step="0.1" min="0" value={seg.start ?? ''} onChange={(e) => upd(cur, { start: e.target.value === '' ? null : +e.target.value })} /></label>
                <label className="small">Selesai (s)<input type="number" step="0.1" min="0" value={seg.end ?? ''} onChange={(e) => upd(cur, { end: e.target.value === '' ? null : +e.target.value })} /></label>
              </div>
              {[['Standardize Work', SW_COLS], ['3M', M3_COLS]].map(([title, cols]) => (
                <div key={title}>
                  <div className="muted small" style={{ margin: '8px 0 4px' }}>{title} – label elemen ini</div>
                  <div className="ann-labels">
                    {cols.map((c) => (
                      <button key={c.key} className={`lblbtn ${seg.labels[c.key] === 'NG' ? 'ng' : 'ok'}`}
                        onClick={() => upd(cur, { labels: { ...seg.labels, [c.key]: seg.labels[c.key] === 'NG' ? 'OK' : 'NG' } })}>
                        {c.label}<b>{seg.labels[c.key]}</b>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/** Layar Anotasi Video AI: data latih per job + latih model. */
export default function Annotation({ jobs, annotations, setAnnotations, models, setModels, recordings, flash }) {
  const [jobId, setJobId] = useState(jobs[0].id)
  const [editing, setEditing] = useState(null)
  const [picker, setPicker] = useState(false)
  const [training, setTraining] = useState(0)
  const fileRef = useRef(null)
  const job = jobs.find((j) => j.id === jobId)
  const list = annotations.filter((a) => a.jobId === jobId)
  const finals = list.filter((a) => a.status === 'Final')
  const trained = models[jobId]
  const newSince = trained ? finals.filter((a) => (a.updatedAt || a.createdAt) > trained.trainedAt).length : finals.length
  const recs = useMemo(() => recordings.filter((r) => r.jobId === jobId && !list.some((a) => a.videoId === r.videoId)), [recordings, jobId, list])

  function startNew(v) {
    const a = {
      id: uid(), jobId, model: v.model || MODELS[0], videoId: v.videoId, videoName: v.name, durationSec: v.durationSec || 0,
      segments: [], status: 'Draft', source: 'MANUAL', createdAt: new Date().toISOString(),
    }
    setPicker(false)
    setEditing(a)
  }
  async function upload(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!/^video\//.test(f.type) && !/\.(mp4|mov|webm)$/i.test(f.name)) return flash('Format harus MP4 / MOV.')
    if (f.size > MAX_MB * 1e6) return flash(`Ukuran video melebihi ${MAX_MB} MB.`)
    const id = uid()
    await videoDb.put(id, f)
    startNew({ videoId: id, name: f.name, durationSec: 0 })
  }
  function train() {
    setTraining(1)
    const steps = [1, 2, 3, 4]
    steps.forEach((s, i) => setTimeout(() => setTraining(s + 1), 700 * (i + 1)))
    setTimeout(() => {
      const v = (trained ? parseInt(trained.version.split('-v')[1], 10) : 0) + 1
      const els = ELEMENTS[jobId]
      setModels((m) => ({
        ...m,
        [jobId]: {
          version: `swo-${jobId.toLowerCase()}-v${v}`,
          template: buildTemplate(finals, els),
          nAnnotations: finals.length,
          acc: Math.min(0.95, 0.74 + finals.length * 0.03),
          trainedAt: new Date().toISOString(),
        },
      }))
      setTraining(0)
      flash(`Model ${job.name} dilatih dari ${finals.length} video teranotasi.`)
    }, 700 * (steps.length + 1))
  }

  if (editing) {
    return (
      <Editor job={job} annot={editing} onCancel={() => setEditing(null)}
        onSave={(a) => {
          setAnnotations((as) => (as.some((x) => x.id === a.id) ? as.map((x) => (x.id === a.id ? a : x)) : [...as, a]))
          setEditing(null)
          flash(a.status === 'Final' ? 'Anotasi Final tersimpan dan siap dipakai untuk latih model.' : 'Draft anotasi tersimpan.')
        }} />
    )
  }

  return (
    <div className="screen">
      <div className="page-head">
        <div className="page-title">Anotasi Video AI <span className="tag-new">BARU</span></div>
        <div className="head-actions"><span className="muted small">Data latih AI per job: video yang ditandai elemen kerja & label OK/NG</span></div>
      </div>
      <div className="ann-page">
        <div className="card job-list">
          {jobs.map((j) => {
            const n = annotations.filter((a) => a.jobId === j.id && a.status === 'Final').length
            return (
              <button key={j.id} className={`job-item ${j.id === jobId ? 'on' : ''}`} onClick={() => setJobId(j.id)}>
                <b>{j.name}</b>
                <span className="muted small">{j.pos} · {n} anotasi final</span>
                <span className={`status ${models[j.id] ? 'done' : 'wait'}`}>{models[j.id] ? models[j.id].version : 'Model belum dilatih'}</span>
              </button>
            )
          })}
        </div>

        <div className="ann-main">
          <div className="card model-card">
            <div>
              <div className="ev-title">Model AI – {job.name}</div>
              {trained ? (
                <div className="small">
                  <b>{trained.version}</b> · dilatih dari {trained.nAnnotations} video · {fmtDate(trained.trainedAt)} · akurasi validasi {pct(trained.acc)} <span className="muted">(dummy)</span>
                  {newSince > 0 && <div className="txt-warn">{newSince} anotasi baru sejak latih terakhir – latih ulang untuk memakainya.</div>}
                </div>
              ) : (
                <div className="small">Belum dilatih. Butuh minimal <b>{MIN_ANNOTATIONS}</b> video anotasi Final (sekarang {finals.length}). Tanpa model, hasil Video AI banyak "Tidak Terdeteksi".</div>
              )}
              <div className="bar sm"><div style={{ width: `${Math.min(100, (finals.length / MIN_ANNOTATIONS) * 100)}%` }} /></div>
            </div>
            <button className="btn ai" style={{ width: 'auto' }} disabled={finals.length < MIN_ANNOTATIONS || training > 0} onClick={train}>
              {training ? ['', 'Menyiapkan data…', 'Membuat template elemen…', 'Melatih penilai OK/NG…', 'Validasi…', 'Selesai'][training] : trained ? 'Latih Ulang Model' : 'Latih Model'}
            </button>
          </div>

          <div className="card">
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
              <div className="ev-title" style={{ margin: 0 }}>Video teranotasi ({list.length})</div>
              <div className="row">
                <button className="btn ghost sm" onClick={() => setPicker(true)} disabled={!recs.length}>Pilih dari rekaman observasi ({recs.length})</button>
                <button className="btn primary sm" onClick={() => fileRef.current.click()}>+ Upload video untuk anotasi</button>
              </div>
            </div>
            <table className="grid">
              <thead><tr><th>Video</th><th>Model</th><th>Sumber</th><th className="center">Elemen</th><th className="center">Label NG</th><th className="center">Status</th><th>Diubah</th><th /></tr></thead>
              <tbody>
                {list.map((a) => {
                  const done = a.segments.filter((s) => s.start !== null && s.end !== null && s.end > s.start).length
                  const ng = a.segments.reduce((n, s) => n + Object.values(s.labels || {}).filter((v) => v === 'NG').length, 0)
                  return (
                    <tr key={a.id}>
                      <td>{a.videoName}<div className="muted small">{fmtTs(a.durationSec)}</div></td>
                      <td>{a.model}</td>
                      <td><span className={`src ${a.source === 'FEEDBACK' ? 's-ai_overridden' : 's-manual'}`}>{SRC_LABEL[a.source]}</span></td>
                      <td className="center">{done}/{elementsFor(a.jobId, a.model).length}</td>
                      <td className="center">{ng || '-'}</td>
                      <td className="center"><span className={`status ${a.status === 'Final' ? 'done' : 'wait'}`}>{a.status}</span></td>
                      <td className="small">{fmtDate(a.updatedAt || a.createdAt)}</td>
                      <td className="right">
                        <button className="btn ghost sm" onClick={() => setEditing(a)}>Buka</button>{' '}
                        <button className="btn ghost sm" onClick={() => setAnnotations((as) => as.filter((x) => x.id !== a.id))}>Hapus</button>
                      </td>
                    </tr>
                  )
                })}
                {!list.length && <tr><td colSpan={8} className="muted center">Belum ada anotasi untuk job ini. Upload video 1 cycle job lalu tandai elemen kerjanya.</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="muted small">Hasil Video AI yang sudah dikonfirmasi observer (Terapkan ke Checksheet) otomatis masuk sebagai anotasi "Feedback observer", sehingga model makin akurat setelah dilatih ulang.</p>
        </div>
      </div>
      <input ref={fileRef} type="file" accept="video/mp4,video/quicktime,video/webm" hidden onChange={upload} />

      {picker && (
        <div className="modal-back" onClick={() => setPicker(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Pilih rekaman observasi – {job.name}</h3>
            <table className="grid">
              <thead><tr><th>Video</th><th>Model</th><th>Asal</th><th>Durasi</th><th /></tr></thead>
              <tbody>
                {recs.map((r) => (
                  <tr key={r.videoId}><td>{r.name}</td><td>{r.model}</td><td>{r.kind}</td><td>{fmtTs(r.durationSec)}</td>
                    <td className="right"><button className="btn primary sm" onClick={() => startNew(r)}>Anotasi</button></td></tr>
                ))}
              </tbody>
            </table>
            <div className="modal-actions"><button className="btn ghost" onClick={() => setPicker(false)}>Tutup</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
