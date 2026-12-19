import { useEffect, useRef, useState } from 'react'

const PREFIX = 'swai.v1.'

/** State yang otomatis disimpan di localStorage (data tetap ada setelah refresh). */
export function usePersisted(key, initial) {
  const [v, setV] = useState(() => {
    try {
      const raw = localStorage.getItem(PREFIX + key)
      return raw ? JSON.parse(raw) : typeof initial === 'function' ? initial() : initial
    } catch {
      return typeof initial === 'function' ? initial() : initial
    }
  })
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    try { localStorage.setItem(PREFIX + key, JSON.stringify(v)) } catch { /* kuota penuh: abaikan */ }
  }, [key, v])
  return [v, setV]
}

export function resetAll() {
  try {
    Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k))
  } catch { /* abaikan */ }
  return videoDb.clear()
}

// ---- Video disimpan di IndexedDB supaya tetap bisa diputar setelah refresh ----
function openDb() {
  return new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('IndexedDB tidak tersedia'))
    const r = indexedDB.open('swai-video', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('videos')
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}
async function tx(mode, fn) {
  const db = await openDb()
  return new Promise((res, rej) => {
    const t = db.transaction('videos', mode)
    const out = fn(t.objectStore('videos'))
    t.oncomplete = () => res(out?.result)
    t.onerror = () => rej(t.error)
  })
}
const urlCache = {}
export const videoDb = {
  async put(id, blob) {
    urlCache[id] = URL.createObjectURL(blob)
    try { await tx('readwrite', (s) => s.put(blob, id)) } catch { /* tetap jalan tanpa simpan */ }
    return urlCache[id]
  },
  async url(id) {
    if (!id) return null
    if (urlCache[id]) return urlCache[id]
    try {
      const blob = await tx('readonly', (s) => s.get(id))
      if (!blob) return null
      urlCache[id] = URL.createObjectURL(blob)
      return urlCache[id]
    } catch { return null }
  },
  async clear() {
    try { await tx('readwrite', (s) => s.clear()) } catch { /* abaikan */ }
  },
}

/** Hook: ambil URL video dari IndexedDB berdasarkan id. */
export function useVideoUrl(id) {
  const [url, setUrl] = useState(() => (id ? urlCache[id] || null : null))
  useEffect(() => {
    let live = true
    videoDb.url(id).then((u) => live && setUrl(u))
    return () => { live = false }
  }, [id])
  return url
}

/** Kompres gambar ke JPEG ±640px supaya muat di localStorage. */
export function compressImage(src, max = 640) {
  return new Promise((res, rej) => {
    const img = new Image()
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      res(c.toDataURL('image/jpeg', 0.72))
    }
    img.onerror = () => rej(new Error('Gambar tidak bisa dibaca'))
    img.src = src
  })
}

export function fileToDataUrl(file) {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(r.result)
    r.onerror = () => rej(r.error)
    r.readAsDataURL(file)
  })
}

/** Ambil 1 frame video pada detik tertentu sebagai bukti foto. */
export function grabFrame(url, t) {
  return new Promise((res, rej) => {
    const v = document.createElement('video')
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url
    const fail = () => rej(new Error('Frame tidak bisa diambil'))
    v.onerror = fail
    v.onloadeddata = () => {
      const target = Math.min(Math.max(0, t), Math.max(0, (isFinite(v.duration) ? v.duration : t) - 0.05))
      v.onseeked = () => {
        const c = document.createElement('canvas')
        const s = Math.min(1, 640 / (v.videoWidth || 640))
        c.width = Math.round((v.videoWidth || 640) * s); c.height = Math.round((v.videoHeight || 360) * s)
        c.getContext('2d').drawImage(v, 0, 0, c.width, c.height)
        res(c.toDataURL('image/jpeg', 0.72))
      }
      v.currentTime = target
    }
    setTimeout(fail, 8000)
  })
}

export const uid = () => Math.random().toString(36).slice(2, 10)
