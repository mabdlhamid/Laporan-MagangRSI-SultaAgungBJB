
import { useMemo, useState } from 'react'

const namaBulan = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

const hari = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

const labelKehadiran = {
  HADIR: 'Hadir',
  IZIN: 'Izin (data lama)',
  IZIN_DENGAN_KETERANGAN: 'Izin dengan keterangan',
  IZIN_TANPA_KETERANGAN: 'Izin tanpa keterangan',
  TIDAK_HADIR: 'Tidak hadir (data lama)',
}

function formatJam(iso) {
  if (!iso) return 'Belum tercatat'
  return `${new Date(iso).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Makassar',
  })} WITA`
}

function buatTanggal(tahun, bulan, tanggal) {
  return new Date(tahun, bulan, tanggal, 12)
}

function formatISO(date) {
  const tahun = date.getFullYear()
  const bulan = String(date.getMonth() + 1).padStart(2, '0')
  const tanggal = String(date.getDate()).padStart(2, '0')
  return `${tahun}-${bulan}-${tanggal}`
}

function tanggalSiklus(tahun, bulan, hariMulai) {
  const hariTerakhir = new Date(tahun, bulan + 1, 0, 12).getDate()
  return buatTanggal(tahun, bulan, Math.min(hariMulai, hariTerakhir))
}

function periodeDariTanggal(date, hariMulai) {
  let mulai = tanggalSiklus(date.getFullYear(), date.getMonth(), hariMulai)
  if (mulai > date) mulai = tanggalSiklus(date.getFullYear(), date.getMonth() - 1, hariMulai)
  const periodeBerikutnya = tanggalSiklus(mulai.getFullYear(), mulai.getMonth() + 1, hariMulai)
  const selesai = buatTanggal(periodeBerikutnya.getFullYear(), periodeBerikutnya.getMonth(), periodeBerikutnya.getDate() - 1)
  return { mulai, selesai }
}

function ikonStatus(laporan, kehadiran) {
  if (!laporan) {
    return kehadiran
      ? { simbol: '✓', warna: 'text-teal-600', label: 'Check-in tercatat' }
      : null
  }

  if (laporan.approvalStatus === 'DITOLAK') {
    return { simbol: '×', warna: 'text-red-600', label: 'Ditolak' }
  }

  if (laporan.approvalStatus === 'PERLU_TINDAKAN') {
    return { simbol: '▲', warna: 'text-amber-600', label: 'Perlu tindakan' }
  }

  if (laporan.approvalStatus === 'DISETUJUI') {
    if (['IZIN', 'IZIN_DENGAN_KETERANGAN', 'IZIN_TANPA_KETERANGAN'].includes(laporan.attendanceStatus)) {
      return { simbol: '−', warna: 'text-emerald-600', label: 'Izin disetujui' }
    }

    if (laporan.attendanceStatus === 'TIDAK_HADIR') {
      return { simbol: '×', warna: 'text-red-600', label: 'Tidak hadir' }
    }

    return { simbol: '✓', warna: 'text-emerald-600', label: 'Hadir disetujui' }
  }

  return { simbol: '●', warna: 'text-sky-600', label: 'Menunggu persetujuan' }
}

export default function KalenderKehadiran({ laporan = [], kehadiran = [], onPilihTanggal, onPerbaiki, onCheckOut, checkOutDiproses, pesanCheckOut, errorCheckOut, tanggalHariIni, tanggalMulaiMagang }) {
  const hariIniISO = tanggalHariIni || formatISO(new Date())
  const tanggalAwalLaporan = useMemo(() => {
    if (tanggalMulaiMagang) return tanggalMulaiMagang.slice(0, 10)
    const tanggalLaporan = laporan
      .map((item) => item.date?.slice(0, 10))
      .filter(Boolean)
      .sort()
    return tanggalLaporan[0] || ''
  }, [laporan, tanggalMulaiMagang])
  const tanggalAcuan = tanggalAwalLaporan && tanggalAwalLaporan > hariIniISO
    ? tanggalAwalLaporan
    : hariIniISO
  const awalMagangDate = tanggalAwalLaporan
    ? new Date(`${tanggalAwalLaporan}T12:00:00`)
    : new Date(`${hariIniISO}T12:00:00`)
  const hariMulai = awalMagangDate.getDate()
  const [acuan, setAcuan] = useState(() =>
    periodeDariTanggal(new Date(`${tanggalAcuan}T12:00:00`), hariMulai).mulai
  )
  const [tanggalDipilih, setTanggalDipilih] = useState(tanggalAcuan)

  const periode = useMemo(() => {
    const mulai = acuan
    const periodeBerikutnya = tanggalSiklus(acuan.getFullYear(), acuan.getMonth() + 1, hariMulai)
    const selesai = buatTanggal(periodeBerikutnya.getFullYear(), periodeBerikutnya.getMonth(), periodeBerikutnya.getDate() - 1)
    const jumlahHari = Math.round((selesai - mulai) / 86400000) + 1

    const offset = (mulai.getDay() + 6) % 7
    const sel = []

    for (let i = 0; i < offset; i++) sel.push(null)

    for (let i = 0; i < jumlahHari; i++) {
      sel.push(buatTanggal(mulai.getFullYear(), mulai.getMonth(), mulai.getDate() + i))
    }

    while (sel.length % 7 !== 0) sel.push(null)

    return { mulai, selesai, sel }
  }, [acuan, hariMulai])

  const laporanPerTanggal = useMemo(() => {
    const hasil = {}

    for (const item of laporan) {
      if (item.date) hasil[item.date.slice(0, 10)] = item
    }

    return hasil
  }, [laporan])

  const kehadiranPerTanggal = useMemo(() => {
    const hasil = {}
    for (const item of kehadiran) {
      if (item.date) hasil[item.date.slice(0, 10)] = item
    }
    return hasil
  }, [kehadiran])

  const tanggalAktif = laporanPerTanggal[tanggalDipilih]
  const kehadiranAktif = kehadiranPerTanggal[tanggalDipilih]
  const periodeAwalISO = formatISO(periode.mulai)
  const tanggalAwalPeriode = tanggalAwalLaporan && tanggalAwalLaporan > periodeAwalISO
    ? new Date(`${tanggalAwalLaporan}T12:00:00`)
    : periode.mulai
  const tanggalMulai = `${tanggalAwalPeriode.getDate()} ${namaBulan[tanggalAwalPeriode.getMonth()]}`
  const tanggalSelesai = `${periode.selesai.getDate()} ${namaBulan[periode.selesai.getMonth()]} ${periode.selesai.getFullYear()}`
  const periodePalingAwal = tanggalAwalLaporan ? tanggalAwalLaporan : ''

  function pilihTanggal(date) {
    const iso = formatISO(date)
    setTanggalDipilih(iso)
    onPilihTanggal?.(iso)
  }

  function geserPeriode(jumlah) {
    const baru = tanggalSiklus(acuan.getFullYear(), acuan.getMonth() + jumlah, hariMulai)
    setAcuan(baru)
    setTanggalDipilih(formatISO(baru))
    onPilihTanggal?.(formatISO(baru))
  }

  return (
    <section className="rounded-3xl border border-white/80 bg-base-100 p-5 shadow-xl shadow-slate-300/30 sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Riwayat Kehadiran</h2>
          <p className="mt-1 text-sm text-neutral">
            {tanggalMulai} – {tanggalSelesai}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => geserPeriode(-1)}
            disabled={Boolean(periodePalingAwal && periodeAwalISO <= periodePalingAwal)}
            aria-label="Periode sebelumnya"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-base-300 hover:bg-base-200 disabled:cursor-not-allowed disabled:opacity-40"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => geserPeriode(1)}
            aria-label="Periode berikutnya"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-base-300 hover:bg-base-200"
          >
            ›
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {hari.map((nama) => (
          <div key={nama} className="py-2 text-xs font-semibold text-neutral">
            {nama}
          </div>
        ))}

        {periode.sel.map((date, index) => {
          if (!date) return <div key={`kosong-${index}`} />

          const iso = formatISO(date)
          const status = ikonStatus(laporanPerTanggal[iso], kehadiranPerTanggal[iso])
          const dipilih = iso === tanggalDipilih
          const hariIni = iso === hariIniISO
          const tanggalMasaDepan = iso > hariIniISO
          const sebelumMagang = Boolean(tanggalAwalLaporan && iso < tanggalAwalLaporan)

          return (
            <button
              key={iso}
              type="button"
              onClick={() => pilihTanggal(date)}
              disabled={tanggalMasaDepan || sebelumMagang}
              aria-label={`${iso}${status ? `, ${status.label}` : ', belum ada laporan'}`}
              aria-disabled={tanggalMasaDepan || sebelumMagang}
              className={`relative flex min-h-12 flex-col items-center justify-center rounded-xl text-sm transition ${
                dipilih
                  ? 'bg-primary text-white'
                  : 'hover:bg-base-200'
                } ${hariIni && !dipilih ? 'ring-1 ring-primary' : ''} ${tanggalMasaDepan || sebelumMagang ? 'cursor-not-allowed opacity-40 hover:bg-transparent' : ''}`}
            >
              <span>{date.getDate()}</span>
              {status && (
                <span className={`text-xs font-bold ${dipilih ? 'text-white' : status.warna}`}>
                  {status.simbol}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-xs text-neutral">
        <span><b className="text-sky-600">●</b> Menunggu persetujuan</span>
        <span><b className="text-emerald-600">✓</b> Disetujui</span>
        <span><b className="text-red-600">×</b> Ditolak / tidak hadir</span>
        <span><b className="text-amber-600">▲</b> Perlu tindakan</span>
        <span><b className="text-teal-600">✓</b> Check-in tercatat</span>
      </div>

      <div className="mt-5 min-w-0 max-w-full rounded-2xl bg-base-200/70 p-4">
        {pesanCheckOut && <p role="status" className="mb-3 rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">{pesanCheckOut}</p>}
        {errorCheckOut && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">{errorCheckOut}</p>}
        <p className="text-sm font-bold">
          {new Date(`${tanggalDipilih}T12:00:00`).toLocaleDateString('id-ID', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </p>

        {tanggalAktif || kehadiranAktif ? (
          <>
            {tanggalAktif && <p className="mt-2 text-sm">
              Status: {labelKehadiran[tanggalAktif.attendanceStatus] || tanggalAktif.attendanceStatus || 'Hadir'}
            </p>}
            {tanggalAktif?.alasanIzin && (
              <p className="mt-1 min-w-0 max-w-full whitespace-pre-wrap text-sm text-neutral [overflow-wrap:anywhere]">
                Alasan izin: {tanggalAktif.alasanIzin}
              </p>
            )}
            {tanggalAktif?.problem ? (
              <p className="mt-1 min-w-0 max-w-full whitespace-pre-wrap text-sm text-neutral [overflow-wrap:anywhere]">
                {tanggalAktif.problem}
              </p>
            ) : tanggalAktif ? (
              <p className="mt-1 text-sm text-neutral">Tidak ada isian kegiatan karena status izin.</p>
            ) : null}
            {tanggalAktif && <p className="mt-2 text-xs text-neutral">
              Persetujuan: {tanggalAktif.approvalStatus || 'MENUNGGU'}
            </p>}
            {kehadiranAktif && (
              <div className="mt-3 rounded-xl border border-base-300 bg-base-100 p-3 text-sm">
                <p>Check-in: <b>{formatJam(kehadiranAktif.checkInAt)}</b></p>
                <p className="mt-1">Check-out: <b>{formatJam(kehadiranAktif.checkOutAt)}</b></p>
              </div>
            )}
            {!tanggalAktif && kehadiranAktif && (
              <p className="mt-2 text-sm text-neutral">Check-in tercatat. Laporan tugas bisa diisi nanti dari menu Isi Laporan.</p>
            )}
            {tanggalAktif?.mentorFeedback && (
              <div className="mt-3 rounded-xl border border-sky-200 bg-sky-50 p-3">
                <p className="text-xs font-bold text-sky-900">Feedback mentor</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-sky-900">{tanggalAktif.mentorFeedback}</p>
              </div>
            )}
            {tanggalAktif?.approvalStatus === 'PERLU_TINDAKAN' && onPerbaiki && (
              <button
                type="button"
                onClick={() => onPerbaiki(tanggalAktif)}
                className="mt-4 w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-content transition hover:opacity-90"
              >
                Perbaiki dan kirim ulang
              </button>
            )}
            {tanggalDipilih === hariIniISO &&
              kehadiranAktif && !kehadiranAktif.checkOutAt && onCheckOut && (
                <button
                  type="button"
                  disabled={checkOutDiproses === kehadiranAktif.id}
                  onClick={() => onCheckOut(kehadiranAktif)}
                  className="mt-4 w-full rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800 disabled:opacity-50"
                >
                  {checkOutDiproses === kehadiranAktif.id ? 'Mencatat check-out…' : 'Check-out sekarang'}
                </button>
              )}
          </>
        ) : (
          <p className="mt-2 text-sm text-neutral">
            Belum ada laporan pada tanggal ini.
          </p>
        )}
      </div>
    </section>
  )
}
