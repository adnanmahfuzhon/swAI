import React, { useEffect, useRef, useState } from 'react'

// ---- Ikon (garis, 1.8px) ----
const P = {
  back: 'M19 12H5m6-6-6 6 6 6', next: 'M5 12h14m-6-6 6 6-6 6', check: 'M5 12l5 5 9-10', x: 'M6 6l12 12M18 6 6 18',
  warn: 'M12 3 2 21h20L12 3zm0 7v5m0 3v.01', info: 'M12 8v.01M11 12h1v5h1M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  play: 'M7 4v16l13-8z', stop: 'M6 6h12v12H6z', rec: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z', camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  upload: 'M12 16V4m-5 5 5-5 5 5M4 20h16', video: 'M3 7h12v10H3zM15 10l6-3v10l-6-3', sparkle: 'M12 3l1.8 4.7L18.5 9.5 13.8 11.3 12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z',
  refresh: 'M20 11a8 8 0 0 0-14.9-3M4 4v4h4m-4 5a8 8 0 0 0 14.9 3M20 20v-4h-4', clock: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  wifioff: 'M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 4-2.4M19 12.5a10 10 0 0 0-3.3-2.2M2 8.8a15 15 0 0 1 5-3M22 8.8A15 15 0 0 0 12 4.5M12 20h.01',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4', trash: 'M5 7h14M10 7V4h4v3m-7 0 1 13h8l1-13', plus: 'M12 5v14M5 12h14', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0', file: 'M6 3h8l4 4v14H6zM14 3v4h4', qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2', list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  frameprev: 'M6 5v14M18 5l-9 7 9 7z', framenext: 'M18 5v14M6 5l9 7-9 7z', box: 'M4 4h16v16H4z', bracketL: 'M9 4H5v16h4', bracketR: 'M15 4h4v16h-4', chevron: 'M6 9l6 6 6-6', layers: 'M12 3 2 8l10 5 10-5zM2 13l10 5 10-5',
  ne: 'M7 17 17 7M8 7h9v9',
}
export function Icon({ name, size = 16, stroke = 1.9, style, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" style={style} className={className} aria-hidden="true">
      <path d={P[name]} />
    </svg>
  )
}

// ---- Header SWObservation (DEV) + menu usulan Training AI ----
export function Header({ nav, go, onReset }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', h)
    return () => document.removeEventListener('pointerdown', h)
  }, [])
  const tr = ['anotasi', 'review', 'posisi', 'posisi-create', 'posisi-foto'].includes(nav)
  return (
    <header className="hdr">
      <button className="brand" onClick={() => go('jadwal')}>SWObservation</button>
      <nav>
        <button className={nav === 'rangkuman' ? 'on' : ''} onClick={() => go('rangkuman')}>Rangkuman Temuan SWO</button>
        <button className={nav === 'prioritas' ? 'on' : ''} onClick={() => go('prioritas')}>Poin Prioritas</button>
        <div className="menu" ref={ref}>
          <button className={`tr ${tr ? 'on' : ''}`} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            Training AI <span className="baru">Baru</span>
          </button>
          {open && (
            <div className="dropdown" role="menu">
              {[['anotasi', 'Anotasi Video'], ['review', 'Review & Validasi Label'], ['posisi', 'Master Posisi Kamera']].map(([k, l]) => (
                <button key={k} role="menuitem" onClick={() => { setOpen(false); go(k) }}>{l}</button>
              ))}
            </div>
          )}
        </div>
      </nav>
      <div className="hdr-r">
        <button className="icon-btn" title="Reset data prototipe" onClick={onReset}><Icon name="info" size={20} /></button>
        <button className="btn ghost sm" onClick={onReset}>Keluar Aplikasi</button>
      </div>
    </header>
  )
}

// ---- Page bar tablet (breadcrumb + judul + chip + stepper) ----
export function PageBar({ crumbs, title, chip, right }) {
  return (
    <div className="pagebar">
      <div>
        <div className="crumbs">{crumbs.map((c, i) => <span key={i}>{i > 0 && <i>/</i>}{c}</span>)}</div>
        <div className="pb-title"><h1>{title}</h1>{chip && <span className="chip-grey">{chip}</span>}</div>
      </div>
      {right}
    </div>
  )
}

export function Stepper({ step }) {
  const steps = ['Cek Posisi', 'Rekam', 'Ringkasan & Upload', 'Check Sheet']
  return (
    <div className="stepper">
      {steps.map((s, i) => {
        const n = i + 1
        const st = n < step ? 'done' : n === step ? 'cur' : ''
        return (
          <React.Fragment key={s}>
            {i > 0 && <span className={`st-line ${n <= step ? 'on' : ''}`} />}
            <span className={`st ${st}`}>
              <span className="st-dot">{st === 'done' ? <Icon name="check" size={14} stroke={3} /> : n}</span>{s}
            </span>
          </React.Fragment>
        )
      })}
    </div>
  )
}

// ---- AI Badge (komponen) ----
export function AiChip({ cell, small }) {
  if (!cell) return null
  if (cell.ai === 'MANUAL') return <span className={`aichip manual ${small ? 'sm' : ''}`}><Icon name="sparkle" size={10} /> cek manual</span>
  return (
    <span className={`aichip ${cell.ai === 'NG' ? 'ng' : 'ok'} ${small ? 'sm' : ''}`}>
      <Icon name="sparkle" size={10} /> AI {cell.ai} {Math.round(cell.conf * 100)}%
    </span>
  )
}

// ---- Konfirmasi Observer (OK / NG) ----
export function Confirm({ value, onChange, size }) {
  return (
    <span className={`confirm ${size || ''}`}>
      <button className={value === 'OK' ? 'on ok' : ''} onClick={(e) => { e.stopPropagation(); onChange(value === 'OK' ? null : 'OK') }}>OK</button>
      <button className={value === 'NG' ? 'on ng' : ''} onClick={(e) => { e.stopPropagation(); onChange(value === 'NG' ? null : 'NG') }}>NG</button>
    </span>
  )
}

export function ResultTag({ v }) {
  if (!v) return <span className="rtag empty">-</span>
  return <span className={`rtag ${v === 'NG' ? 'ng' : 'ok'}`}>{v}</span>
}

export function Modal({ children, onClose, wide, className = '' }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div className="modal-back" onPointerDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal ${wide ? 'wide' : ''} ${className}`} role="dialog" aria-modal="true">{children}</div>
    </div>
  )
}

export const fmt = (s) => {
  const v = Math.max(0, s || 0)
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(Math.floor(v % 60)).padStart(2, '0')}`
}
export const fmt1 = (s) => `${fmt(s)}.${Math.floor(((s || 0) % 1) * 10)}`
export const dtk = (s) => `${String(Math.round((s || 0) * 10) / 10).replace('.', ',')} dtk`

/** Pengingat saat simpan dengan isian belum lengkap (tidak wajib, tetap bisa disimpan). */
export function SaveWarn({ items, onCancel, onSave, saveLabel = 'Tetap Simpan' }) {
  return (
    <Modal onClose={onCancel}>
      <div className="m-head"><h2>Isian belum lengkap</h2><button className="icon-btn" onClick={onCancel} aria-label="Tutup"><Icon name="x" /></button></div>
      <div className="m-body">
        <div className="banner warn"><Icon name="warn" size={15} /> Masih ada {items.length} isian yang belum diisi. Apakah tetap disimpan?</div>
        <ul className="warn-list">{items.slice(0, 8).map((x) => <li key={x}>{x}</li>)}{items.length > 8 && <li>… dan {items.length - 8} lainnya</li>}</ul>
      </div>
      <div className="m-foot"><span className="grow" /><button className="btn ghost" onClick={onCancel}>Lengkapi Dulu</button><button className="btn success" onClick={onSave}>{saveLabel}</button></div>
    </Modal>
  )
}
