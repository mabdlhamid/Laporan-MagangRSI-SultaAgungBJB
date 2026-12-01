
import { useEffect, useState } from 'react'
import { ambilDaftarAkun, buatAkun } from '../lib/profil.js'

export default function ManajemenAkun({ sesi, onKembali }) {
  const [akun, setAkun] = useState([])
  const [memuat, setMemuat] = useState(true)
  const [error, setError] = useState('')
  const [pesan, setPesan] = useState('')
  const [menyimpan, setMenyimpan] = useState(false)

  const [form, setForm] = useState({
    username: '',
    name: '',
    password: '',
    role: 'USER',
  })

  async function muatAkun() {
    setMemuat(true)
    setError('')

    try {
      const hasil = await ambilDaftarAkun(sesi.token)
      setAkun(hasil.data || [])
    } catch (err) {
      setError(err.message || 'Gagal mengambil daftar akun.')
    } finally {
      setMemuat(false)
    }
  }

  useEffect(() => {
    muatAkun()
  }, [])

  function ubahForm(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setPesan('')
    setMenyimpan(true)

    try {
      const hasil = await buatAkun(sesi.token, form)
      setPesan(hasil.message || 'Akun berhasil dibuat.')
      setForm({
        username: '',
        name: '',
        password: '',
        role: 'USER',
      })
      await muatAkun()
    } catch (err) {
      setError(err.message || 'Gagal membuat akun.')
    } finally {
      setMenyimpan(false)
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto max-w-5xl">
        <button
          type="button"
          onClick={onKembali}
          className="mb-5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          ← Kembali ke Dashboard
        </button>

        <header className="mb-6">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
            Portal Administrator
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            Manajemen Akun
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Kelola akun peserta magang dan mentor.
          </p>
        </header>

        {error && (
          <div role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {pesan && (
          <div role="status" className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
            {pesan}
          </div>
        )}

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-slate-900">
            Tambah Akun
          </h2>

          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">
              Nama lengkap
              <input
                name="name"
                value={form.name}
                onChange={ubahForm}
                required
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-emerald-600"
                placeholder="Nama lengkap"
              />
            </label>

            <label className="text-sm font-medium text-slate-700">
              Username
              <input
                name="username"
                value={form.username}
                onChange={ubahForm}
                required
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-emerald-600"
                placeholder="Username akun"
              />
            </label>

            <label className="text-sm font-medium text-slate-700">
              Password
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={ubahForm}
                minLength={6}
                required
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 outline-none focus:border-emerald-600"
                placeholder="Minimal 6 karakter"
              />
            </label>

            <label className="text-sm font-medium text-slate-700">
              Role akun
              <select
                name="role"
                value={form.role}
                onChange={ubahForm}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none focus:border-emerald-600"
              >
                <option value="USER">Peserta Magang</option>
                <option value="MENTOR">Mentor</option>
              </select>
            </label>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={menyimpan}
                className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {menyimpan ? 'Menyimpan...' : 'Buat Akun'}
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">
              Daftar Akun
            </h2>
            <button
              type="button"
              onClick={muatAkun}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold hover:bg-slate-50"
            >
              Muat Ulang
            </button>
          </div>

          {memuat ? (
            <p className="text-sm text-slate-500">Memuat daftar akun...</p>
          ) : akun.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada akun.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="px-3 py-3">Nama</th>
                    <th className="px-3 py-3">Username</th>
                    <th className="px-3 py-3">Role</th>
                    <th className="px-3 py-3">ID Mentor</th>
                  </tr>
                </thead>
                <tbody>
                  {akun.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100">
                      <td className="px-3 py-3 font-medium text-slate-800">
                        {item.name}
                      </td>
                      <td className="px-3 py-3">{item.username}</td>
                      <td className="px-3 py-3">
                        {item.role === 'USER'
                          ? 'Peserta Magang'
                          : item.role === 'MENTOR'
                            ? 'Mentor'
                            : 'Admin'}
                      </td>
                      <td className="px-3 py-3">{item.mentorId ?? '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
