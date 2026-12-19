import React, { useEffect, useState } from 'react'

const STEPS = [
  'Upload video ke server',
  'Deteksi area kerja & stabilisasi (handheld)',
  'Lacak operator & unit di conveyor',
  'Pisahkan elemen kerja sesuai TSKK',
  'Menilai item check SW & 3M',
]

/** Status "Analisa AI berjalan" (T_VIDEO_ANALYSIS.status = PROCESSING), mock ±4 detik. */
export default function Analysis({ video, onDone }) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    if (step >= STEPS.length) { const t = setTimeout(onDone, 300); return () => clearTimeout(t) }
    const t = setTimeout(() => setStep((s) => s + 1), 700 + Math.random() * 300)
    return () => clearTimeout(t)
  }, [step, onDone])
  const big = video.sizeMb && video.sizeMb > 100
  return (
    <div className="modal-back">
      <div className="modal sm">
        <h3>Analisa AI berjalan…</h3>
        <p className="muted">{video.name} · {video.source} · {Math.round(video.durationSec)} s{video.sizeMb ? ` · ${video.sizeMb.toFixed(1)} MB` : ''}</p>
        {big && <p className="warn-box">Ukuran video &gt; 100 MB (VA-04, usulan). Prototipe tetap melanjutkan.</p>}
        <div className="bar"><div style={{ width: `${(step / STEPS.length) * 100}%` }} /></div>
        <ul className="steps">
          {STEPS.map((s, i) => (
            <li key={s} className={i < step ? 'done' : i === step ? 'run' : ''}>
              <span>{i < step ? '✓' : i === step ? '●' : '○'}</span>{s}
            </li>
          ))}
        </ul>
        <p className="muted small">Prototipe: hasil analisa adalah data dummy (mock-swo-vision-0.1).</p>
      </div>
    </div>
  )
}
