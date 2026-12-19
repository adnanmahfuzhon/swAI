import React, { useState } from 'react'
import Overlay from './Overlay.jsx'
import { compressImage, fileToDataUrl } from './store.js'
import { JOBS } from './data.js'

/** Master Area Kerja Job (BARU, D-3): panduan posisi kamera per job / pos conveyor. */
export default function MasterArea({ jobs, setJobs, onBack }) {
  const [id, setId] = useState(jobs[0].id)
  const job = jobs.find((j) => j.id === id)
  const upd = (patch) => setJobs((js) => js.map((j) => (j.id === id ? { ...j, ...patch } : j)))
  const updA = (patch) => upd({ area: { ...job.area, ...patch } })
  const slider = (key, label, min, max) => (
    <label className="sl">
      <span>{label}</span>
      <input type="range" min={min} max={max} value={job.area[key]} onChange={(e) => updA({ [key]: +e.target.value })} />
      <b>{job.area[key]}%</b>
    </label>
  )
  return (
    <div className="screen">
      <div className="page-head">
        <button className="btn ghost" onClick={onBack}>← Kembali</button>
        <div className="page-title">Master Checksheet › Area Kerja Job <span className="tag-new">BARU · Video AI</span></div>
        <div className="head-actions"><span className="muted small">Perubahan tersimpan otomatis di browser ini</span></div>
      </div>
      <div className="master-grid">
        <div className="card job-list">
          {jobs.map((j) => (
            <button key={j.id} className={`job-item ${j.id === id ? 'on' : ''}`} onClick={() => setId(j.id)}>
              <b>{j.name}</b><span className="muted small">{j.pos} · conveyor {j.area.conveyor === 'L2R' ? 'kiri→kanan' : 'kanan→kiri'} · sisi {j.area.side}</span>
            </button>
          ))}
        </div>
        <div className="card">
          <div className="preview">
            <div className="preview-bg" />
            {job.refImg && <img className="ref-ghost" src={job.refImg} alt="" />}
            <Overlay job={job} />
          </div>
          <p className="muted small">Pratinjau overlay seperti yang dilihat observer di kamera tablet. Area rekam per <b>pos conveyor</b>, bukan per item check.</p>
        </div>
        <div className="card form">
          <label>Pos<input value={job.pos} onChange={(e) => upd({ pos: e.target.value })} /></label>
          <label>Arah conveyor
            <select value={job.area.conveyor} onChange={(e) => updA({ conveyor: e.target.value })}>
              <option value="L2R">Kiri → Kanan</option><option value="R2L">Kanan → Kiri</option>
            </select>
          </label>
          <label>Sisi operator
            <select value={job.area.side} onChange={(e) => updA({ side: e.target.value })}>
              <option value="LH">LH</option><option value="RH">RH</option>
            </select>
          </label>
          {slider('x', 'Kotak X', 0, 60)}
          {slider('y', 'Kotak Y', 0, 40)}
          {slider('w', 'Lebar', 30, 90)}
          {slider('h', 'Tinggi', 30, 70)}
          <label>Catatan posisi kamera<textarea rows={3} value={job.note} onChange={(e) => upd({ note: e.target.value })} /></label>
          <label>Gambar referensi area (opsional)
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={async (e) => {
              const f = e.target.files?.[0]; e.target.value = ''
              if (f) upd({ refImg: await compressImage(await fileToDataUrl(f), 960) })
            }} />
          </label>
          {job.refImg && <button className="btn ghost sm" onClick={() => upd({ refImg: null })}>Hapus gambar referensi</button>}
          <span className="muted small">Gambar tampil samar di belakang overlay kamera sebagai acuan posisi.</span>
          <button className="btn ghost sm" onClick={() => setJobs((js) => js.map((j) => (j.id === id ? JOBS.find((x) => x.id === id) : j)))}>Kembalikan ke default</button>
        </div>
      </div>
    </div>
  )
}
