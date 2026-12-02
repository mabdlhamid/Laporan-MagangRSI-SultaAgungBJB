
import { useEffect, useRef, useState } from 'react'
import Halaman from '../components/Halaman.jsx'

const kelasInput =
  'h-12 w-full rounded-xl border border-base-300 bg-base-100 px-4 text-sm outline-none transition placeholder:text-neutral/70 focus:border-primary focus:ring-4 focus:ring-primary/10'

const kolom = [
  { name: 'nama', label: 'Nama lengkap', placeholder: 'Nama lengkap kamu' },
  { name: 'email', label: 'Email', type: 'email', placeholder: 'nama@email.com' },
  { name: 'telepon', label: 'No. telepon', type: 'tel', opsional: true, placeholder: '08xxxxxxxxxx' },
  { name: 'institusi', label: 'Asal institusi', opsional: true, placeholder: 'Universitas / sekolah' },
  { name: 'jurusan', label: 'Jurusan', opsional: true, placeholder: 'Contoh: Teknik Informatika' },
  { name: 'divisi', label: 'Divisi penempatan', opsional: true, placeholder: 'Contoh: Web Development' },
]

const kolomMentor = [
  { name: 'nama', label: 'Nama lengkap', placeholder: 'Nama lengkap kamu' },
  { name: 'email', label: 'Email', type: 'email', placeholder: 'nama@email.com' },
  { name: 'telepon', label: 'No. telepon', type: 'tel', opsional: true, placeholder: '08xxxxxxxxxx' },
  { name: 'institusi', label: 'Institusi kerja', opsional: true, placeholder: 'Nama instansi' },
  { name: 'divisi', label: 'Unit / Divisi', opsional: true, placeholder: 'Contoh: Pembimbing Teknologi Informasi' },
]

const kolomAdmin = kolom.slice(0, 3)

function NilaiProfil({ label, nilai }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-base-300 py-3 last:border-0">
      <span className="text-sm text-neutral">{label}</span>
      <span className="max-w-[60%] break-words text-right text-sm font-semibold">
        {nilai || 'Belum diisi'}
      </span>
    </div>
  )
}

function Field({ id, label, opsional, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        {label}
        {opsional && (
          <span className="ml-1 font-normal text-neutral">(opsional)</span>
        )}
      </label>
      {children}
      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-error">
          {error}
        </p>
      )}
    </div>
  )
}

export default function EditProfil({
  profil,
  role = 'USER',
  jumlahPesertaBimbingan = 0,
  onSimpan,
  onUnggahFoto,
  onHapusFoto,
  onBatal,
  onLogout,
}) {
  const [sedangEdit, setSedangEdit] = useState(false)
  const [form, setForm] = useState({
    nama: profil.nama || '',
    email: profil.email || '',
    telepon: profil.telepon || '',
    institusi: profil.institusi || '',
    jurusan: profil.jurusan || '',
    divisi: profil.divisi || '',
    bio: profil.bio || '',
  })
  const [error, setError] = useState({})
  const [berhasil, setBerhasil] = useState(false)
  const [menyimpan, setMenyimpan] = useState(false)
  const [fotoFile, setFotoFile] = useState(null)
  const [fotoPreview, setFotoPreview] = useState(profil.fotoProfilUrl || '')
  const [fotoError, setFotoError] = useState('')
  const [fotoBerhasil, setFotoBerhasil] = useState('')
  const [mengunggahFoto, setMengunggahFoto] = useState(false)
  const inputFotoRef = useRef(null)

  useEffect(() => {
    if (!fotoPreview.startsWith('blob:')) return undefined
    return () => URL.revokeObjectURL(fotoPreview)
  }, [fotoPreview])

  const labelPeran = role === 'ADMIN'
    ? 'Administrator'
    : role === 'MENTOR'
      ? 'Mentor'
      : 'Peserta Magang'
  const judulAkun = role === 'USER' ? 'Akun Peserta' : `Akun ${labelPeran}`
  const judulInformasi = role === 'USER'
    ? 'Informasi Magang'
    : role === 'MENTOR'
      ? 'Informasi Pembimbing'
      : 'Informasi Administrator'
  const kolomUntukRole = role === 'MENTOR'
    ? kolomMentor
    : role === 'ADMIN'
      ? kolomAdmin
      : kolom
  const nama = profil.nama || 'Pengguna'
  const inisial = (nama.trim().charAt(0) || '?').toUpperCase()

  function mulaiEdit() {
    setForm({
      nama: profil.nama || '',
      email: profil.email || '',
      telepon: profil.telepon || '',
      institusi: profil.institusi || '',
      jurusan: profil.jurusan || '',
      divisi: profil.divisi || '',
      bio: profil.bio || '',
    })
    setError({})
    setBerhasil(false)
    setSedangEdit(true)
  }

  function ubah(e) {
    const { name, value } = e.target
    setForm((sebelumnya) => ({ ...sebelumnya, [name]: value }))
    setBerhasil(false)
  }

  function pilihFoto(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFotoFile(null)
      setFotoPreview(profil.fotoProfilUrl || '')
      setFotoError('Foto harus berformat JPG, PNG, atau WebP.')
      setFotoBerhasil('')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setFotoFile(null)
      setFotoPreview(profil.fotoProfilUrl || '')
      setFotoError('Ukuran foto maksimal 2 MB.')
      setFotoBerhasil('')
      return
    }

    setFotoFile(file)
    setFotoPreview(URL.createObjectURL(file))
    setFotoError('')
    setFotoBerhasil('')
  }

  async function simpanFoto() {
    if (!fotoFile || !onUnggahFoto) return
    setMengunggahFoto(true)
    setFotoError('')
    setFotoBerhasil('')

    try {
      const profilBaru = await onUnggahFoto(fotoFile)
      setFotoPreview(profilBaru.fotoProfilUrl || '')
      setFotoFile(null)
      setFotoBerhasil('Foto profil berhasil disimpan.')
    } catch (err) {
      if (err.status === 401) onLogout()
      else setFotoError(err.message || 'Gagal mengunggah foto profil.')
    } finally {
      setMengunggahFoto(false)
    }
  }

  async function hapusFoto() {
    if (!onHapusFoto || !window.confirm('Hapus foto profil?')) return
    setMengunggahFoto(true)
    setFotoError('')
    setFotoBerhasil('')

    try {
      const profilBaru = await onHapusFoto()
      setFotoPreview(profilBaru.fotoProfilUrl || '')
      setFotoFile(null)
      setFotoBerhasil('Foto profil berhasil dihapus.')
    } catch (err) {
      if (err.status === 401) onLogout()
      else setFotoError(err.message || 'Gagal menghapus foto profil.')
    } finally {
      setMengunggahFoto(false)
    }
  }

  function validasi() {
    const hasil = {}

    if (!form.nama.trim()) {
      hasil.nama = 'Nama lengkap wajib diisi.'
    }

    if (!form.email.trim()) {
      hasil.email = 'Email wajib diisi.'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      hasil.email = 'Format email tidak valid.'
    }

    if (form.telepon.trim() && !/^[0-9+\-\s]{8,16}$/.test(form.telepon.trim())) {
      hasil.telepon = 'Nomor telepon tidak valid.'
    }

    return hasil
  }

  async function handleSubmit(e) {
    e.preventDefault()

    const hasil = validasi()
    setError(hasil)

    if (Object.keys(hasil).length > 0) return

    setMenyimpan(true)

    try {
      await onSimpan({
        nama: form.nama.trim(),
        email: form.email.trim(),
        telepon: form.telepon.trim(),
        institusi: form.institusi.trim(),
        jurusan: form.jurusan.trim(),
        divisi: form.divisi.trim(),
        bio: form.bio.trim(),
      })

      setBerhasil(true)
      setSedangEdit(false)
    } catch (err) {
      setError({ umum: err.message || 'Gagal menyimpan profil.' })
    } finally {
      setMenyimpan(false)
    }
  }

  return (
    <Halaman
      judul={sedangEdit ? 'Edit Profil' : judulAkun}
      deskripsi={
        sedangEdit
          ? role === 'USER'
            ? 'Perbarui data diri dan informasi magang kamu.'
            : `Perbarui data diri dan informasi profil ${labelPeran.toLowerCase()} kamu.`
          : role === 'USER'
            ? 'Kelola informasi akun dan program magang kamu.'
            : `Kelola informasi akun ${labelPeran.toLowerCase()} kamu.`
      }
      kartu={false}
    >
      {!sedangEdit ? (
        <div className="space-y-5">
          {berhasil && (
            <p
              role="status"
              className="rounded-xl border border-success/20 bg-success/5 px-4 py-3 text-sm font-semibold text-success"
            >
              Profil berhasil disimpan.
            </p>
          )}

          {/* Kartu identitas menampilkan peran dari sesi login */}
          <section className="rounded-3xl border border-base-300/70 bg-base-100 p-5 shadow-lg shadow-slate-200/40 sm:p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-2xl font-extrabold text-primary ring-1 ring-primary/20">
                {fotoPreview ? (
                  <img src={fotoPreview} alt={`Foto profil ${nama}`} className="h-full w-full object-cover" />
                ) : inisial}
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="break-words text-lg font-bold">{nama}</h2>
                <p className="mt-1 text-sm text-neutral">{labelPeran}</p>

                <div className="mt-3 space-y-2">
                  <p className="flex items-start gap-2 break-all text-sm">
                    <span aria-hidden="true">✉</span>
                    <span>{profil.email || 'Email belum diisi'}</span>
                  </p>
                  <p className="flex items-start gap-2 text-sm">
                    <span aria-hidden="true">☎</span>
                    <span>{profil.telepon || 'Nomor telepon belum diisi'}</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 border-t border-base-300 pt-4">
              <input
                ref={inputFotoRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={pilihFoto}
                className="sr-only"
                aria-label="Pilih foto profil"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => inputFotoRef.current?.click()}
                  disabled={mengunggahFoto}
                  className="rounded-xl border border-base-300 px-4 py-2 text-sm font-semibold transition hover:bg-base-200 disabled:opacity-50"
                >
                  Pilih foto
                </button>
                {fotoFile && (
                  <button
                    type="button"
                    onClick={simpanFoto}
                    disabled={mengunggahFoto}
                    className="btn btn-primary h-10 min-h-10 rounded-xl border-0 px-4 text-sm font-bold disabled:opacity-50"
                  >
                    {mengunggahFoto ? 'Mengunggah...' : 'Simpan foto'}
                  </button>
                )}
                {fotoFile && (
                  <button
                    type="button"
                    onClick={() => {
                      setFotoFile(null)
                      setFotoPreview(profil.fotoProfilUrl || '')
                      setFotoError('')
                    }}
                    disabled={mengunggahFoto}
                    className="rounded-xl border border-base-300 px-4 py-2 text-sm font-semibold transition hover:bg-base-200 disabled:opacity-50"
                  >
                    Batal
                  </button>
                )}
                {profil.fotoProfilUrl && !fotoFile && (
                  <button
                    type="button"
                    onClick={hapusFoto}
                    disabled={mengunggahFoto}
                    className="rounded-xl border border-error/30 px-4 py-2 text-sm font-semibold text-error transition hover:bg-error/5 disabled:opacity-50"
                  >
                    {mengunggahFoto ? 'Memproses...' : 'Hapus foto'}
                  </button>
                )}
              </div>
              <p className="mt-2 text-xs text-neutral">JPG, PNG, atau WebP · maksimal 2 MB.</p>
              {fotoError && <p role="alert" className="mt-2 text-xs font-medium text-error">{fotoError}</p>}
              {fotoBerhasil && <p role="status" className="mt-2 text-xs font-semibold text-success">{fotoBerhasil}</p>}
            </div>

            <button
              type="button"
              onClick={mulaiEdit}
              className="btn btn-primary mt-5 h-12 min-h-12 w-full rounded-xl border-0 text-sm font-bold"
            >
              Edit Profil
            </button>
          </section>

          {role === 'USER' ? (
            <section className="rounded-3xl border border-base-300/70 bg-base-100 p-5 shadow-lg shadow-slate-200/40 sm:p-6">
              <div className="mb-2 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Informasi Magang</h2>
                <span className="rounded-full bg-success/10 px-3 py-1 text-xs font-bold text-success">Peserta</span>
              </div>
              <NilaiProfil label="Institusi" nilai={profil.institusi} />
              <NilaiProfil label="Jurusan" nilai={profil.jurusan} />
              <NilaiProfil label="Posisi / Divisi" nilai={profil.divisi} />
              <NilaiProfil label="Tanggal mulai magang" nilai={profil.tanggalMulaiMagang ? new Date(`${profil.tanggalMulaiMagang}T12:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : ''} />
              <div className="border-t border-base-300 pt-3">
                <p className="mb-1 text-sm text-neutral">Tentang saya</p>
                <p className="whitespace-pre-wrap break-words text-sm leading-6">{profil.bio || 'Bio belum diisi.'}</p>
              </div>
            </section>
          ) : role === 'MENTOR' ? (
            <section className="rounded-3xl border border-teal-100 bg-base-100 p-5 shadow-lg shadow-teal-900/5 sm:p-6">
              <div className="mb-2 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">{judulInformasi}</h2>
                <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">Mentor</span>
              </div>
              <NilaiProfil label="Peserta bimbingan" nilai={`${jumlahPesertaBimbingan} peserta`} />
              <NilaiProfil label="Institusi" nilai={profil.institusi} />
              <NilaiProfil label="Unit / Divisi" nilai={profil.divisi} />
              <div className="border-t border-base-300 pt-3">
                <p className="mb-1 text-sm text-neutral">Profil pembimbing</p>
                <p className="whitespace-pre-wrap break-words text-sm leading-6">{profil.bio || 'Bio belum diisi.'}</p>
              </div>
            </section>
          ) : (
            <section className="rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-lg shadow-slate-900/10 sm:p-6">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">{judulInformasi}</h2>
                <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-bold text-white">Admin</span>
              </div>
              <NilaiProfil label="Peran" nilai="Administrator" />
              <NilaiProfil label="Akses pengelolaan" nilai="Akun dan laporan magang" />
              {profil.bio && (
                <div className="mt-3 border-t border-white/15 pt-3">
                  <p className="mb-1 text-sm text-neutral">Tentang saya</p>
                  <p className="whitespace-pre-wrap break-words text-sm leading-6">{profil.bio}</p>
                </div>
              )}
            </section>
          )}

          {role === 'USER' && <section className="rounded-3xl border border-base-300/70 bg-base-100 p-5 shadow-lg shadow-slate-200/40 sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-error/10 text-xl text-error">
                ↪
              </div>
              <div>
                <h2 className="font-bold">Pengunduran Diri</h2>
                <p className="mt-1 text-sm leading-5 text-neutral">
                  Jika ingin mengajukan pengunduran diri, silakan hubungi
                  pembimbing atau pengelola program magang.
                </p>
              </div>
            </div>
          </section>}

          <button
            type="button"
            onClick={onBatal}
            className="h-12 w-full rounded-xl border border-base-300 bg-base-100 text-sm font-semibold transition hover:bg-base-200"
          >
            Kembali ke Dashboard
          </button>


          <button
            type="button"
            onClick={onLogout}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-error/30 bg-base-100 text-sm font-semibold text-error transition hover:bg-error/5 active:scale-[0.99]"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="M16 17l5-5-5-5" />
              <path d="M21 12H9" />
            </svg>
            Keluar dari Akun
          </button>

        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <div className="flex items-center gap-4 rounded-2xl border border-base-300 bg-base-100 p-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-xl font-extrabold text-primary">
              {fotoPreview ? (
                <img src={fotoPreview} alt={`Foto profil ${form.nama || nama}`} className="h-full w-full object-cover" />
              ) : (form.nama.trim().charAt(0) || '?').toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="break-words font-bold">
                {form.nama.trim() || 'Nama lengkap'}
              </p>
              <p className="mt-1 text-xs text-neutral">{labelPeran}</p>
            </div>
          </div>

          {kolomUntukRole.map((k) => (
            <Field
              key={k.name}
              id={`profil-${k.name}`}
              label={k.label}
              opsional={k.opsional}
              error={error[k.name]}
            >
              <input
                id={`profil-${k.name}`}
                name={k.name}
                type={k.type || 'text'}
                value={form[k.name]}
                onChange={ubah}
                placeholder={k.placeholder}
                className={kelasInput}
              />
            </Field>
          ))}

          <Field id="profil-bio" label={role === 'MENTOR' ? 'Profil pembimbing' : role === 'ADMIN' ? 'Tentang saya' : 'Bio singkat'} opsional>
            <textarea
              id="profil-bio"
              name="bio"
              value={form.bio}
              onChange={ubah}
              rows={3}
              placeholder={role === 'MENTOR' ? 'Ceritakan pengalaman atau bidang pembimbingan...' : 'Ceritakan sedikit tentang diri kamu...'}
              className="w-full resize-y rounded-xl border border-base-300 bg-base-100 px-4 py-3 text-sm outline-none transition placeholder:text-neutral/70 focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </Field>

          {error.umum && (
            <p role="alert" className="rounded-xl bg-error/5 px-4 py-3 text-sm font-medium text-error">
              {error.umum}
            </p>
          )}

          <div className="flex flex-col gap-3 border-t border-base-300 pt-5 sm:flex-row">
            <button
              type="submit"
              disabled={menyimpan}
              className="btn btn-primary h-12 min-h-12 flex-1 rounded-xl border-0 text-sm font-bold"
            >
              {menyimpan ? 'Menyimpan…' : 'Simpan perubahan'}
            </button>

            <button
              type="button"
              disabled={menyimpan}
              onClick={() => {
                setError({})
                setSedangEdit(false)
              }}
              className="h-12 rounded-xl border border-base-300 bg-base-100 px-5 text-sm font-semibold transition hover:bg-base-200 disabled:opacity-50"
            >
              Batal
            </button>
          </div>
        </form>
      )}
    </Halaman>
  )
}
