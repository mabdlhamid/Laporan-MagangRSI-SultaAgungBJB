import { useState, useEffect } from 'react'
import EditProfil from './EditProfil'
import Halaman from '../components/Halaman.jsx'
import BottomNav from '../components/BottomNav.jsx'
import {
  ambilProfil,
  simpanProfil,
  ambilRingkasanAdmin,
  unggahFotoProfil,
  hapusFotoProfil,
} from '../lib/profil.js'
import {
  ambilLaporan,
  buatLaporan,
  perbaruiLaporan,
  hapusLaporan,
  ambilKehadiran,
  checkInKehadiran,
  checkOutKehadiran,
  ambilPesertaBimbingan,
  ubahTanggalMulaiMagang,
  ubahPersetujuan,
} from '../lib/laporan.js'
import Perkembangan from './Perkembangan.jsx'
import KalenderKehadiran from '../components/KalenderKehadiran.jsx'
// tanggal hari ini (zona WITA) format YYYY-MM-DD
const hariIni = () =>
  new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Makassar' })

// "2026-11-25T00:00:00.000Z" → "25 Nov 2026"
function formatTanggal(iso) {
  return new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatJam(iso) {
  if (!iso) return 'Belum tercatat'
  return new Date(iso).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Makassar',
  }) + ' WITA'
}

const kapital = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const hitungKarakter = (teks) => teks.trim().length

function Ikon({ nama, ukuran = 20 }) {
  const gambar = {
    clipboard: (
      <>
        <rect x="5" y="5" width="14" height="17" rx="2" />
        <path d="M9 5V3h6v2M8 11h8M8 15h8" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    logout: (
      <>
        <path d="M10 17l5-5-5-5M15 12H3" />
        <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m16 16 4 4" />
      </>
    ),
  }

  return (
    <svg
      width={ukuran}
      height={ukuran}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
      aria-hidden="true"
    >
      {gambar[nama]}
    </svg>
  )
}

const kartu =
  'rounded-3xl border border-white/80 bg-base-100/95 p-6 shadow-2xl shadow-slate-300/40 backdrop-blur-sm'

const kelasInput =
  'h-12 w-full rounded-xl border border-base-300 bg-base-100 px-4 text-sm outline-none transition duration-200 placeholder:text-neutral/70 focus:border-primary focus:ring-4 focus:ring-primary/10'

const kelasTextarea =
  'w-full resize-y rounded-xl border border-base-300 bg-base-100 px-3 py-2 text-sm outline-none transition duration-200 placeholder:text-neutral/70 focus:border-primary focus:ring-4 focus:ring-primary/10'

function Pesan({ children }) {
  return <p className="py-6 text-center text-sm text-neutral">{children}</p>
}

function DaftarLaporan({ data, kosong, statusPersetujuan, kelasStatusPersetujuan }) {
  if (data.length === 0) return <Pesan>{kosong}</Pesan>

  return (
    
<ul className="divide-y divide-base-300">
  {data.map((item) => (
    <li key={item.id} className="min-w-0 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-primary">
          {formatTanggal(item.date)}
        </p>
        <span className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${kelasStatusPersetujuan[item.approvalStatus] || 'bg-slate-100 text-slate-700'}`}>
          {statusPersetujuan[item.approvalStatus] || item.approvalStatus || 'Menunggu persetujuan'}
        </span>
      </div>

      {item.problem && (
        <>
          <p className="mt-2 text-xs text-neutral">Tugas</p>
          <p className="min-w-0 whitespace-pre-wrap break-words text-sm font-semibold leading-6">
            {item.problem}
          </p>
        </>
      )}

      {item.alasanIzin && (
        <p className="mt-2 min-w-0 whitespace-pre-wrap break-words text-xs leading-5 text-neutral">
          Alasan izin: {item.alasanIzin}
        </p>
      )}

      {(item.checkInAt || item.checkOutAt) && (
        <p className="mt-2 text-xs leading-5 text-neutral">
          Check-in: {formatJam(item.checkInAt)} · Check-out: {formatJam(item.checkOutAt)}
        </p>
      )}

      {item.solving && (
        <>
          <p className="mt-2 text-xs text-neutral">Rekomendasi</p>
          <p className="min-w-0 whitespace-pre-wrap break-words text-sm leading-6">
            {item.solving}
          </p>
        </>
      )}

      {!item.problem && !item.solving && (
        <p className="mt-2 text-xs text-neutral">Laporan kehadiran izin.</p>
      )}

      {item.kendala && (
        <p className="mt-2 min-w-0 whitespace-pre-wrap break-words text-xs leading-5 text-neutral">
          Kendala: {item.kendala}
        </p>
      )}

      {item.saran && (
        <p className="mt-1 min-w-0 whitespace-pre-wrap break-words text-xs leading-5 text-neutral">
          Saran: {item.saran}
        </p>
      )}
      {item.mentorFeedback && (
        <div className="mt-3 rounded-xl border border-sky-200 bg-sky-50 p-3">
          <p className="text-xs font-bold text-sky-900">Feedback mentor</p>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-sky-900">{item.mentorFeedback}</p>
        </div>
      )}
    </li>
  ))}
</ul>

  )
}

export default function Dashboard({ sesi, onLogout, onManajemenAkun}) {
  console.log('Data sesi login:', sesi)
  const [menuAktif, setMenuAktif] = useState('dashboard') // 'dashboard' | 'laporan' | 'profil'
  const [tabLaporanAktif, setTabLaporanAktif] = useState('riwayat')

  // ---------- Profil ----------
  const [profil, setProfil] = useState({
    nama: sesi?.name || '',
    email: '',
    telepon: '',
    institusi: '',
    jurusan: '',
    divisi: '',
    bio: '',
  })
  const [profilSiap, setProfilSiap] = useState(false)

  useEffect(() => {
    let aktif = true

    async function muatProfil() {
      try {
        const data = await ambilProfil(sesi.token)
        if (aktif) setProfil(data)
      } catch (err) {
        if (err.status === 401) onLogout()
        else console.error('Gagal memuat profil:', err)
      } finally {
        if (aktif) setProfilSiap(true)
      }
    }

    muatProfil()
    return () => {
      aktif = false
    }
  }, [sesi.token, onLogout])

  async function handleSimpanProfil(dataBaru) {
    const tersimpan = await simpanProfil(sesi.token, dataBaru)
    setProfil(tersimpan)
  }

  async function handleUnggahFotoProfil(file) {
    const tersimpan = await unggahFotoProfil(sesi.token, file)
    setProfil(tersimpan)
    return tersimpan
  }

  async function handleHapusFotoProfil() {
    const tersimpan = await hapusFotoProfil(sesi.token)
    setProfil(tersimpan)
    return tersimpan
  }

  // ---------- Laporan ----------
  const [laporan, setLaporan] = useState([])
  const [kehadiran, setKehadiran] = useState([])
  const [total, setTotal] = useState(0)
  const [memuat, setMemuat] = useState(true)
  const [errorMuat, setErrorMuat] = useState('')
  const [ringkasanAdmin, setRingkasanAdmin] = useState(null)
  const [errorRingkasanAdmin, setErrorRingkasanAdmin] = useState('')
  const [pesertaBimbingan, setPesertaBimbingan] = useState([])
  const [tanggalMulaiDraft, setTanggalMulaiDraft] = useState({})
  const [menyimpanTanggalUntuk, setMenyimpanTanggalUntuk] = useState(null)
  const [pesanTanggalMagang, setPesanTanggalMagang] = useState('')
  const [errorPesertaBimbingan, setErrorPesertaBimbingan] = useState('')
  const [meninjauLaporan, setMeninjauLaporan] = useState(null)
  const [feedbackPerLaporan, setFeedbackPerLaporan] = useState({})
  const [laporanYangDihapus, setLaporanYangDihapus] = useState(null)
  const [laporanSedangDiedit, setLaporanSedangDiedit] = useState(null)
  
const [attendanceStatus, setAttendanceStatus] = useState('HADIR')

  const [tanggal, setTanggal] = useState(hariIni)
  const [problem, setProblem] = useState('')
  const [solving, setSolving] = useState('')
  const [kendala, setKendala] = useState('')
  const [alasanIzin, setAlasanIzin] = useState('')
  const [menyimpan, setMenyimpan] = useState(false)
  const [pesanError, setPesanError] = useState('')
  const [pesanBerhasil, setPesanBerhasil] = useState('')
  const [checkOutDiproses, setCheckOutDiproses] = useState(null)
  const [pesanCheckOut, setPesanCheckOut] = useState('')
  const [errorCheckOut, setErrorCheckOut] = useState('')
  const [pencarian, setPencarian] = useState('')

  useEffect(() => {
    ambilLaporan(sesi.token)
      .then((res) => {
        setLaporan(res.data)
        setTotal(res.meta.total)
      })
      .catch((err) => {
        if (err.status === 401) onLogout()
        else setErrorMuat(kapital(err.message))
      })
      .finally(() => setMemuat(false))
  }, [sesi.token, onLogout])

  useEffect(() => {
    if (sesi.role !== 'USER') return undefined
    ambilKehadiran(sesi.token)
      .then((res) => setKehadiran(res.data || []))
      .catch((err) => {
        if (err.status === 401) onLogout()
        else setErrorCheckOut(kapital(err.message))
      })
  }, [sesi.role, sesi.token, onLogout])

  useEffect(() => {
    if (sesi.role !== 'ADMIN') return undefined
    let aktif = true

    ambilRingkasanAdmin(sesi.token)
      .then((data) => {
        if (aktif) setRingkasanAdmin(data)
      })
      .catch((err) => {
        if (err.status === 401) onLogout()
        else if (aktif) setErrorRingkasanAdmin(kapital(err.message))
      })

    return () => {
      aktif = false
    }
  }, [sesi.role, sesi.token, onLogout])

  useEffect(() => {
    if (sesi.role !== 'MENTOR') return undefined
    let aktif = true

    ambilPesertaBimbingan(sesi.token)
      .then((res) => {
        if (aktif) {
          const data = res.data || []
          setPesertaBimbingan(data)
          setTanggalMulaiDraft(Object.fromEntries(
            data.map((peserta) => [
              peserta.id,
              peserta.tanggalMulaiMagang?.slice(0, 10) || '',
            ])
          ))
        }
      })
      .catch((err) => {
        if (err.status === 401) onLogout()
        else if (aktif) setErrorPesertaBimbingan(kapital(err.message))
      })

    return () => {
      aktif = false
    }
  }, [sesi.role, sesi.token, onLogout])

  async function handleSimpanTanggalMulaiMagang(peserta) {
    const tanggalMulaiMagang = tanggalMulaiDraft[peserta.id]
    if (!tanggalMulaiMagang) {
      setPesanTanggalMagang('Tanggal mulai magang wajib diisi untuk menentukan periode laporan.')
      return
    }

    setMenyimpanTanggalUntuk(peserta.id)
    setPesanTanggalMagang('')
    try {
      await ubahTanggalMulaiMagang(sesi.token, peserta.id, tanggalMulaiMagang)
      setPesertaBimbingan((data) => data.map((item) =>
        item.id === peserta.id ? { ...item, tanggalMulaiMagang } : item
      ))
      setPesanTanggalMagang(`Tanggal mulai magang ${peserta.name} berhasil disimpan.`)
    } catch (err) {
      if (err.status === 401) onLogout()
      else setPesanTanggalMagang(kapital(err.message))
    } finally {
      setMenyimpanTanggalUntuk(null)
    }
  }

  async function handleUbahPersetujuan(id, approvalStatus) {
    const mentorFeedback = (feedbackPerLaporan[id] || '').trim()
    if (!mentorFeedback) {
      setErrorMuat('Feedback wajib diisi sebelum laporan diputuskan.')
      return
    }
    setMeninjauLaporan(id)
    setErrorMuat('')

    try {
      const hasil = await ubahPersetujuan(sesi.token, id, approvalStatus, mentorFeedback)
      setLaporan((dataLama) =>
        dataLama.map((item) =>
          item.id === id ? { ...item, approvalStatus: hasil.approvalStatus, mentorFeedback: hasil.mentorFeedback } : item
        )
      )
    } catch (err) {
      if (err.status === 401) onLogout()
      else setErrorMuat(kapital(err.message))
    } finally {
      setMeninjauLaporan(null)
    }
  }

  async function handleCheckOut(item) {
    setCheckOutDiproses(item.id)
    setPesanCheckOut('')
    setErrorCheckOut('')
    try {
      const hasil = await checkOutKehadiran(sesi.token, item.id)
      setKehadiran((dataLama) => dataLama.map((waktu) => waktu.id === item.id ? hasil : waktu))
      setLaporan((dataLama) => dataLama.map((laporanItem) =>
        laporanItem.date.slice(0, 10) === item.date.slice(0, 10)
          ? { ...laporanItem, checkOutAt: hasil.checkOutAt }
          : laporanItem
      ))
      setPesanCheckOut('Check-out berhasil dicatat oleh server.')
    } catch (err) {
      if (err.status === 401) onLogout()
      else setErrorCheckOut(kapital(err.message))
    } finally {
      setCheckOutDiproses(null)
    }
  }

  async function handleCheckIn() {
    setCheckOutDiproses('check-in')
    setPesanCheckOut('')
    setErrorCheckOut('')
    try {
      const hasil = await checkInKehadiran(sesi.token)
      setKehadiran((dataLama) => [hasil, ...dataLama.filter((item) => item.id !== hasil.id)])
      setPesanCheckOut('Check-in berhasil dicatat oleh server. Laporan kegiatan dapat diisi nanti.')
    } catch (err) {
      if (err.status === 401) onLogout()
      else setErrorCheckOut(kapital(err.message))
    } finally {
      setCheckOutDiproses(null)
    }
  }

  async function handleHapusLaporan(item) {
    const yakin = window.confirm(
      `Hapus laporan tanggal ${formatTanggal(item.date)}? Laporan yang dihapus tidak dapat dikembalikan.`
    )
    if (!yakin) return

    setLaporanYangDihapus(item.id)
    setErrorMuat('')

    try {
      await hapusLaporan(sesi.token, item.id)
      setLaporan((daftar) => daftar.filter((laporanItem) => laporanItem.id !== item.id))
      setTotal((jumlah) => Math.max(0, jumlah - 1))
      setRingkasanAdmin((ringkasan) => {
        if (!ringkasan) return ringkasan

        const kunciStatus = {
          MENUNGGU: 'pending',
          DISETUJUI: 'approved',
          DITOLAK: 'rejected',
          PERLU_TINDAKAN: 'needsAction',
        }[item.approvalStatus]

        return {
          ...ringkasan,
          reports: {
            ...ringkasan.reports,
            total: Math.max(0, ringkasan.reports.total - 1),
            ...(kunciStatus
              ? { [kunciStatus]: Math.max(0, ringkasan.reports[kunciStatus] - 1) }
              : {}),
          },
          latestReports: ringkasan.latestReports.filter((laporanItem) => laporanItem.id !== item.id),
        }
      })
    } catch (err) {
      if (err.status === 401) onLogout()
      else setErrorMuat(kapital(err.message))
    } finally {
      setLaporanYangDihapus(null)
    }
  }

  async function handleSimpanLaporan(e) {
    e.preventDefault()
    setPesanBerhasil('')

    const isHadir = attendanceStatus === 'HADIR'
    if (!tanggal || (isHadir && (!problem.trim() || !solving.trim()))) {
      setPesanError('Tanggal wajib diisi. Untuk status hadir, tugas dan rekomendasi juga wajib diisi.')
      return
    }

    if (isHadir && (
      problem.trim().length < 50 ||
      solving.trim().length < 50 ||
      (kendala.trim() && kendala.trim().length < 50)
    )) {
      setPesanError('Tugas dan rekomendasi minimal 50 karakter. Kendala boleh dikosongkan atau minimal 50 karakter.')
      return
    }

    if (attendanceStatus === 'IZIN_DENGAN_KETERANGAN' && !alasanIzin.trim()) {
      setPesanError('Alasan izin wajib diisi.')
      return
    }

    setPesanError('')
    setMenyimpan(true)
    try {
      const laporanRevisi = laporan.find(
        (item) =>
          item.id === laporanSedangDiedit &&
          item.date.slice(0, 10) === tanggal &&
          item.approvalStatus === 'PERLU_TINDAKAN'
      )
      const isiLaporan = {
        problem: isHadir ? problem.trim() : '',
        solving: isHadir ? solving.trim() : '',
        kendala: isHadir ? kendala.trim() || undefined : undefined,
        attendanceStatus,
        alasanIzin: attendanceStatus === 'IZIN_DENGAN_KETERANGAN'
          ? alasanIzin.trim()
          : undefined,
      }
      const tersimpan = laporanRevisi
        ? await perbaruiLaporan(sesi.token, laporanRevisi.id, isiLaporan)
        : await buatLaporan(sesi.token, { date: tanggal, ...isiLaporan })

      if (laporanRevisi) {
        setLaporan((prev) =>
          prev.map((item) => item.id === tersimpan.id ? { ...item, ...tersimpan } : item)
        )
      } else {
        setLaporan((prev) => [tersimpan, ...prev].sort((a, b) => b.date.localeCompare(a.date)))
        setTotal((t) => t + 1)
      }

      setProblem('')
      setSolving('')
      setKendala('')
      setAlasanIzin('')
      setLaporanSedangDiedit(null)
      setPesanBerhasil(laporanRevisi
        ? 'Perbaikan berhasil dikirim ulang. Laporan menunggu persetujuan mentor.'
        : 'Laporan berhasil disimpan.')
      setTabLaporanAktif('riwayat')
      setAttendanceStatus('HADIR')
    } catch (err) {
      if (err.status === 401) onLogout()
      else setPesanError(kapital(err.message))
    } finally {
      setMenyimpan(false)
    }
  }

  function mulaiPerbaikanLaporan(item) {
    setTanggal(item.date.slice(0, 10))
    setLaporanSedangDiedit(item.id)
    setProblem(item.problem || '')
    setSolving(item.solving || '')
    setKendala(item.kendala || '')
    setAlasanIzin(item.alasanIzin || '')
    setAttendanceStatus(item.attendanceStatus || 'HADIR')
    setPesanError('')
    setPesanBerhasil('')
    setTabLaporanAktif('isi')
  }

  function pilihTanggalRiwayat(tanggalBaru) {
    if (tanggalBaru !== tanggal) {
      setLaporanSedangDiedit(null)
      setProblem('')
      setSolving('')
      setKendala('')
      setAlasanIzin('')
      setAttendanceStatus('HADIR')
      setPesanError('')
      setPesanBerhasil('')
    }
    setTanggal(tanggalBaru)
  }

  function pindah(id) {
    if (id === 'manajemen-akun' && sesi.role === 'ADMIN') {
      onManajemenAkun?.()
      return
    }

    setMenuAktif(id)
    setPesanError('')
    setPesanBerhasil('')
  }

  // ---------- Turunan data ----------
  const nama = profil.nama || 'Peserta Magang'
  const sekarang = hariIni()
  const sudahHariIni = laporan.some((l) => l.date.slice(0, 10) === sekarang)

const laporanHariIni = laporan.find(
  (l) => l.date.slice(0, 10) === sekarang
)
const laporanPadaTanggal = laporan.find(
  (l) => l.date.slice(0, 10) === tanggal
)
const kehadiranPadaTanggal = kehadiran.find(
  (item) => item.date.slice(0, 10) === tanggal
)
const sedangMemperbaikiLaporan = Boolean(
  laporanPadaTanggal?.approvalStatus === 'PERLU_TINDAKAN' &&
  laporanSedangDiedit === laporanPadaTanggal.id
)
const tanggalMasaDepan = Boolean(tanggal) && tanggal > sekarang

const statusKehadiran = {
  HADIR: 'Hadir',
  IZIN: 'Izin (data lama)',
  IZIN_DENGAN_KETERANGAN: 'Izin dengan keterangan',
  IZIN_TANPA_KETERANGAN: 'Izin tanpa keterangan',
  TIDAK_HADIR: 'Tidak hadir (data lama)',
}

const statusPersetujuan = {
  MENUNGGU: 'Menunggu persetujuan',
  DISETUJUI: 'Disetujui mentor',
  DITOLAK: 'Ditolak',
  PERLU_TINDAKAN: 'Perlu perbaikan',
}

  const laporanTampil = laporan.filter((item) => {
    const kata = pencarian.toLowerCase()
    return (
      item.problem.toLowerCase().includes(kata) ||
      item.solving.toLowerCase().includes(kata) ||
      formatTanggal(item.date).toLowerCase().includes(kata)
    )
  })

  const tombolKeluar = (
    <button
      type="button"
      onClick={onLogout}
      aria-label="Keluar"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-base-300 bg-base-100 text-neutral transition hover:border-error/30 hover:text-error"
    >
      <Ikon nama="logout" />
    </button>
  )

  const isiKosong = memuat ? 'Memuat laporan…' : errorMuat || 'Belum ada laporan.'

  const kelasStatusPersetujuan = {
    MENUNGGU: 'bg-amber-100 text-amber-800',
    DISETUJUI: 'bg-emerald-100 text-emerald-800',
    DITOLAK: 'bg-red-100 text-red-800',
    PERLU_TINDAKAN: 'bg-sky-100 text-sky-800',
  }

  if (sesi.role === 'ADMIN') {
    return (
      <>
        {menuAktif === 'profil' ? (
          !profilSiap ? (
            <Halaman judul="Profil Administrator"><p className="text-sm text-neutral">Memuat profil…</p></Halaman>
          ) : (
            <EditProfil profil={profil} role={sesi.role} onSimpan={handleSimpanProfil} onUnggahFoto={handleUnggahFotoProfil} onHapusFoto={handleHapusFotoProfil} onBatal={() => pindah('dashboard')} onLogout={onLogout} />
          )
        ) : menuAktif === 'laporan' ? (
          <Halaman judul="Semua Laporan" deskripsi="Pantau laporan dari seluruh peserta magang." aksi={tombolKeluar} kartu={false}>
            <section className={`${kartu} mb-4`}>
              <p className="text-sm text-neutral">Total laporan tercatat</p>
              <p className="mt-1 text-3xl font-extrabold">{ringkasanAdmin?.reports.total ?? total}</p>
            </section>
            {errorMuat && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{errorMuat}</p>}
            {laporan.length === 0 ? (
              <section className={kartu}><Pesan>{isiKosong}</Pesan></section>
            ) : (
              <section className={kartu}>
                <ul className="divide-y divide-base-300">
                  {laporan.map((item) => (
                    <li key={item.id} className="min-w-0 py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold">{item.user?.name || 'Peserta magang'}</p>
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${kelasStatusPersetujuan[item.approvalStatus] || 'bg-slate-100 text-slate-700'}`}>
                          {statusPersetujuan[item.approvalStatus] || item.approvalStatus}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-3">
                        <p className="text-xs text-neutral">{formatTanggal(item.date)} · {statusKehadiran[item.attendanceStatus] || item.attendanceStatus}</p>
                        <button
                          type="button"
                          onClick={() => handleHapusLaporan(item)}
                          disabled={laporanYangDihapus !== null}
                          className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                        >
                          {laporanYangDihapus === item.id ? 'Menghapus…' : 'Hapus'}
                        </button>
                      </div>
                      {item.problem
                        ? <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6">{item.problem}</p>
                        : <p className="mt-3 text-sm text-neutral">Laporan kehadiran izin.</p>}
                      {item.alasanIzin && <p className="mt-2 text-xs text-neutral">Alasan izin: {item.alasanIzin}</p>}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-xs text-neutral">Menampilkan {laporan.length} laporan terbaru dari {total} laporan.</p>
              </section>
            )}
          </Halaman>
        ) : (
          <Halaman judul={`Panel Administrator`} deskripsi={`Selamat datang, ${nama}. Berikut ringkasan MagangHub.`} aksi={tombolKeluar} kartu={false}>
            <section className="mb-5 rounded-3xl bg-slate-900 p-5 text-white shadow-xl shadow-slate-900/15">
              <div className="flex items-center gap-3">
                <img src="/logo-rsi.jpg" alt="Logo RSI Sultan Agung" className="h-12 w-12 rounded-xl bg-white object-contain p-1" />
                <div>
                  <p className="text-xs font-bold tracking-wide text-teal-200">RSI SULTAN AGUNG BANJARBARU</p>
                  <h2 className="mt-1 text-xl font-extrabold">MagangHub Admin</h2>
                  <p className="mt-1 text-xs text-slate-300">Pemantauan akun dan laporan magang</p>
                </div>
              </div>
              <button type="button" onClick={onManajemenAkun} className="mt-5 w-full rounded-xl bg-teal-400 px-4 py-3 text-sm font-bold text-slate-950 transition hover:bg-teal-300">
                Buka Manajemen Akun
              </button>
            </section>

            {errorRingkasanAdmin && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{errorRingkasanAdmin}</p>}
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Total akun', value: ringkasanAdmin?.accounts.total, tone: 'text-slate-900' },
                { label: 'Peserta', value: ringkasanAdmin?.accounts.participants, tone: 'text-blue-800' },
                { label: 'Mentor', value: ringkasanAdmin?.accounts.mentors, tone: 'text-violet-800' },
                { label: 'Semua laporan', value: ringkasanAdmin?.reports.total, tone: 'text-teal-800' },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold text-slate-500">{item.label}</p>
                  <p className={`mt-2 text-2xl font-extrabold ${item.tone}`}>{item.value ?? '—'}</p>
                </div>
              ))}
            </section>

            <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="font-bold text-slate-900">Status persetujuan</h2>
                <button type="button" onClick={() => pindah('laporan')} className="text-sm font-bold text-teal-800 hover:underline">Lihat laporan</button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Menunggu', value: ringkasanAdmin?.reports.pending, color: 'text-amber-700' },
                  { label: 'Disetujui', value: ringkasanAdmin?.reports.approved, color: 'text-emerald-700' },
                  { label: 'Ditolak', value: ringkasanAdmin?.reports.rejected, color: 'text-red-700' },
                  { label: 'Perlu tindakan', value: ringkasanAdmin?.reports.needsAction, color: 'text-sky-700' },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">{item.label}</p>
                    <p className={`mt-1 text-xl font-extrabold ${item.color}`}>{item.value ?? '—'}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 font-bold text-slate-900">Aktivitas laporan terbaru</h2>
              {ringkasanAdmin ? (
                ringkasanAdmin.latestReports.length === 0 ? <Pesan>Belum ada laporan.</Pesan> :
                  <ul className="divide-y divide-slate-100">
                    {ringkasanAdmin.latestReports.map((item) => (
                      <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="min-w-0 truncate text-sm font-bold">{item.user.name}</p>
                          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${kelasStatusPersetujuan[item.approvalStatus] || 'bg-slate-100 text-slate-700'}`}>
                            {statusPersetujuan[item.approvalStatus] || item.approvalStatus}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">{formatTanggal(item.date)} · {statusKehadiran[item.attendanceStatus] || item.attendanceStatus}</p>
                        <p className="mt-2 line-clamp-2 text-sm text-slate-700">{item.problem}</p>
                      </li>
                    ))}
                  </ul>
              ) : <Pesan>Memuat ringkasan…</Pesan>}
            </section>
          </Halaman>
        )}
        <BottomNav aktif={menuAktif} onPindah={pindah} role={sesi.role} />
      </>
    )
  }

  if (sesi.role === 'MENTOR') {
    const laporanMenunggu = laporan.filter((item) => item.approvalStatus === 'MENUNGGU')

    return (
      <>
        {menuAktif === 'profil' ? (
          !profilSiap ? (
            <Halaman judul="Profil Mentor"><p className="text-sm text-neutral">Memuat profil…</p></Halaman>
          ) : (
            <EditProfil profil={profil} role={sesi.role} jumlahPesertaBimbingan={pesertaBimbingan.length} onSimpan={handleSimpanProfil} onUnggahFoto={handleUnggahFotoProfil} onHapusFoto={handleHapusFotoProfil} onBatal={() => pindah('dashboard')} onLogout={onLogout} />
          )
        ) : menuAktif === 'laporan' ? (
          <Halaman judul="Laporan Bimbingan" deskripsi="Tinjau laporan peserta yang ditugaskan kepada Anda." aksi={tombolKeluar} kartu={false}>
            {errorMuat && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{errorMuat}</p>}
            {memuat ? <section className={kartu}><Pesan>Memuat laporan bimbingan…</Pesan></section> : laporan.length === 0 ? (
              <section className={kartu}><Pesan>Belum ada laporan dari peserta bimbingan.</Pesan></section>
            ) : (
              <div className="space-y-4">
                {laporan.map((item) => (
                  <article key={item.id} className={`${kartu} !p-5`}>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-bold">{item.user?.name || 'Peserta magang'}</p>
                        <p className="mt-1 text-xs text-neutral">{formatTanggal(item.date)} · {statusKehadiran[item.attendanceStatus] || item.attendanceStatus}</p>
                        {item.alasanIzin && <p className="mt-2 text-sm text-neutral">Alasan izin: {item.alasanIzin}</p>}
                        {(item.checkInAt || item.checkOutAt) && (
                          <p className="mt-2 text-xs leading-5 text-neutral">
                            Check-in {formatJam(item.checkInAt)} · Check-out {formatJam(item.checkOutAt)}
                          </p>
                        )}
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${kelasStatusPersetujuan[item.approvalStatus] || 'bg-slate-100 text-slate-700'}`}>
                        {statusPersetujuan[item.approvalStatus] || item.approvalStatus}
                      </span>
                    </div>
                    {item.problem ? (
                      <>
                        <p className="mt-4 text-xs font-semibold text-neutral">Aktivitas</p>
                        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{item.problem}</p>
                      </>
                    ) : <p className="mt-4 text-sm text-neutral">Laporan izin, tidak ada isian kegiatan.</p>}
                    {item.solving && (
                      <>
                        <p className="mt-3 text-xs font-semibold text-neutral">Rekomendasi</p>
                        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{item.solving}</p>
                      </>
                    )}
                    {item.kendala && <p className="mt-3 whitespace-pre-wrap break-words text-sm text-neutral">Kendala: {item.kendala}</p>}
                    {item.mentorFeedback && (
                      <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-3">
                        <p className="text-xs font-bold text-sky-900">Feedback yang tersimpan</p>
                        <p className="mt-1 whitespace-pre-wrap break-words text-sm text-sky-900">{item.mentorFeedback}</p>
                      </div>
                    )}
                    {['MENUNGGU', 'PERLU_TINDAKAN'].includes(item.approvalStatus) && (
                      <div className="mt-4">
                        <label htmlFor={`feedback-${item.id}`} className="mb-2 block text-sm font-semibold">Feedback untuk peserta</label>
                        <textarea
                          id={`feedback-${item.id}`}
                          value={feedbackPerLaporan[item.id] ?? item.mentorFeedback ?? ''}
                          onChange={(event) => setFeedbackPerLaporan((data) => ({ ...data, [item.id]: event.target.value }))}
                          rows={3}
                          maxLength={2000}
                          placeholder="Tulis catatan atau arahan untuk peserta..."
                          className={kelasTextarea}
                        />
                        <div className="mt-2 grid gap-2 sm:grid-cols-3">
                        {[
                          { label: 'Setujui', value: 'DISETUJUI', style: 'bg-emerald-700 hover:bg-emerald-800 text-white' },
                          { label: 'Tolak', value: 'DITOLAK', style: 'bg-red-700 hover:bg-red-800 text-white' },
                          { label: 'Perlu perbaikan', value: 'PERLU_TINDAKAN', style: 'border border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100' },
                        ].map((aksi) => (
                          <button key={aksi.value} type="button" disabled={meninjauLaporan === item.id} onClick={() => handleUbahPersetujuan(item.id, aksi.value)} className={`rounded-xl px-3 py-2.5 text-sm font-bold disabled:opacity-50 ${aksi.style}`}>
                            {meninjauLaporan === item.id ? 'Menyimpan…' : aksi.label}
                          </button>
                        ))}
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </Halaman>
        ) : (
          <Halaman judul={`Portal Mentor`} deskripsi={`Selamat datang, ${nama}. Pantau peserta dan laporan bimbingan Anda.`} aksi={tombolKeluar} kartu={false}>
            <section className="mb-5 rounded-3xl bg-gradient-to-br from-teal-800 to-emerald-700 p-5 text-white shadow-xl shadow-teal-900/15">
              <p className="text-xs font-bold tracking-widest text-teal-100">RUANG BIMBINGAN</p>
              <h2 className="mt-2 text-2xl font-extrabold">Halo, {nama}</h2>
              <p className="mt-2 text-sm leading-6 text-teal-50">Tinjau aktivitas peserta dan berikan keputusan atas laporan yang menunggu.</p>
              <button type="button" onClick={() => pindah('laporan')} className="mt-5 rounded-xl bg-white px-4 py-3 text-sm font-bold text-teal-900 hover:bg-teal-50">
                Tinjau laporan ({laporanMenunggu.length})
              </button>
            </section>

            {errorPesertaBimbingan && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{errorPesertaBimbingan}</p>}
            <section className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-teal-100 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold text-neutral">Peserta bimbingan</p>
                <p className="mt-2 text-2xl font-extrabold text-teal-800">{pesertaBimbingan.length}</p>
              </div>
              <div className="rounded-2xl border border-amber-100 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold text-neutral">Laporan menunggu</p>
                <p className="mt-2 text-2xl font-extrabold text-amber-700">{laporanMenunggu.length}</p>
              </div>
            </section>

            <section className="mt-4 rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm">
              <h2 className="font-bold">Peserta bimbingan dan tanggal mulai</h2>
              <p className="mt-1 text-xs leading-5 text-neutral">Periode kalender setiap peserta dimulai dari tanggal yang ditetapkan di sini.</p>
              {pesanTanggalMagang && <p role="status" className="mt-3 rounded-xl bg-teal-50 p-3 text-sm text-teal-800">{pesanTanggalMagang}</p>}
              {pesertaBimbingan.length === 0 ? (
                <p className="mt-3 text-sm leading-6 text-neutral">Belum ada peserta yang ditetapkan. Minta Admin menetapkan peserta melalui Manajemen Akun.</p>
              ) : (
                <ul className="mt-3 divide-y divide-base-300">
                  {pesertaBimbingan.map((peserta) => (
                    <li key={peserta.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{peserta.name}</p>
                          <p className="mt-1 text-xs text-neutral">@{peserta.username}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">{peserta._count.reports} laporan</span>
                      </div>
                      <div className="mt-3 flex flex-wrap items-end gap-2">
                        <label className="min-w-48 flex-1 text-xs font-semibold text-neutral">
                          Tanggal mulai magang
                          <input
                            type="date"
                            required
                            value={tanggalMulaiDraft[peserta.id] || ''}
                            onChange={(event) => setTanggalMulaiDraft((data) => ({ ...data, [peserta.id]: event.target.value }))}
                            className="mt-1 h-10 w-full rounded-lg border border-base-300 bg-base-100 px-3 text-sm text-base-content"
                          />
                        </label>
                        <button
                          type="button"
                          disabled={menyimpanTanggalUntuk === peserta.id}
                          onClick={() => handleSimpanTanggalMulaiMagang(peserta)}
                          className="h-10 rounded-lg bg-teal-800 px-4 text-sm font-bold text-white hover:bg-teal-900 disabled:opacity-50"
                        >
                          {menyimpanTanggalUntuk === peserta.id ? 'Menyimpan…' : 'Simpan tanggal'}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="mt-4 rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="font-bold">Menunggu tinjauan</h2>
                <button type="button" onClick={() => pindah('laporan')} className="text-sm font-bold text-primary hover:underline">Lihat semua</button>
              </div>
              {memuat ? <Pesan>Memuat laporan…</Pesan> : laporanMenunggu.length === 0 ? <p className="text-sm text-neutral">Tidak ada laporan yang menunggu.</p> : (
                <ul className="divide-y divide-base-300">
                  {laporanMenunggu.slice(0, 5).map((item) => (
                    <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                      <p className="text-sm font-bold">{item.user?.name || 'Peserta magang'}</p>
                      <p className="mt-1 text-xs text-neutral">{formatTanggal(item.date)}</p>
                      <p className="mt-2 line-clamp-2 text-sm">{item.problem}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </Halaman>
        )}
        <BottomNav aktif={menuAktif} onPindah={pindah} role={sesi.role} />
      </>
    )
  }

  return (
  <>
    {/* Semua tampilan Dashboard yang sudah ada */}
    {menuAktif === 'profil' && !profilSiap && (
      <Halaman judul="Edit Profil">
        <p className="text-sm text-neutral">Memuat profil…</p>
      </Halaman>
    )}

    {menuAktif === 'profil' && profilSiap && (
      <EditProfil
        profil={profil}
        role={sesi.role}
        onSimpan={handleSimpanProfil}
        onUnggahFoto={handleUnggahFotoProfil}
        onHapusFoto={handleHapusFotoProfil}
        onBatal={() => pindah('dashboard')}
        onLogout={onLogout}
      />
    )}

      
{menuAktif === 'dashboard' && sesi.role === 'USER' && (
  <Halaman
    judul={`Halo, ${nama} 👋`}
    deskripsi="Selamat datang kembali. siap belajar hari ini?"
    aksi={
      <button
        type="button"
        onClick={() => pindah('profil')}
        aria-label="Buka profil"
        className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-lg font-bold text-white shadow-md"
      >
        {profil.fotoProfilUrl ? (
          <img src={profil.fotoProfilUrl} alt="" className="h-full w-full object-cover" />
        ) : nama.charAt(0).toUpperCase()}
      </button>
    }
    kartu={false}
  >


{/* Identitas MagangHub RSI */}

{/* Header ringkas MagangHub */}
<section className="mb-5 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
  <img
    src="/logo-rsi.jpg"
    alt="Logo RSI Sultan Agung"
    className="h-12 w-12 shrink-0 rounded-xl object-contain"
  />

  <div className="min-w-0 flex-1">
    <p className="text-xs font-bold tracking-wide text-emerald-700">
      RSI SULTAN AGUNG BANJARBARU
    </p>
    <h2 className="mt-1 text-lg font-extrabold tracking-tight text-slate-900">
      MagangHub
    </h2>
    <p className="text-xs text-slate-500">
  {sesi.role === 'ADMIN'
    ? 'Portal Administrator'
    : sesi.role === 'MENTOR'
      ? 'Portal Mentor'
      : 'Portal Peserta Magang'}
</p>
  </div>
</section>

    {sesi.role === 'ADMIN' && (
  <button
    type="button"
    onClick={onManajemenAkun}
    className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
  >
    Manajemen Akun
  </button>
)}
    {/* Pengumuman */}
    <section className="mb-5 rounded-3xl border border-amber-200/70 bg-gradient-to-r from-amber-50 via-white to-orange-50 p-5 shadow-sm">
      <div className="flex items-start gap-3">
     
      <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-lg font-extrabold text-amber-700">
        !
      </span>
        <div className="min-w-0">
          <h2 className="font-bold text-orange-950">
            Pengumuman magang
          </h2>
          <p className="mt-1 text-sm leading-6 text-orange-900/80">
            Informasi dan pengumuman dari admin akan ditampilkan di sini.
          </p>
        </div>
      </div>
    </section>

    {/* Status kehadiran hari ini */}
 
<section className="overflow-hidden rounded-3xl border border-teal-100 bg-base-100 p-5 shadow-xl shadow-teal-950/5 sm:p-6">
  <div className="flex items-start justify-between gap-3">
    <div className="flex min-w-0 items-start gap-3">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Ikon nama="calendar" ukuran={23} />
      </span>

      <div>
        <h2 className="text-lg font-bold">Hari Ini</h2>
        <p className="mt-1 text-sm font-semibold">
          {new Date(`${sekarang}T12:00:00`).toLocaleDateString(
            'id-ID',
            {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            }
          )}
        </p>
        <p className="mt-1 text-xs leading-5 text-neutral">
          Periode magang 16–15
        </p>
      </div>
    </div>

    <span className="shrink-0 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
      Aktif
    </span>
  </div>

  <div
    className={`mx-auto mt-6 flex h-20 w-20 items-center justify-center rounded-full ${
      laporanHariIni
        ? 'bg-emerald-50 text-emerald-600'
        : 'bg-teal-50 text-teal-700'
    }`}
  >
    {laporanHariIni ? (
      <Ikon nama="check" ukuran={38} />
    ) : (
      <Ikon nama="clipboard" ukuran={38} />
    )}
  </div>

  <div className="mt-5 text-center">
    <h3 className="text-lg font-bold text-slate-900">
      {laporanHariIni
        ? 'Laporan hari ini sudah dikirim'
        : 'Belum ada laporan hari ini'}
    </h3>

    <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
      {laporanHariIni
        ? 'Status kehadiran dan persetujuan laporanmu ditampilkan di bawah.'
        : 'Catat aktivitas magangmu agar riwayat kehadiran tetap terbarui.'}
    </p>
  </div>

  {laporanHariIni && (
    <div className="mt-5 space-y-3 rounded-2xl bg-slate-50 p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-slate-600">
          Status kehadiran
        </span>

        <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-800">
          {statusKehadiran[laporanHariIni.attendanceStatus] ??
            laporanHariIni.attendanceStatus}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-slate-600">
          Persetujuan mentor
        </span>

        <span className="rounded-full bg-amber-100 px-3 py-1 text-right text-xs font-bold text-amber-800">
          {statusPersetujuan[laporanHariIni.approvalStatus] ??
            laporanHariIni.approvalStatus}
        </span>
      </div>
    </div>
  )}

  <button
    type="button"
    onClick={() => pindah('laporan')}
    className="mt-5 flex min-h-14 w-full items-center justify-between rounded-2xl bg-gradient-to-r from-blue-800 via-blue-700 to-teal-700 px-4 py-3 font-bold text-white shadow-lg shadow-blue-900/20 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0"
  >
    <span className="flex items-center gap-3">
      <Ikon nama="clipboard" ukuran={21} />
      {laporanHariIni
        ? 'Lihat Riwayat Laporan'
        : 'Isi Laporan Hari Ini'}
    </span>

    <span className="text-2xl leading-none">›</span>
  </button>

  <div className="mt-4 flex items-center justify-center gap-2 text-xs font-semibold text-neutral">
    <Ikon nama="clock" ukuran={15} />
    Waktu server mengikuti zona WITA (GMT+8)
  </div>
</section>


    {/* Ringkasan aktivitas */}
    <section className="mt-5 grid grid-cols-2 gap-3">
      <button
        type="button"
        onClick={() => pindah('laporan')}
className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-4 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
  >
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
          <Ikon nama="calendar" ukuran={19} />
        </span>
        <p className="mt-3 text-2xl font-extrabold">{total}</p>
        <p className="mt-1 text-xs text-neutral">Total laporan</p>
      </button>

      <button
        type="button"
        onClick={() => pindah('perkembangan')}
        className="rounded-2xl border border-base-300 bg-base-100 p-4 text-left transition hover:border-primary/40"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <Ikon nama="check" ukuran={19} />
        </span>
        <p className="mt-3 text-lg font-extrabold">
          {sudahHariIni ? 'Selesai' : 'Belum'}
        </p>
        <p className="mt-1 text-xs text-neutral">Laporan hari ini</p>
      </button>
    </section>

    {/* Laporan terbaru */}
    <section className={`${kartu} mt-5`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Laporan terbaru</h2>
        <button
          type="button"
          onClick={() => pindah('laporan')}
          className="text-sm font-bold text-primary hover:underline"
        >
          Lihat semua
        </button>
      </div>

      <DaftarLaporan
        data={laporan.slice(0, 3)}
        kosong={isiKosong}
        statusPersetujuan={statusPersetujuan}
        kelasStatusPersetujuan={kelasStatusPersetujuan}
      />
    </section>
  </Halaman>
)}


      {menuAktif === 'laporan' && sesi.role === 'USER' && (
        <Halaman
          judul={tabLaporanAktif === 'riwayat' ? 'Riwayat Kehadiran' : 'Isi Laporan Harian'}
          deskripsi={tabLaporanAktif === 'riwayat' ? 'Lihat kalender dan laporan magang yang sudah dibuat.' : 'Catat kehadiran dan aktivitas magang untuk tanggal yang dipilih.'}
          aksi={tombolKeluar}
          kartu={false}
        >
          <div role="group" aria-label="Pilih tampilan laporan" className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-base-200 p-1.5">
            <button
              type="button"
              aria-pressed={tabLaporanAktif === 'riwayat'}
              onClick={() => { setTabLaporanAktif('riwayat'); setPesanError('') }}
              className={`rounded-xl px-3 py-3 text-sm font-bold transition ${tabLaporanAktif === 'riwayat' ? 'bg-base-100 text-primary shadow-sm' : 'text-neutral hover:text-primary'}`}
            >
              Riwayat Kehadiran
            </button>
            <button
              type="button"
              aria-pressed={tabLaporanAktif === 'isi'}
              onClick={() => { setTabLaporanAktif('isi'); setPesanError(''); setPesanBerhasil('') }}
              className={`rounded-xl px-3 py-3 text-sm font-bold transition ${tabLaporanAktif === 'isi' ? 'bg-base-100 text-primary shadow-sm' : 'text-neutral hover:text-primary'}`}
            >
              Isi Laporan
            </button>
          </div>

          {tabLaporanAktif === 'riwayat' && pesanBerhasil && (
            <p role="status" className="mb-4 rounded-xl border border-primary/10 bg-primary/5 px-4 py-3 text-sm font-semibold text-primary">
              {pesanBerhasil}
            </p>
          )}

          {tabLaporanAktif === 'riwayat' && (
            <KalenderKehadiran
              key={profil.tanggalMulaiMagang || laporan[laporan.length - 1]?.date?.slice(0, 10) || 'belum-ada-tanggal-mulai'}
              laporan={laporan}
              kehadiran={kehadiran}
              onPilihTanggal={pilihTanggalRiwayat}
              onPerbaiki={mulaiPerbaikanLaporan}
              onCheckOut={handleCheckOut}
              checkOutDiproses={checkOutDiproses}
              pesanCheckOut={pesanCheckOut}
              errorCheckOut={errorCheckOut}
              tanggalHariIni={sekarang}
              tanggalMulaiMagang={profil.tanggalMulaiMagang}
            />
          )}

          {tabLaporanAktif === 'isi' && (
          <section className={kartu}>
            {tanggalMasaDepan ? (
              <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                Tanggal masa depan belum bisa dipilih untuk laporan.
              </div>
            ) : laporanPadaTanggal && !sedangMemperbaikiLaporan ? (
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold">Laporan tanggal ini sudah diisi</h2>
                    <p className="mt-1 text-sm text-neutral">{formatTanggal(laporanPadaTanggal.date)}</p>
                  </div>
                  <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                    {statusPersetujuan[laporanPadaTanggal.approvalStatus] || laporanPadaTanggal.approvalStatus}
                  </span>
                </div>
                <div className="mt-4 min-w-0 max-w-full rounded-xl bg-base-200/70 p-4">
                  <p className="text-xs font-semibold text-neutral">Status kehadiran</p>
                  <p className="mt-1 text-sm font-bold">
                    {statusKehadiran[laporanPadaTanggal.attendanceStatus] || laporanPadaTanggal.attendanceStatus}
                  </p>
                  {laporanPadaTanggal.alasanIzin && (
                    <>
                      <p className="mt-3 text-xs font-semibold text-neutral">Alasan izin</p>
                      <p className="mt-1 min-w-0 max-w-full whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]">{laporanPadaTanggal.alasanIzin}</p>
                    </>
                  )}
                  {laporanPadaTanggal.problem ? (
                    <>
                      <p className="mt-4 text-xs font-semibold text-neutral">Tugas / aktivitas</p>
                      <p className="mt-1 min-w-0 max-w-full whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]">{laporanPadaTanggal.problem}</p>
                    </>
                  ) : <p className="mt-4 text-sm text-neutral">Tidak ada isian kegiatan karena status izin.</p>}
                  {laporanPadaTanggal.solving && (
                    <>
                      <p className="mt-4 text-xs font-semibold text-neutral">Rekomendasi</p>
                      <p className="mt-1 min-w-0 max-w-full whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]">{laporanPadaTanggal.solving}</p>
                    </>
                  )}
                  {laporanPadaTanggal.kendala && (
                    <>
                      <p className="mt-4 text-xs font-semibold text-neutral">Kendala</p>
                      <p className="mt-1 min-w-0 max-w-full whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]">{laporanPadaTanggal.kendala}</p>
                    </>
                  )}
                  {kehadiranPadaTanggal && (
                    <p className="mt-3 text-xs text-neutral">
                      Check-in: {formatJam(kehadiranPadaTanggal.checkInAt)} · Check-out: {formatJam(kehadiranPadaTanggal.checkOutAt)}
                    </p>
                  )}
                </div>
                <p className="mt-4 text-xs leading-5 text-neutral">
                  {laporanPadaTanggal.approvalStatus === 'PERLU_TINDAKAN'
                    ? 'Mentor meminta perbaikan pada laporan ini. Perbaiki isinya lalu kirim ulang untuk ditinjau.'
                    : 'Formulir disembunyikan karena laporan untuk tanggal ini sudah tersimpan. Pilih tanggal lain untuk membuat laporan.'}
                </p>
                {laporanPadaTanggal.approvalStatus === 'PERLU_TINDAKAN' && (
                  <button
                    type="button"
                    onClick={() => mulaiPerbaikanLaporan(laporanPadaTanggal)}
                    className="mt-4 w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-content transition hover:opacity-90"
                  >
                    Perbaiki dan kirim ulang
                  </button>
                )}
                {kehadiranPadaTanggal &&
                  tanggal === sekarang &&
                  !kehadiranPadaTanggal.checkOutAt && (
                    <button
                      type="button"
                      disabled={checkOutDiproses === kehadiranPadaTanggal.id}
                      onClick={() => handleCheckOut(kehadiranPadaTanggal)}
                      className="mt-3 w-full rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800 disabled:opacity-50"
                    >
                      {checkOutDiproses === kehadiranPadaTanggal.id ? 'Mencatat check-out…' : 'Check-out sekarang'}
                    </button>
                  )}
              </div>
            ) : (
              <>
            <h2 className="mb-5 text-lg font-bold">{sedangMemperbaikiLaporan ? 'Perbaiki laporan' : 'Buat laporan'}</h2>

            <form onSubmit={handleSimpanLaporan} className="flex flex-col gap-5">
              <div>
                <label htmlFor="tanggal-laporan" className="mb-2 block text-sm font-semibold">
                  Tanggal laporan
                </label>
                <input
                  id="tanggal-laporan"
                  type="date"
                  value={tanggal}
                  max={sekarang}
                  min={profil.tanggalMulaiMagang || undefined}
                  disabled={sedangMemperbaikiLaporan}
                  onChange={(e) => setTanggal(e.target.value)}
                  className={kelasInput}
                />
                {sedangMemperbaikiLaporan && (
                  <p className="mt-1 text-xs text-neutral">Tanggal laporan tidak dapat diubah saat mengirim perbaikan.</p>
                )}
              </div>


              <div>
                <label htmlFor="status-kehadiran" className="mb-2 block text-sm font-semibold">
                  Status kehadiran
                </label>
                <select
                  id="status-kehadiran"
                  value={attendanceStatus}
                  onChange={(e) => {
                    const statusBaru = e.target.value
                    if (kehadiranPadaTanggal && statusBaru !== 'HADIR') {
                      setPesanError('Status tidak dapat diubah menjadi izin setelah check-in tercatat.')
                      return
                    }
                    setAttendanceStatus(statusBaru)
                    if (statusBaru !== 'IZIN_DENGAN_KETERANGAN') setAlasanIzin('')
                    if (statusBaru !== 'HADIR') {
                      setProblem('')
                      setSolving('')
                      setKendala('')
                    }
                  }}
                  className={kelasInput}
                >
                  <option value="HADIR">Hadir</option>
                  <option value="IZIN_DENGAN_KETERANGAN" disabled={Boolean(kehadiranPadaTanggal)}>Izin dengan keterangan</option>
                  <option value="IZIN_TANPA_KETERANGAN" disabled={Boolean(kehadiranPadaTanggal)}>Izin tanpa keterangan</option>
                  {sedangMemperbaikiLaporan && ['IZIN', 'TIDAK_HADIR'].includes(attendanceStatus) && (
                    <option value={attendanceStatus}>
                      {statusKehadiran[attendanceStatus]} (data lama)
                    </option>
                  )}
                </select>
              </div>

              {tanggal === sekarang && attendanceStatus === 'HADIR' && !sedangMemperbaikiLaporan && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                  <p className="text-sm font-bold text-emerald-900">Kehadiran hari ini</p>
                  {kehadiranPadaTanggal ? (
                    <>
                      <p className="mt-2 text-sm text-emerald-900">Check-in: <b>{formatJam(kehadiranPadaTanggal.checkInAt)}</b></p>
                      <p className="mt-1 text-sm text-emerald-900">Check-out: <b>{formatJam(kehadiranPadaTanggal.checkOutAt)}</b></p>
                      {!kehadiranPadaTanggal.checkOutAt && (
                        <button
                          type="button"
                          disabled={checkOutDiproses === kehadiranPadaTanggal.id}
                          onClick={() => handleCheckOut(kehadiranPadaTanggal)}
                          className="mt-3 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-sm font-bold text-emerald-800 disabled:opacity-50"
                        >
                          {checkOutDiproses === kehadiranPadaTanggal.id ? 'Mencatat check-out…' : 'Check-out sekarang'}
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="mt-1 text-xs leading-5 text-emerald-900">Catat waktu masuk sekarang. Tidak perlu mengisi tugas terlebih dahulu; laporan kegiatan bisa dikirim nanti.</p>
                      <button
                        type="button"
                        disabled={checkOutDiproses === 'check-in'}
                        onClick={handleCheckIn}
                        className="mt-3 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
                      >
                        {checkOutDiproses === 'check-in' ? 'Mencatat check-in…' : 'Check-in sekarang'}
                      </button>
                    </>
                  )}
                  {pesanCheckOut && <p role="status" className="mt-2 text-xs font-semibold text-emerald-900">{pesanCheckOut}</p>}
                  {errorCheckOut && <p role="alert" className="mt-2 text-xs font-semibold text-red-700">{errorCheckOut}</p>}
                </div>
              )}

              {attendanceStatus === 'IZIN_DENGAN_KETERANGAN' && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                  <label htmlFor="alasan-izin" className="mb-2 block text-sm font-semibold">
                    Alasan izin
                  </label>
                  <textarea
                    id="alasan-izin"
                    value={alasanIzin}
                    onChange={(e) => setAlasanIzin(e.target.value)}
                    placeholder="Tuliskan alasan izin..."
                    rows={2}
                    required
                    className={kelasTextarea}
                  />
                  <p className="mt-3 text-xs leading-5 text-amber-900">
                    Mohon kirimkan bukti izin kepada mentor melalui kontak yang sudah ditentukan.
                  </p>
                </div>
              )}

              {attendanceStatus === 'HADIR' ? (
              <>
              <div>
                <label htmlFor="problem-laporan" className="mb-2 block text-sm font-semibold">
                  Tugas / aktivitas yang dikerjakan
                </label>
                <textarea
                  id="problem-laporan"
                  value={problem}
                  onChange={(e) => setProblem(e.target.value)}
                  placeholder="Jelaskan tugas atau aktivitas yang dikerjakan..."
                  minLength={50}
                  rows={2}
                  className={kelasTextarea}
                />
                <p className="mt-1 text-xs text-neutral">{hitungKarakter(problem)}/50 karakter</p>
              </div>

              <div>
                <label htmlFor="solving-laporan" className="mb-2 block text-sm font-semibold">
                  Rekomendasi
                </label>
                <textarea
                  id="solving-laporan"
                  value={solving}
                  onChange={(e) => setSolving(e.target.value)}
                  placeholder="Tuliskan rekomendasi atau langkah lanjutan..."
                  minLength={50}
                  rows={2}
                  className={kelasTextarea}
                />
                <p className="mt-1 text-xs text-neutral">{hitungKarakter(solving)}/50 karakter</p>
              </div>

              <div>
                <label htmlFor="kendala-laporan" className="mb-2 block text-sm font-semibold">
                  Kendala
                  <span className="ml-1 font-normal text-neutral">(opsional, minimal 50 karakter jika diisi)</span>
                </label>
                <textarea
                  id="kendala-laporan"
                  value={kendala}
                  onChange={(e) => setKendala(e.target.value)}
                  placeholder="Kendala yang masih ada, jika ada..."
                  minLength={50}
                  rows={2}
                  className={kelasTextarea}
                />
                <p className="mt-1 text-xs text-neutral">{hitungKarakter(kendala)} karakter</p>
              </div>
              </>
              ) : (
                <p className="rounded-xl border border-base-300 bg-base-200/60 px-4 py-3 text-xs leading-5 text-neutral">
                  Isian kegiatan, rekomendasi, dan kendala tidak diperlukan untuk status izin.
                </p>
              )}

              {pesanError && (
                <p
                  role="alert"
                  className="rounded-xl border border-error/20 bg-error/5 px-4 py-3 text-sm font-medium text-error"
                >
                  {pesanError}
                </p>
              )}

              {pesanBerhasil && (
                <p
                  role="status"
                  className="rounded-xl border border-primary/10 bg-primary/5 px-4 py-3 text-sm font-semibold text-primary"
                >
                  {pesanBerhasil}
                </p>
              )}

              <button
                type="submit"
                disabled={menyimpan}
                className="btn btn-primary h-12 min-h-12 w-full rounded-xl border-0 text-sm font-bold shadow-lg shadow-primary/20"
              >
                {menyimpan && <span className="loading loading-spinner loading-sm" />}
                {menyimpan
                  ? (sedangMemperbaikiLaporan ? 'Mengirim perbaikan…' : 'Menyimpan…')
                  : (sedangMemperbaikiLaporan
                    ? 'Kirim ulang untuk ditinjau'
                    : 'Simpan laporan')}
              </button>
              {sedangMemperbaikiLaporan && (
                <button
                  type="button"
                  disabled={menyimpan}
                  onClick={() => {
                    setLaporanSedangDiedit(null)
                    setProblem('')
                    setSolving('')
                    setKendala('')
                    setPesanError('')
                  }}
                  className="min-h-11 rounded-xl border border-base-300 px-4 text-sm font-semibold transition hover:bg-base-200 disabled:opacity-50"
                >
                  Batal memperbaiki
                </button>
              )}
            </form>
              </>
            )}
          </section>
          )}

          {tabLaporanAktif === 'riwayat' && (
          <section className={`${kartu} mt-5`}>
            <h2 className="mb-4 text-lg font-bold">Riwayat laporan</h2>

            <div className="relative mb-4">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-neutral">
                <Ikon nama="search" ukuran={18} />
              </span>
              <input
                type="search"
                value={pencarian}
                onChange={(e) => setPencarian(e.target.value)}
                placeholder="Cari laporan..."
                aria-label="Cari laporan"
                className={`${kelasInput} pl-10`}
              />
            </div>

            <DaftarLaporan
              data={laporanTampil}
              kosong={laporan.length === 0 ? isiKosong : 'Laporan tidak ditemukan.'}
              statusPersetujuan={statusPersetujuan}
              kelasStatusPersetujuan={kelasStatusPersetujuan}
            />

            <p className="mt-4 text-xs text-neutral">
              Menampilkan {laporanTampil.length} dari {total} laporan
            </p>
          </section>
          )}
        </Halaman>
      )}
      {menuAktif === 'perkembangan' && sesi.role === 'USER' && (
        <Perkembangan laporan={laporan} totalLaporan={total} />
      )}
      <BottomNav aktif={menuAktif} onPindah={pindah} role={sesi.role} />
    </>
  )
}
