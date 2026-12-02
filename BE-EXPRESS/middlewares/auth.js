const jwt = require("jsonwebtoken");
const prisma = require("../lib/prisma");

// Middleware: wajib login.
// Header yang dibaca: Authorization: Bearer <token>
async function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "token tidak ditemukan" });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return res.status(401).json({ message: "token tidak valid atau sudah kedaluwarsa" });
  }

  if (!payload || typeof payload !== "object" || !Number.isInteger(payload.id)) {
    return res.status(401).json({ message: "token tidak valid" });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.id },
      select: { id: true, role: true },
    });

    if (!user) {
      return res.status(401).json({ message: "akun tidak ditemukan" });
    }

    // Gunakan role terbaru dari database, bukan claim role yang mungkin sudah lama.
    req.user = user;
    return next();
  } catch (err) {
    console.error("Gagal memeriksa akun pada database:", err);
    return res.status(500).json({ message: "gagal memeriksa sesi pengguna" });
  }
}

// Middleware: batasi berdasarkan role. Contoh: authorize("ADMIN")
// Harus dipasang SETELAH authenticate
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "akses ditolak" });
    }
    next();
  };
}

module.exports = { authenticate, authorize };
