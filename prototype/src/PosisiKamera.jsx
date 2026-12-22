import React, { useEffect, useRef, useState } from 'react'
import { CamView } from './cam.jsx'
import { Icon, PageBar, Modal } from './ui.jsx'
import { JOBS, ORG, MODELS, jobById } from './data.js'
import { refImageFor, signature, matchScore, loadImage } from './sim.js'
import { compressImage, fileToDataUrl, uid } from './store.js'

const refOf = (p) => p.ref?.img || refImageFor(p.ref?.variant || 0)

/** C1 – Master Posisi Kamera */
export function PosisiList({ positions, setPositions, aiModels, go, notify }) {
  const [job, setJob] = useState('Semua')
  const [test, setTest] = useState(null)
  const rows = positions.filter((p) => job === 'Semua' || p.jobId === job)
  function setStatus(p, status) {
    setPositions((ps) => ps.map((x) => (x.id === p.id ? { ...x, status } : x)))
    notify(`Posisi "${p.name}" ${status === 'Active' ? 'diaktifkan' : 'dinonaktifkan'}`)
  }
  function del(p) {
    if (!window.confirm(`Hapus posisi "${p.name}"?`)) return
    setPositions((ps) => ps.filter((x) => x.id !== p.id))
    notify('Posisi dihapus')
  }
  return (
    <main className="page">
      <PageBar crumbs={['SW Schedule', 'Training AI', 'Master Posisi Kamera']} title="Master Posisi Kamera" chip="Admin" />
      <div className="card row gap wrap mt filters">
        <label className="fld">Divisi<select disabled><option>{ORG.divisi}</option></select></label>
        <label className="fld">Departemen<select disabled><option>{ORG.dept}</option></select></label>
        <label className="fld">Section<select disabled><option>{ORG.section}</option></select></label>
        <label className="fld">Line<select disabled><option>{ORG.line}</option></select></label>
        <label className="fld">Job / Pos<select value={job} onChange={(e) => setJob(e.target.value)}><option value="Semua">Semua</option>{JOBS.map((j) => <option key={j.id} value={j.id}>{j.name} · {j.pos}</option>)}</select></label>
        <span className="grow" />
        <button className="btn primary" onClick={() => go('posisi-form', {})}><Icon name="plus" size={14} /> Tambah Posisi</button>
      </div>
      <div className="card mt-s tbl-scroll">
        <table className="grid">
          <thead><tr><th>No</th><th>Line</th><th>Job / Pos</th><th>Model</th><th>Posisi · zona pos</th><th>Foto referensi</th><th>Marker QR</th><th>Min. cocok</th><th>Dipakai</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {rows.map((p, i) => {
              const j = jobById(p.jobId)
              return (
                <tr key={p.id}>
                  <td>{i + 1}</td><td className="small">{ORG.lineCode}</td><td><b>{j.name}</b><div className="muted xs">{j.pos}{aiModels[p.jobId] ? ' · model AI aktif' : ' · belum ada model AI'}</div></td><td>{p.model}</td>
                  <td><b>{p.name}</b><div className="muted xs">{p.zone}</div></td>
                  <td><img className="thumb" src={refOf(p)} alt="Foto referensi" /></td>
                  <td className="small"><Icon name="qr" size={13} /> {p.qr}</td><td>{p.minMatch}%</td><td>{p.used || 0}×</td>
                  <td><span className={`st-pill ${p.status === 'Active' ? 'ok' : p.status === 'Draft' ? 'warn' : 'grey'}`}>{p.status}</span></td>
                  <td>
                    <span className="row gap-s">
                      <button className="icon-btn sm" title="Edit" onClick={() => go('posisi-form', { id: p.id })}><Icon name="edit" size={15} /></button>
                      <button className="icon-btn sm" title="Uji dengan kamera" onClick={() => setTest(p)}><Icon name="camera" size={15} /></button>
                      {p.status === 'Active' ? <button className="btn ghost xs" onClick={() => setStatus(p, 'Nonaktif')}>Nonaktifkan</button>
                        : p.status === 'Nonaktif' ? <button className="btn ghost xs" onClick={() => setStatus(p, 'Active')}>Aktifkan</button> : null}
                      {!p.used && p.status !== 'Active' && <button className="icon-btn sm danger" title="Hapus" onClick={() => del(p)}><Icon name="trash" size={15} /></button>}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="muted small mt-s">Posisi yang sudah dipakai tidak bisa dihapus, hanya dinonaktifkan. Tombol "Rekam dengan Video AI" hanya muncul untuk job yang punya posisi Active dan model AI aktif.</div>
      {test && <TestModal pos={test} onClose={() => setTest(null)} onPass={() => { setPositions((ps) => ps.map((x) => (x.id === test.id ? { ...x, tested: true } : x))); notify('Uji posisi lulus') }} />}
    </main>
  )
}

/** C2 – Create / Edit Posisi Kamera */
export function PosisiForm({ route, positions, setPositions, go, notify }) {
  const exist = positions.find((p) => p.id === route.id)
  const [d, setD] = useState(() => exist ? { ...exist } : {
    id: uid(), jobId: 'J09', model: 'All Model', name: '', side: 'Kiri', zone: '', qr: '', qrPlaced: false, minMatch: 85, used: 0, status: 'Draft',
    dist: 2, height: 1.6, mount: 'Tripod di walkway', orient: 'Landscape', box: null, ref: { variant: positions.length % 4 }, tested: false, photoReal: false,
  })
  const [foto, setFoto] = useState(false)
  const [test, setTest] = useState(false)
  const [drawZone, setDrawZone] = useState(false)
  const [drag, setDrag] = useState(null)
  const fRef = useRef(null)
  const set = (patch) => setD((x) => ({ ...x, ...patch, tested: 'ref' in patch || 'box' in patch || 'minMatch' in patch ? false : x.tested }))
  const job = jobById(d.jobId)
  useEffect(() => {
    if (exist) return
    const n = positions.filter((p) => p.jobId === d.jobId).length + 1
    setD((x) => ({ ...x, qr: `QR-${ORG.lineCode}-P${job.pos.replace(/\D/g, '')}-${String(n).padStart(2, '0')}`, zone: x.zone || `${job.pos} – dari garis awal pos sampai garis akhir pos` }))
  }, [d.jobId]) // eslint-disable-line

  const hasPhoto = !!(d.ref?.img || d.photoReal || exist)
  const steps = [
    { n: 1, label: 'Info job & zona pos', ok: !!(d.name && d.zone) },
    { n: 2, label: 'Cetak & tempel QR', ok: !!d.qrPlaced || !!exist?.tested },
    { n: 3, label: 'Foto referensi & mapping', ok: hasPhoto && !!d.box },
    { n: 4, label: 'Uji & aktifkan', ok: !!d.tested },
  ]
  const canActivate = steps.every((s) => s.ok)

  function save(activate) {
    if (!d.name.trim()) return notify('Nama posisi wajib diisi', 'warn')
    if (activate && !canActivate) return notify('Lengkapi 4 langkah sebelum mengaktifkan', 'warn')
    const rec = { ...d, status: activate ? 'Active' : d.status === 'Active' && canActivate ? 'Active' : d.status === 'Nonaktif' ? 'Nonaktif' : 'Draft' }
    setPositions((ps) => (exist ? ps.map((p) => (p.id === d.id ? rec : p)) : [...ps, rec]))
    notify(activate ? `Posisi "${d.name}" aktif – Video AI tersedia untuk ${job.name}` : 'Posisi disimpan')
    go('posisi')
  }

  function printQR(sticker) {
    const w = window.open('', '_blank', 'width=420,height=520')
    if (!w) return notify('Pop-up diblokir browser', 'warn')
    const cells = Array.from({ length: 21 * 21 }, (_, i) => { const x = i % 21, y = Math.floor(i / 21); const fin = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13); const on = fin ? (x % 6 === 0 || y % 6 === 0 || (x % 21 > 1 && x % 21 < 5 && y % 21 > 1 && y % 21 < 5) || (x > 15 && x < 19 && y > 1 && y < 5) || (x > 1 && x < 5 && y > 15 && y < 19) || x === 20 || y === 20 || x === 14 || y === 14) : ((x * 7 + y * 13 + d.qr.length) % 3 === 0); return on ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : '' }).join('')
    w.document.write(`<html><body style="font-family:sans-serif;text-align:center;padding:24px">${sticker ? `<h2>POSISI OBSERVER</h2><h3>${d.name} · ${job.pos}</h3><p>Berdiri di sini saat Rekam Video AI. Jangan masuk jalur conveyor.</p>` : `<svg viewBox="0 0 21 21" width="240" height="240" shape-rendering="crispEdges">${cells}</svg><h2>${d.qr}</h2><p>${job.name} · ${job.pos} · ${d.name}</p>`}<script>setTimeout(()=>print(),300)</script></body></html>`)
    w.document.close()
  }

  async function upload(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!/^image\//.test(f.type)) return notify('Format harus JPG/PNG', 'warn')
    set({ ref: { ...d.ref, img: await compressImage(await fileToDataUrl(f)) }, photoReal: true })
  }

  const zoneEvt = {
    onPointerDown: (e) => { if (!drawZone) return; const r = e.currentTarget.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; setDrag({ r, x0: x, y0: y, x1: x, y1: y }) },
    onPointerMove: (e) => drag && setDrag((g) => ({ ...g, x1: (e.clientX - g.r.left) / g.r.width, y1: (e.clientY - g.r.top) / g.r.height })),
    onPointerUp: () => {
      if (!drag) return
      const b = { x: Math.round(Math.min(drag.x0, drag.x1) * 100), y: Math.round(Math.min(drag.y0, drag.y1) * 100), w: Math.round(Math.abs(drag.x1 - drag.x0) * 100), h: Math.round(Math.abs(drag.y1 - drag.y0) * 100) }
      setDrag(null)
      if (b.w > 10 && b.h > 10) { set({ box: b }); setDrawZone(false) }
    },
  }
  const box = drag ? { x: Math.min(drag.x0, drag.x1) * 100, y: Math.min(drag.y0, drag.y1) * 100, w: Math.abs(drag.x1 - drag.x0) * 100, h: Math.abs(drag.y1 - drag.y0) * 100 } : d.box

  return (
    <main className="page">
      <PageBar crumbs={['Master Posisi Kamera', exist ? 'Edit Posisi' : 'Create Posisi']} title={exist ? 'Edit Posisi Kamera' : 'Create Posisi Kamera'} chip={`Status: ${d.status}`}
        right={<div className="stepper">{steps.map((s, i) => <React.Fragment key={s.n}>{i > 0 && <span className={`st-line ${s.ok ? 'on' : ''}`} />}<span className={`st ${s.ok ? 'done' : ''}`}><span className="st-dot">{s.ok ? <Icon name="check" size={13} stroke={3} /> : s.n}</span>{s.label}</span></React.Fragment>)}</div>} />

      <section className="card mt">
        <h3 className="sec-t"><span className="num">1</span> Info job &amp; zona pos</h3>
        <div className="form-grid">
          <label className="fld">Job / Pos<select value={d.jobId} disabled={!!exist?.used} onChange={(e) => set({ jobId: e.target.value })}>{JOBS.map((j) => <option key={j.id} value={j.id}>{j.name} · {j.pos}</option>)}</select></label>
          <label className="fld">Model<select value={d.model} onChange={(e) => set({ model: e.target.value })}>{['All Model', ...MODELS, 'Veloz & Avanza'].map((m) => <option key={m}>{m}</option>)}</select></label>
          <label className="fld">Nama posisi<input value={d.name} placeholder="mis. Walkway kiri" onChange={(e) => set({ name: e.target.value })} /></label>
          <label className="fld">Sisi conveyor<span className="seg">{['Kiri', 'Kanan'].map((s) => <button key={s} className={d.side === s ? 'on' : ''} onClick={() => set({ side: s })}>{s}</button>)}</span></label>
          <label className="fld span2">Zona pos<input value={d.zone} onChange={(e) => set({ zone: e.target.value })} /></label>
        </div>
      </section>

      <section className="card mt-s">
        <h3 className="sec-t"><span className="num">2</span> Cetak &amp; tempel QR</h3>
        <div className="row gap wrap">
          <label className="fld">QR ID (otomatis)<input readOnly value={d.qr} /></label>
          <button className="btn ghost" onClick={() => printQR(false)}><Icon name="qr" size={14} /> Cetak QR</button>
          <button className="btn ghost" onClick={() => printQR(true)}><Icon name="file" size={14} /> Cetak Stiker Lantai</button>
          <label className="row gap-s"><input type="checkbox" checked={!!d.qrPlaced} onChange={(e) => set({ qrPlaced: e.target.checked })} /> QR sudah ditempel di tiang pos &amp; stiker di lantai walkway</label>
        </div>
      </section>

      <section className="card mt-s">
        <h3 className="sec-t"><span className="num">3</span> Foto referensi &amp; mapping</h3>
        <div className="ref-grid">
          <div>
            <div className={`ref-photo ${drawZone ? 'drawing' : ''}`} {...zoneEvt}>
              <img src={refOf(d)} alt="Foto referensi" draggable={false} />
              {box && <div className="zone" style={{ left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%` }}><span className="zone-tag ok">Zona pos</span><span className="pos-tag l">Awal pos</span><span className="pos-tag r">Akhir pos</span></div>}
              {!hasPhoto && <span className="pill-dark ref-note">Contoh – ambil foto asli dari tablet</span>}
            </div>
            <div className="row gap-s wrap mt-s">
              <button className="btn primary sm" onClick={() => setFoto(true)}><Icon name="camera" size={13} /> Ambil dari Tablet</button>
              <button className="btn ghost sm" onClick={() => fRef.current.click()}><Icon name="upload" size={13} /> Upload Foto</button>
              <button className={`btn sm ${drawZone ? 'primary' : 'outline'}`} onClick={() => setDrawZone(!drawZone)}><Icon name="box" size={13} /> Tandai Zona Pos (awal–akhir)</button>
              <input ref={fRef} type="file" accept="image/*" hidden onChange={upload} />
            </div>
            {drawZone && <div className="muted xs mt-s">Seret di atas foto dari garis awal pos sampai garis akhir pos.</div>}
          </div>
          <div>
            <b className="small">Syarat foto</b>
            <ul className="checks">
              <li className={hasPhoto ? 'ok' : 'bad'}><Icon name={hasPhoto ? 'check' : 'x'} size={13} stroke={3} /> Foto diambil dari posisi observer</li>
              <li className={d.box ? 'ok' : 'bad'}><Icon name={d.box ? 'check' : 'x'} size={13} stroke={3} /> Zona pos ditandai (awal – akhir pos)</li>
              <li className="ok"><Icon name="check" size={13} stroke={3} /> Landscape (sudut kamera bebas, asal sama dengan foto referensi)</li>
              <li className={d.qrPlaced ? 'ok' : 'bad'}><Icon name={d.qrPlaced ? 'check' : 'x'} size={13} stroke={3} /> QR tiang pos terlihat</li>
            </ul>
            <b className="small mt db">Pengaturan kamera</b>
            <div className="form-grid two">
              <label className="fld">Jarak ke body (m)<input type="number" step="0.1" value={d.dist} onChange={(e) => set({ dist: Number(e.target.value) })} /></label>
              <label className="fld">Tinggi kamera (m)<input type="number" step="0.1" value={d.height} onChange={(e) => set({ height: Number(e.target.value) })} /></label>
              <label className="fld">Pemasangan<select value={d.mount} onChange={(e) => set({ mount: e.target.value })}>{['Tripod di walkway', 'Clamp di tiang', 'Dipegang'].map((m) => <option key={m}>{m}</option>)}</select></label>
              <label className="fld">Orientasi<select value={d.orient} onChange={(e) => set({ orient: e.target.value })}><option>Landscape</option></select></label>
              <label className="fld">Minimal kecocokan (%)<input type="number" min={60} max={99} value={d.minMatch} onChange={(e) => set({ minMatch: Math.max(60, Math.min(99, Number(e.target.value))) })} /></label>
              <label className="fld">Durasi rekam minimal<input readOnly value="5 cycle" /></label>
            </div>
          </div>
        </div>
      </section>

      <section className="card mt-s">
        <h3 className="sec-t"><span className="num">4</span> Uji posisi &amp; aktifkan</h3>
        <div className="row gap wrap">
          <button className="btn primary" disabled={!d.box} onClick={() => setTest(true)}><Icon name="camera" size={14} /> Uji dengan Kamera Tablet</button>
          {d.tested ? <span className="txt-ok"><Icon name="check" size={14} stroke={3} /> Uji lulus</span> : <span className="muted small">Berdiri di posisi observer, kecocokan harus ≥ {d.minMatch}%.</span>}
        </div>
      </section>

      <footer className="card foot mt">
        <span className="muted small">{canActivate ? 'Semua langkah selesai – posisi siap diaktifkan.' : `Langkah belum selesai: ${steps.filter((s) => !s.ok).map((s) => s.n).join(', ')}`}</span>
        <span className="grow" />
        <button className="btn ghost" onClick={() => go('posisi')}>Close</button>
        <button className="btn outline" onClick={() => save(false)}>Save</button>
        {d.status !== 'Active' && <button className="btn success" disabled={!canActivate} onClick={() => save(true)}>Save &amp; Aktifkan</button>}
      </footer>

      {foto && <FotoModal pos={d} job={job} onClose={() => setFoto(false)} onUse={(img) => { set({ ref: { ...d.ref, img }, photoReal: true }); setFoto(false); notify('Foto referensi dipakai') }} />}
      {test && <TestModal pos={d} onClose={() => setTest(false)} onPass={() => { setD((x) => ({ ...x, tested: true })); notify('Uji posisi lulus') }} />}
    </main>
  )
}

/** C3 – Ambil Foto Referensi dari tablet */
export function FotoModal({ pos, job, onClose, onUse }) {
  const cam = useRef(null)
  const [shots, setShots] = useState([])
  const [pick, setPick] = useState(0)
  const [light, setLight] = useState(0)
  const land = window.innerWidth >= window.innerHeight
  useEffect(() => {
    const id = setInterval(() => { const s = cam.current?.source() && signature(cam.current.source()); if (s) setLight(s.reduce((a, b) => a + b, 0) / s.length) }, 500)
    return () => clearInterval(id)
  }, [])
  const chips = [['Landscape', land], ['Cahaya', light > 60 && light < 235], ['Conveyor bergerak', true]]
  return (
    <Modal onClose={onClose} wide>
      <div className="m-head"><h2>Ambil Foto Referensi · {job.pos} · {pos.name || 'posisi baru'}</h2><button className="icon-btn" onClick={onClose} aria-label="Tutup"><Icon name="x" /></button></div>
      <div className="m-body foto-grid">
        <div className="stage small-stage">
          <CamView ref={cam} variant={pos.ref?.variant || 0} className="stage-cam">
            {pos.box && <div className="zone" style={{ left: `${pos.box.x}%`, top: `${pos.box.y}%`, width: `${pos.box.w}%`, height: `${pos.box.h}%` }}><span className="zone-tag ok">Zona pos</span></div>}
          </CamView>
          <div className="stage-top">{chips.map(([l, ok]) => <span key={l} className={`pill-st ${ok ? 'ok' : 'bad'}`}><Icon name={ok ? 'check' : 'warn'} size={12} /> {l}</span>)}</div>
          <div className="stage-bot"><span className="pill-st ok"><Icon name="qr" size={12} /> {pos.qr} terbaca</span></div>
        </div>
        <div>
          <b className="small">Petunjuk</b>
          <ol className="small tips-list">
            <li>Berdiri di stiker lantai posisi observer.</li><li>Pegang tablet landscape setinggi dada (boleh sedikit miring, asal sama dengan foto referensi).</li>
            <li>Pastikan zona pos dari awal sampai akhir pos masuk bingkai.</li><li>QR di tiang pos harus terlihat.</li><li>Ambil 2–3 foto saat ada body mobil di pos.</li>
          </ol>
          <b className="small">Hasil foto</b>
          <div className="row gap-s wrap">{shots.map((s, i) => <button key={i} className={`shot ${i === pick ? 'on' : ''}`} onClick={() => setPick(i)}><img src={s} alt={`Foto ${i + 1}`} /></button>)}{!shots.length && <span className="muted xs">Belum ada foto</span>}</div>
          <div className="banner warn mt-s"><Icon name="warn" size={14} /> Jangan masuk jalur conveyor saat mengambil foto.</div>
        </div>
      </div>
      <div className="m-foot">
        <button className="btn ghost" onClick={onClose}>Batal</button><span className="grow" />
        <button className="btn outline" onClick={() => { const s = cam.current?.snapshot(); if (s) { setShots((x) => [...x.slice(-2), s]); setPick(Math.min(shots.length, 2)) } }}><Icon name="camera" size={14} /> Ambil Foto</button>
        <button className="btn primary" disabled={!shots.length} onClick={() => onUse(shots[pick])}>Pakai Foto Ini</button>
      </div>
    </Modal>
  )
}

/** Uji posisi: kecocokan kamera sekarang vs foto referensi */
function TestModal({ pos, onClose, onPass }) {
  const cam = useRef(null)
  const ref = useRef(null)
  const [m, setM] = useState(0)
  const [best, setBest] = useState(0)
  useEffect(() => { loadImage(refOf(pos)).then((i) => { ref.current = signature(i) }) }, [pos])
  useEffect(() => {
    const id = setInterval(() => {
      const src = cam.current?.source()
      if (!src || !ref.current) return
      const v = matchScore(signature(src), ref.current)
      setM(v); setBest((b) => Math.max(b, v))
    }, 400)
    return () => clearInterval(id)
  }, [])
  const ok = best >= pos.minMatch
  return (
    <Modal onClose={onClose} wide>
      <div className="m-head"><h2>Uji posisi · {pos.name}</h2><button className="icon-btn" onClick={onClose} aria-label="Tutup"><Icon name="x" /></button></div>
      <div className="m-body">
        <div className="stage small-stage">
          <CamView ref={cam} variant={pos.ref?.variant || 0} className="stage-cam">
            <img className="refghost" src={refOf(pos)} alt="" />
            {pos.box && <div className="zone" style={{ left: `${pos.box.x}%`, top: `${pos.box.y}%`, width: `${pos.box.w}%`, height: `${pos.box.h}%` }} />}
          </CamView>
          <div className="stage-top"><span className="grow" /><span className={`pill-st ${m >= pos.minMatch ? 'ok' : 'bad'}`}>Kecocokan {m}%</span></div>
        </div>
        <div className="row between mt-s"><span>Batas minimal {pos.minMatch}% · tertinggi {best}%</span>{ok ? <b className="txt-ok">Lulus</b> : <span className="muted small">Arahkan kamera seperti foto referensi…</span>}</div>
      </div>
      <div className="m-foot"><span className="grow" /><button className="btn ghost" onClick={onClose}>Tutup</button><button className="btn success" disabled={!ok} onClick={() => { onPass(); onClose() }}>Tandai Lulus</button></div>
    </Modal>
  )
}
