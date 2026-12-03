import { panggil } from './profil.js'

// → { data: [...laporan], meta: { total, ... } }
export function ambilLaporan(token) {
  return panggil('/reports?limit=50', token)
}

export function buatLaporan(token, isi) {
  return panggil('/reports', token, {
    method: 'POST',
    body: JSON.stringify(isi),
  })
}

export function perbaruiLaporan(token, id, isi) {
  return panggil(`/reports/${id}`, token, {
    method: 'PATCH',
    body: JSON.stringify(isi),
  })
}

export function ambilKehadiran(token) {
  return panggil('/attendance', token)
}

export function checkInKehadiran(token) {
  return panggil('/attendance/check-in', token, { method: 'POST' })
}

export function checkOutKehadiran(token, id) {
  return panggil(`/attendance/${id}/check-out`, token, { method: 'PATCH' })
}

export function hapusLaporan(token, id) {
  return panggil(`/reports/${id}`, token, { method: 'DELETE' })
}

export function ambilPesertaBimbingan(token) {
  return panggil('/mentor/mentees', token)
}

export function ubahTanggalMulaiMagang(token, userId, tanggalMulaiMagang) {
  return panggil(`/mentor/mentees/${userId}/start-date`, token, {
    method: 'PATCH',
    body: JSON.stringify({ tanggalMulaiMagang }),
  })
}

export function ubahPersetujuan(token, id, approvalStatus, mentorFeedback) {
  return panggil(`/reports/${id}/approval`, token, {
    method: 'PATCH',
    body: JSON.stringify({ approvalStatus, mentorFeedback }),
  })
}
