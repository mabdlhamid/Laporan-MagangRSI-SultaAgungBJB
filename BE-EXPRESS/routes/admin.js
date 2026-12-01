
const express = require("express");
const bcrypt = require("bcrypt");
const prisma = require("../lib/prisma");
const { authenticate, authorize } = require("../middlewares/auth");

const router = express.Router();

// Semua endpoint di file ini wajib diakses oleh Admin
router.use(authenticate, authorize("ADMIN"));

// GET /admin/users
// Melihat daftar akun mahasiswa dan Mentor
router.get("/users", async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        mentorId: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({ data: users });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Gagal mengambil daftar akun" });
  }
});

// POST /admin/users
// Membuat akun mahasiswa atau Mentor
router.post("/users", async (req, res) => {
  try {
    const { username, password, name, role } = req.body;

    if (!username || !password || !name || !role) {
      return res.status(400).json({
        message: "Username, password, nama, dan role wajib diisi",
      });
    }

    if (!["USER", "MENTOR"].includes(role)) {
      return res.status(400).json({
        message: "Role hanya boleh USER atau MENTOR",
      });
    }

    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({
        message: "Password minimal 6 karakter",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        username: username.trim(),
        password: hashedPassword,
        name: name.trim(),
        role,
      },
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });

    return res.status(201).json({
      message: "Akun berhasil dibuat",
      data: user,
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "Username sudah digunakan",
      });
    }

    console.error(error);
    return res.status(500).json({ message: "Gagal membuat akun" });
  }
});

module.exports = router;
