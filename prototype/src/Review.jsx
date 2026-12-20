import React, { useMemo, useState } from 'react'
import { Icon, PageBar, Modal, fmt } from './ui.jsx'
import { Player } from './cam.jsx'
import { CAT_NAME, MIN_CYCLES, elementsOf, jobById, dateStr, TODAY, aiVehicles, vehOf } from './data.js'
import { buildTemplate } from './ai.js'
import { useVideoUrl } from './store.js'
import Kesiapan from './Kesiapan.jsx'

const VALIDATOR = 'Budi Santoso (SH)'
const variantOf = { J09: 0, J02: 2, J07: 3 }
const groupKey = (r) => r.annId || `${r.source || 'Label'}|${r.jobId}`

/** B2 – Review per anotasi (validator SH): setujui sekali, AI dilatih otomatis bila siklus cukup. */
export default function Review(p) {
  const { review, setReview, dataset, setDataset, aiModels, setAiModels, annotations, setAnnotations, learn, setLearn, positions, notify } = p
  const [tab, setTab] = useState('pending')
  const [training, setTraining] = useState(null)
  const [clip, setClip] = useState(null)

  const groups = useMemo(() => {
    const m = new Map()
    for (const r of review) {
      const k = groupKey(r)
      if (!m.has(k)) m.set(k, { key: k, jobId: r.jobId, annId: r.annId, source: r.source, items: [] })
      m.get(k).items.push(r)
    }
    return [...m.values()].map((g) => ({ ...g, ann: annotations.find((a) => a.id === g.annId), pending: g.items.some((r) => r.status === 'Menunggu') }))
  }, [review, annotations])
  const pending = groups.filter((g) => g.pending)
  const done = groups.filter((g) => !g.pending)
  const waiting = review.filter((r) => r.status === 'Menunggu').length

  function approve(g, edit, rejected) {
    const items = g.items.filter((r) => r.status === 'Menunggu')
    const valid = items.filter((r) => !rejected[r.id]).map((r) => ({ ...r, label: edit[r.id] || r.label }))
    const nRej = items.length - valid.length
    const ids = new Set(items.map((r) => r.id))
    setReview((rs) => rs.map((r) => (ids.has(r.id) ? { ...r, status: rejected[r.id] ? 'Ditolak' : 'Valid', label: edit[r.id] || r.label, validator: VALIDATOR } : r)))
    if (g.annId) setAnnotations((as) => as.map((a) => (a.id === g.annId ? { ...a, status: 'Disetujui', approvedBy: VALIDATOR } : a)))
    const agree = valid.filter((r) => r.label === r.ai).length
    setDataset((d) => ({ ...d, valid: d.valid + valid.length, rejected: d.rejected + nRej, acc: valid.length ? Math.round(((d.acc * d.valid + agree) / (d.valid + valid.length)) * 1000) / 1000 : d.acc }))

    // hitung siklus per model kendaraan
    const cyc = {}
    for (const k of new Set(valid.map((r) => `${vehOf(r)}|${r.cycle || 1}`))) { const v = k.split('|')[0]; cyc[v] = (cyc[v] || 0) + 1 }
    const nextLearn = { ...learn }
    for (const [v, n] of Object.entries(cyc)) nextLearn[`${g.jobId}|${v}`] = (nextLearn[`${g.jobId}|${v}`] || 0) + n
    setLearn(nextLearn)
    const cur = aiModels[g.jobId]
    const known = aiVehicles(g.jobId, cur)
    const trainVeh = Object.keys(cyc).filter((v) => known.includes(v) || nextLearn[`${g.jobId}|${v}`] >= MIN_CYCLES)
    const short = Object.keys(cyc).filter((v) => !trainVeh.includes(v))
    if (trainVeh.length) autoTrain(g.jobId, trainVeh, valid)
    else if (valid.length) notify(`Anotasi disetujui. ${short.map((v) => `${v}: ${nextLearn[`${g.jobId}|${v}`]}/${MIN_CYCLES} siklus`).join(', ')}. Butuh ${MIN_CYCLES} siklus sebelum AI dilatih.`, 'warn')
    else notify('Semua label ditolak', 'warn')
  }

  function sendBack(g, note) {
    const ids = new Set(g.items.filter((r) => r.status === 'Menunggu').map((r) => r.id))
    setReview((rs) => rs.map((r) => (ids.has(r.id) ? { ...r, status: 'Ditolak', validator: VALIDATOR } : r)))
    if (g.annId) setAnnotations((as) => as.map((a) => (a.id === g.annId ? { ...a, status: 'Draft', returnNote: note || 'Perlu diperbaiki' } : a)))
    setDataset((d) => ({ ...d, rejected: d.rejected + ids.size }))
    notify('Anotasi dikembalikan ke annotator', 'warn')
  }

  function autoTrain(jobId, vehs, valid) {
    setTraining({ jobId, vehs, p: 0 })
    let pr = 0
    const id = setInterval(() => {
      pr += 5
      setTraining({ jobId, vehs, p: pr })
      if (pr < 100) return
      clearInterval(id)
      const cur = aiModels[jobId]
      const anns = annotations.filter((a) => a.jobId === jobId && a.status !== 'Draft').map((a) => ({ segments: Object.entries(a.segs).filter(([, s]) => s.start != null && s.end != null).map(([k, s]) => ({ elNo: Number(k.split('|')[1] ?? k), start: s.start, end: s.end })) }))
      const tpl = buildTemplate(anns) || cur?.template || null
      const ver = cur ? cur.version.replace(/v(\d+)$/, (_, d) => `v${Number(d) + 1}`) : `swo-${jobById(jobId).name.toLowerCase().replace(/[^a-z]+/g, '-')}-v1`
      const acc = Math.min(0.97, (cur?.acc || 0.74) + Math.min(0.03, valid.length * 0.002))
      setAiModels((m) => ({ ...m, [jobId]: {
        version: ver, acc: Math.round(acc * 100) / 100, nLabels: (cur?.nLabels || 0) + valid.length,
        cats: [...new Set([...(cur ? cur.cats || ['uk', 'fs', 'kp'] : []), ...valid.map((r) => r.col)])],
        vehicles: [...new Set([...aiVehicles(jobId, cur), ...vehs])],
        trainedAt: `${dateStr(TODAY)}T${new Date().toTimeString().slice(0, 8)}`, template: tpl,
      } }))
      const vids = new Set(valid.map((r) => r.id))
      setReview((rs) => rs.map((r) => (vids.has(r.id) ? { ...r, trained: true } : r)))
      setTraining(null)
      notify(`AI dilatih otomatis: ${ver} · ${vehs.join(', ')} siap dipakai di Rekam dengan Video AI`)
    }, 100)
  }

  return (
    <main className="page">
      <PageBar crumbs={['SW Schedule', 'Training AI', 'Review & Validasi']} title="Review & Validasi Anotasi" chip={`Validator: ${VALIDATOR}`} />
      <div className="stats mt">
        <div className="card"><span>Anotasi menunggu review</span><b className="txt-warn">{pending.length}</b></div>
        <div className="card"><span>Label menunggu</span><b className="txt-warn">{waiting}</b></div>
        <div className="card"><span>Label valid (dataset)</span><b className="txt-ok">{dataset.valid.toLocaleString('id-ID')}</b></div>
        <div className="card"><span>Akurasi AI vs label valid</span><b className="txt-blue">{Math.round(dataset.acc * 100)}%</b></div>
      </div>

      {training && (
        <div className="banner blue mt"><Icon name="refresh" size={15} /> Melatih AI {jobById(training.jobId).name} untuk {training.vehs.join(', ')}…
          <span className="grow" /><span className="meter"><div className="blue" style={{ width: `${training.p}%` }} /></span> {training.p}%</div>
      )}

      <div className="seg mt">
        <button className={tab === 'pending' ? 'on' : ''} onClick={() => setTab('pending')}>Menunggu review ({pending.length})</button>
        <button className={tab === 'done' ? 'on' : ''} onClick={() => setTab('done')}>Riwayat ({done.length})</button>
      </div>

      {tab === 'pending' ? (
        <div className="rv-list mt-s">
          {pending.map((g) => <ReviewCard key={g.key} g={g} onApprove={approve} onBack={sendBack} onClip={setClip} busy={!!training} />)}
          {!pending.length && <div className="card center muted">Tidak ada anotasi yang menunggu review.</div>}
        </div>
      ) : (
        <div className="card mt-s tbl-scroll">
          <table className="grid">
            <thead><tr><th>Anotasi</th><th>Job</th><th>Model</th><th>Label valid</th><th>Ditolak</th><th>Validator</th></tr></thead>
            <tbody>
              {done.map((g) => (
                <tr key={g.key}>
                  <td className="b">{title(g)}</td><td>{jobById(g.jobId).name}</td><td>{[...new Set(g.items.map(vehOf))].join(', ')}</td>
                  <td className="txt-ok">{g.items.filter((r) => r.status === 'Valid').length}</td><td className="txt-ng">{g.items.filter((r) => r.status === 'Ditolak').length}</td>
                  <td>{g.items[0].validator || '-'}</td>
                </tr>
              ))}
              {!done.length && <tr><td colSpan={6} className="center muted">Belum ada riwayat.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      <section className="card mt">
        <h2 className="sec-h">Kesiapan Video AI per job × model kendaraan</h2>
        <p className="muted small">AI dilatih otomatis setelah anotasi disetujui dan tiap model kendaraan punya minimal {MIN_CYCLES} siklus. Model yang sudah dipelajari langsung dilatih ulang setiap ada anotasi baru yang disetujui.</p>
        <Kesiapan aiModels={aiModels} positions={positions} learn={learn} review={review} />
      </section>
      {clip && <ClipModal r={clip} onClose={() => setClip(null)} />}
    </main>
  )
}

const title = (g) => g.ann?.code || (g.source === 'Konfirmasi observer' ? 'Koreksi observer' : 'Label anotasi lama')

function ReviewCard({ g, onApprove, onBack, onClip, busy }) {
  const [open, setOpen] = useState(true)
  const [edit, setEdit] = useState({})
  const [rej, setRej] = useState({})
  const [back, setBack] = useState(null)
  const items = g.items.filter((r) => r.status === 'Menunggu').sort((a, b) => (a.cycle || 1) - (b.cycle || 1) || a.elNo - b.elNo || ['uk', 'fs', 'kp'].indexOf(a.col) - ['uk', 'fs', 'kp'].indexOf(b.col))
  const els = elementsOf(g.jobId)
  const lab = (r) => edit[r.id] || r.label
  const ng = items.filter((r) => lab(r) === 'NG').length
  const diff = items.filter((r) => ['OK', 'NG'].includes(r.ai) && lab(r) !== r.ai).length
  const nRej = items.filter((r) => rej[r.id]).length
  const vehs = [...new Set(items.map(vehOf))]
  const cycles = new Set(items.map((r) => `${vehOf(r)}|${r.cycle || 1}`)).size
  return (
    <section className="card rv-card">
      <div className="row between wrap gap">
        <button className="rv-head" onClick={() => setOpen(!open)} aria-expanded={open}>
          <Icon name="chevron" className={open ? '' : 'rot-90'} size={16} />
          <div><b>{title(g)} · {jobById(g.jobId).name}</b>
            <div className="muted xs">{vehs.join(', ')} · {cycles} siklus · {items.length} label · oleh {items[0]?.annotator}</div></div>
        </button>
        <div className="row gap-s wrap">
          {ng > 0 && <span className="st-pill bad">{ng} NG</span>}
          {diff > 0 && <span className="st-pill warn">{diff} beda dgn AI</span>}
          <button className="btn ghost" disabled={busy} onClick={() => setBack('')}>Kembalikan</button>
          <button className="btn success" disabled={busy} onClick={() => onApprove(g, edit, rej)}><Icon name="check" size={14} stroke={3} /> Setujui anotasi{nRej ? ` (${items.length - nRej} label)` : ''}</button>
        </div>
      </div>
      {back !== null && (
        <div className="rv-back mt-s">
          <input className="free" autoFocus placeholder="Alasan dikembalikan, mis. waktu elemen 3 belum pas" value={back} onChange={(e) => setBack(e.target.value)} />
          <button className="btn ghost sm" onClick={() => setBack(null)}>Batal</button>
          <button className="btn danger sm" onClick={() => { onBack(g, back); setBack(null) }}>Kembalikan ke annotator</button>
        </div>
      )}
      {open && (
        <div className="tbl-scroll mt-s">
          <table className="grid rv">
            <thead><tr><th>Siklus</th><th>Urutan kerja</th><th>Kategori</th><th>Label</th><th>Saran AI</th><th>Catatan</th><th>Klip</th><th>Tolak</th></tr></thead>
            <tbody>
              {items.map((r) => {
                const el = els.find((e) => e.no === r.elNo)
                const l = lab(r)
                const d = ['OK', 'NG'].includes(r.ai) && l !== r.ai
                return (
                  <tr key={r.id} className={`${d ? 'diffrow' : ''} ${rej[r.id] ? 'rejrow' : ''}`}>
                    <td className="xs">C{r.cycle || 1} · {vehOf(r)}</td>
                    <td><b>{r.elNo}. {el?.el}</b></td>
                    <td className="small">{CAT_NAME[r.col] || r.col}</td>
                    <td><button className={`rtag btnlike ${l === 'NG' ? 'ng' : 'ok'}`} title="Klik untuk ubah OK ↔ NG" onClick={() => setEdit((x) => ({ ...x, [r.id]: l === 'OK' ? 'NG' : 'OK' }))}>{l}</button>{edit[r.id] && edit[r.id] !== r.label && <span className="neq"> diubah</span>}</td>
                    <td><span className={`aichip ${r.ai === 'NG' ? 'ng' : r.ai === 'OK' ? 'ok' : 'manual'} out`}>{['OK', 'NG'].includes(r.ai) ? `AI · ${r.ai} ${Math.round(r.aiConf * 100)}%` : `AI ${r.ai}`}</span></td>
                    <td className="xs">{r.note || '-'}</td>
                    <td><button className="btn ghost xs" onClick={() => onClip(r)}><Icon name="play" size={11} /> {fmt(r.ts)}</button></td>
                    <td><input type="checkbox" checked={!!rej[r.id]} onChange={(e) => setRej((x) => ({ ...x, [r.id]: e.target.checked }))} aria-label="Tolak label ini" /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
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
