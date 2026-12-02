import { useEffect, useState } from 'react'

const FORMAT_WITA = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Makassar',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

export default function WaktuServer({ token }) {
  const [waktu, setWaktu] = useState('')
  const [gagal, setGagal] = useState(false)

  useEffect(() => {
    let aktif = true
    let selisihWaktuServer = null
    const controller = new AbortController()

    async function ambilWaktuServer() {
      try {
        const response = await fetch('/time', {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        })
        const data = await response.json().catch(() => ({}))

        if (!response.ok) throw new Error(data.message || 'Gagal mengambil waktu')
        const tanggalServer = new Date(data.serverTime)
        if (Number.isNaN(tanggalServer.getTime())) throw new Error('Waktu server tidak valid')

        if (aktif) {
          selisihWaktuServer = tanggalServer.getTime() - Date.now()
          setWaktu(FORMAT_WITA.format(new Date(Date.now() + selisihWaktuServer)))
          setGagal(false)
        }
      } catch {
        if (aktif && !controller.signal.aborted) setGagal(true)
      }
    }

    ambilWaktuServer()
    const intervalSinkronisasi = setInterval(ambilWaktuServer, 60_000)
    const intervalDetik = setInterval(() => {
      if (aktif && selisihWaktuServer !== null) {
        setWaktu(FORMAT_WITA.format(new Date(Date.now() + selisihWaktuServer)))
      }
    }, 1_000)

    return () => {
      aktif = false
      controller.abort()
      clearInterval(intervalSinkronisasi)
      clearInterval(intervalDetik)
    }
  }, [token])

  return (
    <div className="fixed bottom-[5.5rem] left-1/2 z-[100] -translate-x-1/2">
      <div className="flex items-center gap-2 whitespace-nowrap rounded-full border border-slate-200 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow-lg backdrop-blur">
        <span className="text-sm" aria-hidden="true">◷</span>
        <span>Waktu Server</span>
        <span className="text-slate-400">|</span>
        <span>{gagal ? 'Tidak tersedia' : `${waktu || 'Memuat…'} WITA (GMT+8)`}</span>
      </div>
    </div>
  )
}
