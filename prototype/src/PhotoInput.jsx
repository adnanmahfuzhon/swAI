import React, { useRef, useState } from 'react'
import { compressImage, fileToDataUrl } from './store.js'
import { Icon } from './ui.jsx'

/** Upload Bukti Foto (kamera / galeri tablet). Nilai = dataURL JPEG terkompres. */
export default function PhotoInput({ value, onChange, label = 'Upload Bukti Foto', small }) {
  const ref = useRef(null)
  const [err, setErr] = useState('')
  const [big, setBig] = useState(false)

  async function pick(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setErr('')
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return setErr('Format harus JPG/PNG')
    if (f.size > 5e6) return setErr('Maks 5 MB (F-10)')
    try { onChange(await compressImage(await fileToDataUrl(f))) } catch (x) { setErr(x.message) }
  }

  return (
    <div className={`photo ${small ? 'sm' : ''}`} onClick={(e) => e.stopPropagation()}>
      {value ? (
        <>
          <img src={value} alt="Bukti foto" onClick={() => setBig(true)} />
          <button type="button" className="link" onClick={() => onChange(null)}>Hapus</button>
        </>
      ) : (
        <button type="button" className={`btn ghost sm ${label ? "" : "icon-only"}`} aria-label={label || "Upload bukti foto"} title="Upload bukti foto" onClick={() => ref.current.click()}><Icon name="camera" size={15} />{label && ` ${label}`}</button>
      )}
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" hidden onChange={pick} />
      {err && <span className="txt-ng small">{err}</span>}
      {big && (
        <div className="modal-back" onClick={() => setBig(false)}>
          <img className="photo-big" src={value} alt="Bukti foto" />
        </div>
      )}
    </div>
  )
}
