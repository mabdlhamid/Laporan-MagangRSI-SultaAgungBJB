import Halaman from '../components/Halaman.jsx'

const labelKehadiran = {
  HADIR: 'Hadir',
  IZIN_DENGAN_KETERANGAN: 'Izin dengan keterangan',
  IZIN_TANPA_KETERANGAN: 'Izin tanpa keterangan',
  IZIN: 'Izin (data lama)',
  TIDAK_HADIR: 'Tidak hadir (data lama)',
}

const labelPersetujuan = {
  MENUNGGU: 'Menunggu persetujuan',
  DISETUJUI: 'Disetujui mentor',
  DITOLAK: 'Ditolak',
  PERLU_TINDAKAN: 'Perlu perbaikan',
}

const warnaPersetujuan = {
  MENUNGGU: 'bg-amber-100 text-amber-800',
  DISETUJUI: 'bg-emerald-100 text-emerald-800',
  DITOLAK: 'bg-red-100 text-red-800',
  PERLU_TINDAKAN: 'bg-sky-100 text-sky-800',
}

function formatTanggal(iso) {
  return new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export default function Perkembangan({ laporan = [], totalLaporan }) {
  const kehadiran = laporan.reduce(
    (jumlah, item) => {
      if (Object.hasOwn(jumlah, item.attendanceStatus)) {
        jumlah[item.attendanceStatus] += 1
      }
      return jumlah
    },
    {
      HADIR: 0,
      IZIN_DENGAN_KETERANGAN: 0,
      IZIN_TANPA_KETERANGAN: 0,
      IZIN: 0,
      TIDAK_HADIR: 0,
    }
  )

  const persetujuan = laporan.reduce(
    (jumlah, item) => {
      if (Object.hasOwn(jumlah, item.approvalStatus)) {
        jumlah[item.approvalStatus] += 1
      }
      return jumlah
    },
    { MENUNGGU: 0, DISETUJUI: 0, DITOLAK: 0, PERLU_TINDAKAN: 0 }
  )

  const laporanTerbaru = [...laporan]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5)

  const totalTercatat = totalLaporan ?? laporan.length
  const statusKehadiranTampil = Object.entries(labelKehadiran).filter(
    ([status]) =>
      ['HADIR', 'IZIN_DENGAN_KETERANGAN', 'IZIN_TANPA_KETERANGAN'].includes(status) ||
      kehadiran[status] > 0
  )

  return (
    <Halaman
      judul="Perkembangan Peserta"
      deskripsi="Ringkasan kehadiran dan perkembangan laporan magang berdasarkan isian Anda."
      kartu={false}
    >
      <section className="mb-4 rounded-3xl bg-gradient-to-br from-teal-800 to-emerald-700 p-5 text-white shadow-lg shadow-teal-900/10">
        <p className="text-sm font-semibold text-teal-100">Total laporan yang sudah dibuat</p>
        <p className="mt-2 text-4xl font-extrabold">{totalTercatat}</p>
        <p className="mt-2 text-xs text-teal-100">Data diambil dari laporan kegiatan magang Anda.</p>
      </section>

      <section className="rounded-3xl border border-base-300 bg-base-100 p-5 shadow-sm">
        <h2 className="font-bold">Rekap kehadiran</h2>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
          {statusKehadiranTampil.map(([status, label]) => (
            <div key={status} className="rounded-2xl bg-base-200/70 p-3 sm:p-4">
              <p className="text-xs font-semibold text-neutral">{label}</p>
              <p className="mt-2 text-2xl font-extrabold">{kehadiran[status]}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-4 rounded-3xl border border-base-300 bg-base-100 p-5 shadow-sm">
        <h2 className="font-bold">Status persetujuan mentor</h2>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {Object.entries(labelPersetujuan).map(([status, label]) => (
            <div key={status} className="rounded-2xl bg-base-200/70 p-3 sm:p-4">
              <p className="text-xs font-semibold text-neutral">{label}</p>
              <p className="mt-2 text-2xl font-extrabold">{persetujuan[status]}</p>
            </div>
          ))}
        </div>
        {totalTercatat > laporan.length && (
          <p className="mt-3 text-xs leading-5 text-neutral">
            Rekap status dihitung dari {laporan.length} laporan terbaru yang dimuat dari total {totalTercatat} laporan.
          </p>
        )}
      </section>

      <section className="mt-4 rounded-3xl border border-base-300 bg-base-100 p-5 shadow-sm">
        <h2 className="mb-3 font-bold">Aktivitas terbaru</h2>
        {laporanTerbaru.length === 0 ? (
          <p className="py-5 text-center text-sm text-neutral">
            Belum ada laporan untuk ditampilkan. Laporan yang Anda isi akan muncul di sini.
          </p>
        ) : (
          <ul className="divide-y divide-base-300">
            {laporanTerbaru.map((item) => (
              <li key={item.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold">{formatTanggal(item.date)}</p>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${warnaPersetujuan[item.approvalStatus] || 'bg-slate-100 text-slate-700'}`}>
                    {labelPersetujuan[item.approvalStatus] || item.approvalStatus}
                  </span>
                </div>
                <p className="mt-2 text-xs font-semibold text-neutral">
                  Kehadiran: {labelKehadiran[item.attendanceStatus] || item.attendanceStatus}
                </p>
                {item.problem && (
                  <p className="mt-2 min-w-0 whitespace-pre-wrap text-sm leading-6 [overflow-wrap:anywhere]">
                    {item.problem}
                  </p>
                )}
                {item.alasanIzin && (
                  <p className="mt-2 min-w-0 whitespace-pre-wrap text-xs leading-5 text-neutral [overflow-wrap:anywhere]">
                    Alasan izin: {item.alasanIzin}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </Halaman>
  )
}
