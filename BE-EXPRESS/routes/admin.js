
const express = require("express");
const bcrypt = require("bcrypt");
const prisma = require("../lib/prisma");
const { authenticate, authorize } = require("../middlewares/auth");

const router = express.Router();

// Semua endpoint di file ini wajib diakses oleh Admin
router.use(authenticate, authorize("ADMIN"));

// GET /admin/overview -> ringkasan untuk beranda Admin
router.get("/overview", async (req, res) => {
  try {
    const [totalAkun, totalPeserta, totalMentor, totalLaporan, menunggu, disetujui, ditolak, perluTindakan, laporanTerbaru] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: "USER" } }),
      prisma.user.count({ where: { role: "MENTOR" } }),
      prisma.report.count(),
      prisma.report.count({ where: { approvalStatus: "MENUNGGU" } }),
      prisma.report.count({ where: { approvalStatus: "DISETUJUI" } }),
      prisma.report.count({ where: { approvalStatus: "DITOLAK" } }),
      prisma.report.count({ where: { approvalStatus: "PERLU_TINDAKAN" } }),
      prisma.report.findMany({
        take: 5,
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        select: {
          id: true,
          date: true,
          problem: true,
          approvalStatus: true,
          attendanceStatus: true,
          user: { select: { id: true, name: true } },
        },
      }),
    ]);

    return res.status(200).json({
      accounts: { total: totalAkun, participants: totalPeserta, mentors: totalMentor },
      reports: {
        total: totalLaporan,
        pending: menunggu,
        approved: disetujui,
        rejected: ditolak,
        needsAction: perluTindakan,
      },
      latestReports: laporanTerbaru,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Gagal mengambil ringkasan admin" });
  }
});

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
    const body = req.body || {};
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const { password, role } = body;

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
        username,
        password: hashedPassword,
        name,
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

// PATCH /admin/users/:id/mentor -> tetapkan atau lepaskan mentor peserta
router.patch("/users/:id/mentor", async (req, res) => {
  try {
    const userId = Number(req.params.id);
    const { mentorId } = req.body || {};

    if (!Number.isInteger(userId) || userId < 1) {
      return res.status(400).json({ message: "ID peserta tidak valid" });
    }

    if (mentorId !== null && (!Number.isInteger(mentorId) || mentorId < 1)) {
      return res.status(400).json({ message: "ID mentor tidak valid" });
    }

    const peserta = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });

    if (!peserta || peserta.role !== "USER") {
      return res.status(404).json({ message: "Akun peserta tidak ditemukan" });
    }

    if (mentorId !== null) {
      const mentor = await prisma.user.findUnique({
        where: { id: mentorId },
        select: { id: true, role: true },
      });

      if (!mentor || mentor.role !== "MENTOR") {
        return res.status(400).json({ message: "Akun yang dipilih bukan mentor" });
      }
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { mentorId },
      select: { id: true, name: true, mentorId: true },
    });

    return res.status(200).json({ message: "Mentor peserta berhasil diperbarui", data: updated });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Gagal memperbarui mentor peserta" });
  }
});

// DELETE /admin/users/:id -> hapus akun dan data yang terikat dengannya
router.delete("/users/:id", async (req, res) => {
  try {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId < 1) {
      return res.status(400).json({ message: "ID akun tidak valid" });
    }

    if (userId === req.user.id) {
      return res.status(409).json({ message: "Akun yang sedang digunakan tidak dapat dihapus" });
    }

    const akun = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });

    if (!akun) {
      return res.status(404).json({ message: "Akun tidak ditemukan" });
    }

    if (akun.role === "ADMIN") {
      const jumlahAdmin = await prisma.user.count({ where: { role: "ADMIN" } });
      if (jumlahAdmin <= 1) {
        return res.status(409).json({ message: "Admin terakhir tidak dapat dihapus" });
      }
    }

    await prisma.user.delete({ where: { id: userId } });

    return res.status(200).json({ message: "Akun berhasil dihapus" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Gagal menghapus akun" });
  }
});

module.exports = router;
