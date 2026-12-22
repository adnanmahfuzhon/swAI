import React, { useEffect, useRef, useState } from 'react'
import { Icon, Modal } from './ui.jsx'
import { MIN_CYCLES } from './data.js'

const Ok = () => <span className="tm-okng"><b className="ok">OK</b><b>NG</b></span>
const Ng = () => <span className="tm-okng"><b>OK</b><b className="ng">NG</b></span>

const STEPS = [
  { icon: 'plus', title: 'Tambah anotasi & pilih job', text: 'Di menu Training AI → Anotasi Video, tekan "Tambah Anotasi", lalu pilih job yang urutan kerjanya mau diajarkan ke AI.',
    mock: <div className="tm-grid">{['SEAT BELT LH', 'BUMPER LH', 'COWL LOUVER', 'AIR CLEANER'].map((j, i) => <span key={j} className={i === 2 ? 'on' : ''}>{j}<small>{i === 3 ? 'Belum ada posisi' : 'Posisi kamera ✓'}</small></span>)}</div> },
  { icon: 'camera', title: 'Pastikan ada posisi kamera', text: 'Kalau job sudah punya Master Posisi Kamera, langsung dipakai. Kalau belum, isi nama posisi dan ambil foto referensi di situ. Posisinya otomatis tersimpan ke Master Posisi Kamera.',
    mock: <div className="tm-form"><span>Nama posisi <i>Walkway kiri</i></span><span>Foto referensi <i className="tm-photo" /></span><b className="tm-btn">Simpan ke Master Posisi Kamera</b></div> },
  { icon: 'layers', title: 'Pilih model kendaraan & kategori', text: 'Pilih model unit yang direkam (mis. Fortuner) dan kategori yang mau dinilai: Urutan Kerja, Fundamental Skill, Key Point. Kategori yang belum dipelajari AI diberi tanda "AI belum belajar".',
    mock: <div className="tm-chips"><span className="on">Fortuner</span><span className="on">Urutan Kerja</span><span className="on">Fundamental Skill</span><span>Key Point <small>AI belum belajar</small></span></div> },
  { icon: 'video', title: 'Samakan posisi, lalu rekam 1 siklus', text: 'Berdiri di posisi observer dan samakan tampilan dengan bayangan foto referensi sampai kecocokan ≥ 85%. Kamera tidak harus tegak. Tekan Mulai Rekam, rekam satu siklus kerja, Stop, lalu Lanjut Anotasi.',
    mock: <div className="tm-cam"><span className="tm-ok">Posisi sesuai – siap rekam</span><span className="tm-match">Kecocokan 90%</span><b className="tm-btn rec"><Icon name="rec" size={12} /> Mulai Rekam</b></div> },
  { icon: 'bracketR', title: 'Tandai waktu tiap poin di bawah video', text: 'Putar video. Setiap kali satu poin urutan kerja selesai, tekan "Selesai di sini" di bawah video. Poin berikutnya otomatis mulai dari waktu itu. Pakai "Putar poin" untuk mengecek ulang.',
    mock: <div className="tm-mark"><div className="tm-bar">{[1, 2, 3, 4, 5].map((n) => <span key={n} className={n < 3 ? 'done' : n === 3 ? 'on' : ''}>{n}</span>)}</div><div className="tm-btns"><b>Putar poin</b><b>Mulai di sini</b><b className="pri">Selesai di sini</b></div></div> },
  { icon: 'check', title: 'Nilai OK / NG langsung di list', text: 'Di list sebelah kanan, nilai tiap poin per kategori. Kalau NG, tulis alasannya di kolom catatan (wajib).',
    mock: <div className="tm-list"><div><b>1 CHECK Harigami</b><Ok /><Ok /></div><div className="ng"><b>2 PICK UP part</b><Ok /><Ng /></div><i>Catatan: tangan kiri tidak menahan part</i></div> },
  { icon: 'box', title: 'Tandai posisi tangan di video', text: 'Pakai alat di atas video: Tangan kiri, Tangan kanan, Part (seret kotak) atau Titik tekan (ketuk). Tombol Skeleton menampilkan titik tubuh operator (YOLO26n-pose). Tekan "Simpan pose ke poin" untuk menyimpan posisi bahu, siku, dan pergelangan yang benar.',
    mock: <div className="tm-cam tm-draw"><span className="tm-tools"><b>Tangan kiri</b><b>Tangan kanan</b><b>Part</b><b>Titik tekan</b><b className="on">Skeleton</b></span><i className="tm-box" /><i className="tm-dot" /></div> },
  { icon: 'sparkle', title: 'Kirim untuk review → AI belajar', text: `Setelah semua poin di 1 siklus dinilai, tekan "Kirim untuk Review". GL/SH menyetujui di Review & Validasi. Setelah tiap model kendaraan punya minimal ${MIN_CYCLES} siklus yang disetujui, AI dilatih otomatis dan tombol "Rekam dengan Video AI" muncul di check sheet.`,
    mock: <div className="tm-flow"><span>Kirim untuk Review</span><Icon name="next" size={14} /><span>GL/SH setujui</span><Icon name="next" size={14} /><span>{MIN_CYCLES} siklus</span><Icon name="next" size={14} /><span className="on">AI siap</span></div> },
]

/** Tutorial membuat anotasi: modal carousel langkah demi langkah. */
export default function Tutorial({ onClose }) {
  const [i, setI] = useState(0)
  const x0 = useRef(null)
  const last = i === STEPS.length - 1
  const go = (n) => setI(Math.max(0, Math.min(STEPS.length - 1, n)))
  useEffect(() => {
    const h = (e) => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1) }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })
  const s = STEPS[i]
  return (
    <Modal onClose={onClose} className="tut">
      <div className="m-head"><h2>Tutorial membuat anotasi</h2><button className="icon-btn" onClick={onClose} aria-label="Tutup"><Icon name="x" /></button></div>
      <div className="tut-body" onPointerDown={(e) => { x0.current = e.clientX }} onPointerUp={(e) => { if (x0.current == null) return; const d = e.clientX - x0.current; x0.current = null; if (Math.abs(d) > 50) go(i + (d < 0 ? 1 : -1)) }}>
        <div className="tut-track" style={{ transform: `translateX(-${i * 100}%)` }}>
          {STEPS.map((x, k) => (
            <section key={x.title} className="tut-slide" aria-hidden={k !== i}>
              <div className="tut-mock">{x.mock}</div>
              <div className="tut-step">Langkah {k + 1} dari {STEPS.length}</div>
              <h3><span className="tut-ic"><Icon name={x.icon} size={16} /></span>{x.title}</h3>
              <p>{x.text}</p>
            </section>
          ))}
        </div>
      </div>
      <div className="tut-foot">
        <button className="btn ghost" disabled={i === 0} onClick={() => go(i - 1)}><Icon name="back" size={14} /> Sebelumnya</button>
        <div className="tut-dots" role="tablist">{STEPS.map((x, k) => <button key={k} role="tab" aria-selected={k === i} aria-label={`Langkah ${k + 1}: ${x.title}`} className={k === i ? 'on' : ''} onClick={() => go(k)} />)}</div>
        {last ? <button className="btn primary" onClick={onClose}>Mengerti</button>
          : <button className="btn primary" onClick={() => go(i + 1)}>Berikutnya <Icon name="next" size={14} /></button>}
      </div>
    </Modal>
  )
}
