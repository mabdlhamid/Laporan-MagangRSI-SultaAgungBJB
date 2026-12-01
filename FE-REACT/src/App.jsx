
import { useCallback, useState } from 'react'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Register from './pages/Register.jsx'
import ManajemenAkun from './pages/ManajemenAkun.jsx'
import WaktuServer from './components/WaktuServer.jsx'

const KEY = 'sesi-laporan'

function bacaSesi() {
  try {
    return JSON.parse(localStorage.getItem(KEY))
  } catch {
    return null
  }
}

export default function App() {
  const [sesi, setSesi] = useState(bacaSesi)
  const [halaman, setHalaman] = useState('login')

 function handleLogin(data) {
  localStorage.setItem(KEY, JSON.stringify(data))
  setSesi(data)
  setHalaman('dashboard')
}

  const handleLogout = useCallback(() => {
  localStorage.removeItem(KEY)
  setSesi(null)
  setHalaman('login')
}, [])

 if (!sesi && halaman === 'daftar') {
  return <Register onMasuk={() => setHalaman('login')} />
}

  if (!sesi) {
    return (
      <Login
        onSuccess={handleLogin}
        onDaftar={() => setHalaman('daftar')}
      />
    )
  }


if (halaman === 'manajemen-akun' && sesi.role === 'ADMIN') {
  return (
    <>
      <WaktuServer token={sesi.token} />
      <ManajemenAkun
        sesi={sesi}
        onKembali={() => setHalaman('dashboard')}
      />
    </>
  )
}

return (
  <>
    <WaktuServer token={sesi.token} />
    <Dashboard
      sesi={sesi}
      onLogout={handleLogout}
      onManajemenAkun={() => setHalaman('manajemen-akun')}
    />
  </>
)
}
