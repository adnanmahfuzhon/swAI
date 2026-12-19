import React, { useEffect, useRef, useState } from 'react'
import { Icon, AiChip, Confirm } from './ui.jsx'
import PhotoInput from './PhotoInput.jsx'
import { VideoPanel, frameAt } from './Evidence.jsx'
import { JOBS, OBSERVER, SHIFT, ORG, SW_COLS, M3_COLS, TEMUAN_3M, MONTH, YEAR, elementsOf, jobById } from './data.js'
import { obsKey, emptyObs, validatePart } from './obs.js'
import { videoDb, useVideoUrl, uid } from './store.js'

/** SWO Check Sheet (DEV) + panel evidence Video AI (A0 → A7). part: 'sw' | 'm3' */
export default function CheckSheet({ route, obs, updObs, go, notify, aiReady, queue }) {
  const { jobId, day, part = 'sw', readOnly } = route
  const key = obsKey(jobId, day)
  const job = jobById(jobId)
  const o = obs[key] || emptyObs(jobId, day)
  const set = (fn) => updObs(key, (x) => fn(x || emptyObs(jobId, day)))
  const els = elementsOf(jobId)
  const cols = part === 'sw' ? SW_COLS : M3_COLS
  const ready = aiReady(jobId)
  const url = useVideoUrl(o.video?.videoId)
  const evUrl = useVideoUrl(o.evidence?.videoId)
  const [errs, setErrs] = useState([])
  const [busy, setBusy] = useState('')
  const fileRef = useRef(null)
  const camRef = useRef(null)
  const pending = queue.find((q) => q.key === key)

  // Pra-isi Hasil dari usulan AI (observer tetap memutuskan final)
  useEffect(() => {
    if (part !== 'sw' || !o.ai || o.sw.aiPrefilled || readOnly) return
    set((x) => {
      const cells = { ...x.sw.cells }
      for (const [k, c] of Object.entries(x.ai.cells))
        if (!cells[k]?.res && c.ai !== 'MANUAL') cells[k] = { ...cells[k], res: c.ai, src: 'AI', detail: c.ai === 'NG' ? c.detail : '' }
      return { ...x, sw: { ...x.sw, cells, aiPrefilled: true } }
    })
  }, [o.ai]) // eslint-disable-line

  const cell = (elNo, col) => o[part].cells[`${elNo}|${col}`] || {}
  const setCell = (elNo, col, patch) => set((x) => {
    const k = `${elNo}|${col}`
    const prev = x[part].cells[k] || {}
    const next = { ...prev, ...patch }
    if ('res' in patch && part === 'sw') {
      const a = x.ai?.cells?.[k]
      next.src = a ? (a.ai === patch.res ? 'AI' : 'AI_OVERRIDDEN') : 'MANUAL'
      if (patch.res !== 'NG') { next.detail = ''; next.photo = null }
      else if (!prev.detail && a?.ai === 'NG') next.detail = a.detail
    }
    if ('res' in patch && part === 'm3' && patch.res !== 'NG') { next.temuan = ''; next.photo = null }
    return { ...x, [part]: { ...x[part], cells: { ...x[part].cells, [k]: next }, saved: false } }
  })

  async function fromVideo(elNo, col) {
    const a = o.ai?.cells?.[`${elNo}|${col}`]
    setBusy(`${elNo}|${col}`)
    try {
      const img = await frameAt(o.video, url, a ? (a.ts + a.te) / 2 : 1)
      setCell(elNo, col, { photo: img, photoSrc: 'video' })
      notify('Frame bukti diambil dari video')
    } catch (e) { notify(e.message, 'warn') }
    setBusy('')
  }

  async function pickEvidence(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!/^video\//.test(f.type) && !/\.(mp4|mov|webm)$/i.test(f.name)) return notify('Format harus MP4 / MOV', 'warn')
    if (f.size > 100e6) return notify('Maks 100 MB (VA-04)', 'warn')
    const id = uid()
    await videoDb.put(id, f)
    set((x) => ({ ...x, evidence: { videoId: id, name: f.name } }))
    notify('Evidence video tersimpan')
  }

  function save() {
    if (!o.model) return notify('Pilih model kendaraan dulu', 'warn')
    const e = validatePart(o, part)
    setErrs(e)
    if (e.length) return notify(`${e.length} isian belum lengkap – lihat daftar di bawah`, 'warn')
    set((x) => ({ ...x, [part]: { ...x[part], saved: true } }))
    notify(`Check sheet ${part === 'sw' ? 'Standarize Work' : '3M'} tersimpan`)
    go('jadwal', { detail: { jobId, day } })
  }

  const ngRow = (elNo) => cols.some((c) => cell(elNo, c.key).res === 'NG')
  const dateTxt = `${MONTH}/${day}/${YEAR}`

  return (
    <main className="page">
      <div className="crumbs mb"><button className="link" onClick={() => go('jadwal', { detail: { jobId, day } })}>Jadwal</button><i>/</i><span>Detail SWO</span><i>/</i><b>{part === 'sw' ? 'SWO Check Sheet · Standarize Work' : 'SWO Check Sheet · 3M'}</b></div>
      <section className="card cs-head">
        <div className="cs-form">
          <label className="fld">Job / Pos<input disabled value={`${job.name} · ${job.pos}`} /></label>
          <label className="fld">Pilih model kendaraan
            <select value={o.model} disabled={readOnly || !!o.video} onChange={(e) => set((x) => ({ ...x, model: e.target.value }))}>
              <option value="">Pilih model</option>{['Veloz', 'Yaris', 'Avanza', 'New Yaris'].map((m) => <option key={m}>{m}</option>)}
            </select></label>
          <label className="fld">Observee<input disabled value={job.observee} /></label>
          <label className="fld">Observer<input disabled value={OBSERVER.name} /></label>
          <div className="cs-3">
            <label className="fld">Tanggal pengecekan<input disabled value={dateTxt} /></label>
            <label className="fld">Shift<input disabled value={SHIFT} /></label>
            <label className="fld">Line<input disabled value={ORG.line} /></label>
          </div>
          <div className="row gap-s"><button className="btn primary sm" onClick={() => notify(`TSKK ${job.name} (${job.eis}) – dokumen dari Qualias`, 'info')}><Icon name="file" size={13} /> Buka TSKK</button>
            <button className="btn primary sm" onClick={() => notify(`TSK ${job.name} (${job.eis}) – dokumen dari Qualias`, 'info')}><Icon name="file" size={13} /> Buka TSK</button></div>
        </div>

        <div className="ev-card">
          <div className="row between"><span className="lbl-caps">Evidance video observasi</span>
            {o.ai && <span className="pill-green"><Icon name="sparkle" size={11} /> Analisa AI selesai</span>}
            {pending && !o.ai && <span className="pill-warn"><Icon name="wifioff" size={11} /> Menunggu upload</span>}
          </div>
          {o.video ? (
            <>
              <VideoPanel video={o.video} ai={o.ai} jobId={jobId} />
              {pending && !o.ai && <button className="btn primary block mt-s" onClick={() => go('video', { jobId, day, key, resume: pending.id })}><Icon name="upload" size={14} /> Upload &amp; analisa sekarang</button>}
              {!readOnly && part === 'sw' && <button className="link small mt-s" onClick={() => { if (window.confirm('Rekam ulang? Hasil analisa AI dan isian yang dipra-isi AI akan diganti.')) go('video', { jobId, day, key }) }}>Rekam ulang video AI</button>}
            </>
          ) : o.evidence ? (
            <div className="vpanel"><video className="vp-player" src={evUrl || undefined} controls playsInline /><div className="muted xs">{o.evidence.name}</div>
              {!readOnly && <button className="link small" onClick={() => set((x) => ({ ...x, evidence: null }))}>Hapus evidence</button>}</div>
          ) : (
            <>
              <div className="ev-empty"><Icon name="video" size={26} /><span>Belum ada evidence video</span></div>
              {!readOnly && part === 'sw' && (ready.ok ? (
                <>
                  <button className="btn primary block ai-btn" onClick={() => (o.model ? go('video', { jobId, day, key }) : notify('Pilih model kendaraan dulu', 'warn'))}>
                    <Icon name="sparkle" size={16} /> Rekam dengan Video AI</button>
                  <div className="ok-note"><Icon name="check" size={12} stroke={3} /> Posisi kamera tersedia · model AI aktif ({ready.model.version})</div>
                </>
              ) : (
                <div className="muted xs mt-s">Video AI belum tersedia untuk job ini: {ready.pos.length ? '' : 'belum ada posisi kamera Active'}{!ready.pos.length && !ready.model ? ' & ' : ''}{ready.model ? '' : 'model AI belum dilatih'} (Training AI).</div>
              ))}
              {!readOnly && (
                <div className="row gap-s mt-s">
                  <button className="btn ghost sm grow" onClick={() => fileRef.current.click()}><Icon name="upload" size={13} /> Pilih file video</button>
                  <button className="btn ghost sm grow" onClick={() => camRef.current.click()}><Icon name="camera" size={13} /> Kamera</button>
                  <input ref={fileRef} type="file" accept="video/*" hidden onChange={pickEvidence} />
                  <input ref={camRef} type="file" accept="video/*" capture="environment" hidden onChange={pickEvidence} />
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <section className="card mt">
        <div className="row between"><b className="tbl-title"><span className="bar" /> TABEL POINT CHECK <span className="muted small">(Menampilkan {els.length} dari {els.length} Baris)</span></b>
          {readOnly && <span className="chip-grey">Hanya lihat – sudah Actual</span>}</div>
        <div className="pc-wrap">
          <table className="pc">
            <thead>
              <tr><th rowSpan={4} className="no">No</th><th colSpan={cols.length * 3}>Point Check</th></tr>
              <tr>{cols.map((c) => <th key={c.key} colSpan={3} className="grp">{c.label}</th>)}</tr>
              <tr>{cols.map((c) => (
                <th key={c.key} colSpan={3} className="grp body">
                  <span>Body No.</span>
                  <input placeholder="No. Body" disabled={readOnly} value={o[part].body?.[c.key] || ''} onChange={(e) => set((x) => ({ ...x, [part]: { ...x[part], body: { ...x[part].body, [c.key]: e.target.value } } }))} />
                </th>))}</tr>
              <tr>{cols.map((c) => (
                <React.Fragment key={c.key}><th className="h">Hasil</th><th>{part === 'sw' ? 'Urutan Kerja / FS / Key Point' : 'Elemen kerja / Temuan'}</th><th className="h">Bukti Foto</th></React.Fragment>))}</tr>
            </thead>
            <tbody>
              {els.map((e) => (
                <tr key={e.no} className={ngRow(e.no) ? 'ngrow' : ''}>
                  <td className="no">{e.no}</td>
                  {cols.map((c) => {
                    const v = cell(e.no, c.key)
                    const a = part === 'sw' ? o.ai?.cells?.[`${e.no}|${c.key}`] : null
                    return (
                      <React.Fragment key={c.key}>
                        <td className="hasil">
                          {readOnly ? <span className={`rtag ${v.res === 'NG' ? 'ng' : v.res ? 'ok' : 'empty'}`}>{v.res || '-'}</span>
                            : <Confirm value={v.res} onChange={(res) => setCell(e.no, c.key, { res })} size="sm" />}
                          <AiChip cell={a} small />
                          {v.src === 'AI_OVERRIDDEN' && <span className="ovr">diubah observer</span>}
                        </td>
                        <td className="el">
                          <div>{e.el}</div>
                          {v.res === 'NG' && part === 'sw' && <input className="ng-in" disabled={readOnly} placeholder="Detail NG (wajib)" value={v.detail || ''} onChange={(ev) => setCell(e.no, c.key, { detail: ev.target.value })} />}
                          {v.res === 'NG' && part === 'm3' && (
                            <select className="ng-in" disabled={readOnly} value={v.temuan || ''} onChange={(ev) => setCell(e.no, c.key, { temuan: ev.target.value })}>
                              <option value="">Pilih temuan {c.short}</option>{TEMUAN_3M[c.key].map((t) => <option key={t}>{t}</option>)}
                            </select>)}
                        </td>
                        <td className="foto">
                          {v.res === 'NG' ? (
                            <div className="col-c">
                              {readOnly ? (v.photo ? <img className="thumb" src={v.photo} alt="Bukti" /> : '-') : <PhotoInput value={v.photo} onChange={(ph) => setCell(e.no, c.key, { photo: ph, photoSrc: 'upload' })} label="Upload" small />}
                              {!readOnly && !v.photo && o.video && part === 'sw' && <button className="link small" disabled={busy === `${e.no}|${c.key}`} onClick={() => fromVideo(e.no, c.key)}><Icon name="camera" size={12} /> {busy === `${e.no}|${c.key}` ? 'Mengambil…' : 'Dari video'}</button>}
                            </div>
                          ) : <span className="muted">-</span>}
                        </td>
                      </React.Fragment>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {errs.length > 0 && <ul className="errs">{errs.slice(0, 8).map((x) => <li key={x}>{x}</li>)}{errs.length > 8 && <li>… dan {errs.length - 8} lainnya</li>}</ul>}
      </section>

      <footer className="card foot mt">
        <span className="small"><Icon name="info" size={14} className="txt-ok" /> Pastikan seluruh temuan NG telah diverifikasi dengan bukti foto dan tindakan perbaikan langsung.</span>
        <span className="grow" />
        <button className="btn ghost" onClick={() => go('jadwal', { detail: { jobId, day } })}>Kembali</button>
        {!readOnly && <button className="btn success" onClick={save}><Icon name="check" size={14} stroke={3} /> Simpan SW Observasi Checksheet</button>}
      </footer>
    </main>
  )
}
