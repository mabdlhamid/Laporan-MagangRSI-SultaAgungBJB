export async function panggil(url, token, opsi = {}) {
  const res = await fetch(url, {
    ...opsi,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.message || 'Terjadi kesalahan.')
    err.status = res.status
    throw err
  }
  return data
}

// bentuk server (name) → bentuk form (nama)
const dariServer = (u) => ({
  nama: u.name || '',
  email: u.email || '',
  telepon: u.telepon || '',
  institusi: u.institusi || '',
  jurusan: u.jurusan || '',
  divisi: u.divisi || '',
  tanggalMulaiMagang: u.tanggalMulaiMagang ? u.tanggalMulaiMagang.slice(0, 10) : '',
  bio: u.bio || '',
  fotoProfilUrl: u.fotoProfilUrl || '',
})

export async function ambilProfil(token) {
  return dariServer(await panggil('/profile', token))
}

export async function simpanProfil(token, p) {
  const data = await panggil('/profile', token, {
    method: 'PATCH',
    body: JSON.stringify({
      name: p.nama,
      email: p.email,
      telepon: p.telepon,
      institusi: p.institusi,
      jurusan: p.jurusan,
      divisi: p.divisi,
      bio: p.bio,
    }),
  })
  return dariServer(data)
}

export async function unggahFotoProfil(token, file) {
  const isi = new FormData()
  isi.append('foto', file)

  const res = await fetch('/profile/photo', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: isi,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.message || 'Gagal mengunggah foto profil.')
    err.status = res.status
    throw err
  }
  return dariServer(data)
}

export async function hapusFotoProfil(token) {
  return dariServer(await panggil('/profile/photo', token, { method: 'DELETE' }))
}

export async function ambilDaftarAkun(token) {
  return panggil('/admin/users', token)
}

export async function buatAkun(token, akun) {
  return panggil('/admin/users', token, {
    method: 'POST',
    body: JSON.stringify({
      username: akun.username,
      password: akun.password,
      name: akun.name,
      role: akun.role,
    }),
  })
}

export function hapusAkun(token, userId) {
  return panggil(`/admin/users/${userId}`, token, { method: 'DELETE' })
}

export function ambilRingkasanAdmin(token) {
  return panggil('/admin/overview', token)
}

export function tetapkanMentor(token, userId, mentorId) {
  return panggil(`/admin/users/${userId}/mentor`, token, {
    method: 'PATCH',
    body: JSON.stringify({ mentorId }),
  })
}
