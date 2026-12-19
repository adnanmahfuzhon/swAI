import React, { useMemo, useState } from 'react'
import { Icon, PageBar, Modal, fmt } from './ui.jsx'
import { Player } from './cam.jsx'
import { JOBS, SW_COLS, elementsOf, jobById, dateStr, TODAY } from './data.js'
import { refImageFor } from './sim.js'
import { buildTemplate } from './ai.js'
import { useVideoUrl } from './store.js'

const VALIDATOR = 'Budi Santoso (SH)'
const MIN_NEW_MODEL = 10 // label valid minimal untuk model pertama (usulan)
const colName = (k) => ({ uk: 'Urutan Kerja', fs: 'Fundamental Skill', kp: 'Key Point' })[k] || k
const variantOf = { J09: 0, J02: 2, J07: 3 }

/** B2 – Review & Validasi Label (validator SH) + latih ulang model */
export default function Review({ review, setReview, dataset, setDataset, aiModels, setAiModels, annotations, setAnnotations, notify }) {
  const [status, setStatus] = useState('Menunggu')
  const [job, setJob] = useState('Semua')
  const [onlyDiff, setOnlyDiff] = useState(false)
  const [sel, setSel] = useState([])
  const [edit, setEdit] = useState({})
  const [clip, setClip] = useState(null)
  const [training, setTraining] = useState(null)

  const rows = useMemo(() => review.filter((r) => r.status === status && (job === 'Semua' || r.jobId === job) && (!onlyDiff || r.label !== r.ai)), [review, status, job, onlyDiff])
  const waiting = review.filter((r) => r.status === 'Menunggu').length
  const pendingTrain = useMemo(() => {
    const m = {}
    for (const r of review) if (r.status === 'Valid' && !r.trained) m[r.jobId] = (m[r.jobId] || 0) + 1
    return m
  }, [review])

  function decide(ids, st) {
    const set = new Set(ids)
    const items = review.filter((r) => set.has(r.id) && r.status === 'Menunggu')
    if (!items.length) return
    setReview((rs) => {
      const next = rs.map((r) => (set.has(r.id) && r.status === 'Menunggu' ? { ...r, status: st, label: edit[r.id] || r.label, validator: VALIDATOR } : r))
      // anotasi jadi Final bila semua labelnya sudah diputuskan
      const annIds = new Set(items.map((r) => r.annId).filter(Boolean))
      if (annIds.size) setAnnotations((as) => as.map((a) => (annIds.has(a.id) && !next.some((r) => r.annId === a.id && r.status === 'Menunggu') ? { ...a, status: 'Final' } : a)))
      return next
    })
    if (st === 'Valid') {
      const agree = items.filter((r) => (edit[r.id] || r.label) === r.ai).length
      setDataset((d) => ({ ...d, valid: d.valid + items.length, acc: Math.round(((d.acc * d.valid + agree) / (d.valid + items.length)) * 1000) / 1000 }))
    } else setDataset((d) => ({ ...d, rejected: d.rejected + items.length }))
    setSel([])
    notify(st === 'Valid' ? `${items.length} label divalidasi → dataset training` : `${items.length} label ditolak → dikembalikan ke annotator`, st === 'Valid' ? 'ok' : 'warn')
  }

  function train(jobId) {
    const n = pendingTrain[jobId] || 0
    const cur = aiModels[jobId]
    if (!cur && n < MIN_NEW_MODEL) return notify(`Model pertama butuh minimal ${MIN_NEW_MODEL} label valid (baru ${n})`, 'warn')
    setTraining({ jobId, p: 0 })
    let p = 0
    const id = setInterval(() => {
      p += 5
      setTraining({ jobId, p })
      if (p < 100) return
      clearInterval(id)
      const anns = annotations.filter((a) => a.jobId === jobId && a.status !== 'Draft').map((a) => ({ segments: Object.entries(a.segs).filter(([, s]) => s.saved).map(([k, s]) => ({ elNo: Number(k.split('|')[1]), start: s.start, end: s.end })) }))
      const tpl = buildTemplate(anns) || cur?.template || null
      const ver = cur ? cur.version.replace(/v(\d+)$/, (_, d) => `v${Number(d) + 1}`) : `swo-${jobById(jobId).name.toLowerCase().replace(/[^a-z]+/g, '-')}-v1`
      const acc = Math.min(0.97, (cur?.acc || 0.74) + Math.min(0.03, n * 0.002))
      setAiModels((m) => ({ ...m, [jobId]: { version: ver, acc: Math.round(acc * 100) / 100, nLabels: (cur?.nLabels || 0) + n, cats: [...new Set([...(cur?.cats || (cur ? ['uk', 'fs', 'kp'] : [])), ...review.filter((r) => r.jobId === jobId && r.status === 'Valid').map((r) => r.col)])], trainedAt: `${dateStr(TODAY)}T${new Date().toTimeString().slice(0, 8)}`, template: tpl } }))
      setReview((rs) => rs.map((r) => (r.jobId === jobId && r.status === 'Valid' ? { ...r, trained: true } : r)))
      setTraining(null)
      notify(`Model ${ver} aktif · akurasi ${Math.round(acc * 100)}% · dipakai di Rekam Video AI berikutnya`)
    }, 120)
  }

  const allSel = rows.length > 0 && rows.every((r) => sel.includes(r.id))
  return (
    <main className="page">
      <PageBar crumbs={['SW Schedule', 'Training AI', 'Review & Validasi Label']} title="Review & Validasi Label" chip={`Validator: ${VALIDATOR}`} />
      <div className="stats mt">
        <div className="card"><span>Label valid (dataset)</span><b className="txt-ok">{dataset.valid.toLocaleString('id-ID')}</b></div>
        <div className="card"><span>Menunggu review</span><b className="txt-warn">{waiting}</b></div>
        <div className="card"><span>Ditolak</span><b className="txt-ng">{dataset.rejected}</b></div>
        <div className="card"><span>Akurasi AI vs label valid</span><b className="txt-blue">{Math.round(dataset.acc * 100)}%</b></div>
      </div>

      <div className="row gap wrap mt">
        <select className={`fbtn ${status ? 'on' : ''}`} value={status} onChange={(e) => { setStatus(e.target.value); setSel([]) }}>
          <option value="Menunggu">Status: Menunggu review</option><option value="Valid">Status: Valid</option><option value="Ditolak">Status: Ditolak</option></select>
        <select className="fbtn" value={job} onChange={(e) => setJob(e.target.value)}><option value="Semua">Job: Semua</option>{JOBS.map((j) => <option key={j.id} value={j.id}>Job: {j.name}</option>)}</select>
        <button className={`fbtn ${onlyDiff ? 'on' : ''}`} onClick={() => setOnlyDiff(!onlyDiff)}>Hanya beda dgn AI</button>
      </div>

      <div className="card mt-s tbl-scroll">
        <table className="grid rv">
          <thead><tr>
            {status === 'Menunggu' && <th><input type="checkbox" checked={allSel} onChange={(e) => setSel(e.target.checked ? rows.map((r) => r.id) : [])} aria-label="Pilih semua" /></th>}
            <th>Klip</th><th>Job / Elemen</th><th>Item</th><th>Label annotator</th><th>Usulan AI</th><th>Annotator</th><th>{status === 'Menunggu' ? 'Aksi' : 'Status'}</th>
          </tr></thead>
          <tbody>
            {rows.map((r) => {
              const j = jobById(r.jobId)
              const el = elementsOf(r.jobId).find((e) => e.no === r.elNo)
              const lab = edit[r.id] || r.label
              const diff = lab !== r.ai
              return (
                <tr key={r.id} className={diff ? 'diffrow' : ''}>
                  {status === 'Menunggu' && <td><input type="checkbox" checked={sel.includes(r.id)} onChange={(e) => setSel((s) => (e.target.checked ? [...s, r.id] : s.filter((x) => x !== r.id)))} aria-label="Pilih" /></td>}
                  <td><button className="clip" onClick={() => setClip(r)} style={{ backgroundImage: `url(${refImageFor(r.video?.sim?.variant ?? variantOf[r.jobId] ?? 1)})` }}><Icon name="play" size={12} /> {fmt(r.ts)}</button></td>
                  <td><b>{j.name} · {r.elNo} {el?.el}</b>{r.note && <div className="muted xs">{r.note}</div>}<div className="muted xs">{r.source || 'Anotasi'}{r.cycle ? ` · C${r.cycle}` : ''}</div></td>
                  <td>{colName(r.col)}</td>
                  <td><span className={`rtag ${lab === 'NG' ? 'ng' : 'ok'}`}>{lab}</span>{diff && <span className="neq"> ≠ AI</span>}</td>
                  <td><span className={`aichip ${r.ai === 'NG' ? 'ng' : r.ai === 'OK' ? 'ok' : 'manual'} out`}>AI · {r.ai}{['OK', 'NG'].includes(r.ai) ? ` ${Math.round(r.aiConf * 100)}%` : ''}</span></td>
                  <td>{r.annotator}</td>
                  <td>
                    {status === 'Menunggu' ? (
                      <span className="row gap-s">
                        <button className="btn success xs" onClick={() => decide([r.id], 'Valid')}><Icon name="check" size={12} stroke={3} /> Valid</button>
                        <button className="btn ghost xs" onClick={() => setEdit((x) => ({ ...x, [r.id]: lab === 'OK' ? 'NG' : 'OK' }))} title="Ubah label OK ↔ NG">Ubah</button>
                        <button className="btn danger xs" onClick={() => decide([r.id], 'Ditolak')}>Tolak</button>
                      </span>
                    ) : <span className={`st-pill ${r.status === 'Valid' ? 'ok' : 'bad'}`}>{r.status}{r.trained ? ' · dilatih' : ''}</span>}
                  </td>
                </tr>
              )
            })}
            {!rows.length && <tr><td colSpan={8} className="center muted">Tidak ada label di filter ini.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="row between mt-s wrap gap">
        <span className="muted small">Hanya label berstatus Valid yang masuk dataset training. Label yang ditolak dikembalikan ke annotator.</span>
        {status === 'Menunggu' && <button className="btn success" disabled={!sel.length} onClick={() => decide(sel, 'Valid')}>Validasi Terpilih ({sel.length})</button>}
      </div>

      <section className="card mt">
        <b>Latih ulang model AI per job</b>
        <div className="muted small">Label valid baru dipakai melatih ulang model job tersebut. Job tanpa model butuh minimal {MIN_NEW_MODEL} label valid. Model aktif dipakai tombol "Rekam dengan Video AI".</div>
        <table className="grid mt-s">
          <thead><tr><th>Job</th><th>Model aktif</th><th>Akurasi</th><th>Label dipakai</th><th>Label valid baru</th><th /></tr></thead>
          <tbody>
            {JOBS.filter((j) => aiModels[j.id] || pendingTrain[j.id]).map((j) => {
              const m = aiModels[j.id]
              const n = pendingTrain[j.id] || 0
              const tr = training?.jobId === j.id
              return (
                <tr key={j.id}>
                  <td className="b">{j.name}</td><td>{m ? m.version : <span className="muted">belum ada</span>}</td><td>{m ? `${Math.round(m.acc * 100)}%` : '-'}</td>
                  <td>{m?.nLabels ?? 0}</td><td>{n}</td>
                  <td>{tr ? <span className="row gap-s"><span className="meter sm"><div className="blue" style={{ width: `${training.p}%` }} /></span>{training.p}%</span>
                    : <button className="btn primary sm" disabled={!n || !!training} onClick={() => train(j.id)}><Icon name="refresh" size={13} /> Latih ulang</button>}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>
      {clip && <ClipModal r={clip} onClose={() => setClip(null)} />}
    </main>
  )
}

function ClipModal({ r, onClose }) {
  const url = useVideoUrl(r.video?.videoId)
  const sim = r.video?.sim || (!r.video ? { variant: variantOf[r.jobId] ?? 1, duration: Math.max(r.ts + 10, 60) } : null)
  const loop = useMemo(() => [r.ts, r.te && r.te > r.ts ? r.te : r.ts + 4], [r])
  return (
    <Modal onClose={onClose}>
      <div className="m-head"><h2>Klip · {jobById(r.jobId).name} · elemen {r.elNo}</h2><button className="icon-btn" onClick={onClose} aria-label="Tutup"><Icon name="x" /></button></div>
      <div className="m-body">
        <Player url={url} sim={sim} loop={loop} autoPlay className="ev-player" />
        <div className="small">Klip {fmt(loop[0])}–{fmt(loop[1])} · diputar berulang{!r.video && ' · (video contoh simulasi)'}</div>
      </div>
    </Modal>
  )
}
