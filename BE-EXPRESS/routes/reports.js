const express = require("express");
const prisma = require("../lib/prisma");
const { authenticate } = require("../middlewares/auth");

const router = express.Router();

// semua route di file ini wajib login
router.use(authenticate);

// tanggal hari ini (zona WITA) dalam format YYYY-MM-DD
const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Makassar" });

// cek format tanggal YYYY-MM-DD
const isValidDate = (str) =>
  /^\d{4}-\d{2}-\d{2}$/.test(str) && !isNaN(new Date(str));

// Ambil laporan berdasarkan :id sekaligus cek hak akses.
// Mengembalikan laporan kalau boleh, atau null (response sudah dikirim) kalau tidak.
async function getAllowedReport(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ message: "id tidak valid" });
    return null;
  }

  const report = await prisma.report.findUnique({ where: { id } });
  if (!report) {
    res.status(404).json({ message: "laporan tidak ditemukan" });
    return null;
  }

  // otorisasi: pemilik laporan atau ADMIN
  if (report.userId !== req.user.id && req.user.role !== "ADMIN") {
    res.status(403).json({ message: "akses ditolak" });
    return null;
  }

  return report;
}

// POST /reports  -> buat laporan

router.post("/", async (req, res) => {
  try {
    const {
      date,
      problem,
      solving,
      kendala,
      saran,
      attendanceStatus = "HADIR",
      latitude,
      longitude,
    } = req.body || {};

    // Validasi kolom wajib
    if (
      typeof problem !== "string" ||
      typeof solving !== "string" ||
      typeof kendala !== "string"
    ) {
      return res.status(400).json({
        message: "Uraian aktivitas, pembelajaran, dan kendala wajib diisi",
      });
    }

    const aktivitas = problem.trim();
    const pembelajaran = solving.trim();
    const kendalaTeks = kendala.trim();

    if (
      aktivitas.length < 100 ||
      pembelajaran.length < 100 ||
      kendalaTeks.length < 100
    ) {
      return res.status(400).json({
        message: "Aktivitas, pembelajaran, dan kendala minimal 100 karakter",
      });
    }

    if (
      !["HADIR", "IZIN", "TIDAK_HADIR"].includes(attendanceStatus)
    ) {
      return res.status(400).json({
        message: "Status kehadiran tidak valid",
      });
    }

    // Validasi tanggal
    const tanggal = date || today();

    if (
      !isValidDate(tanggal) ||
      new Date(`${tanggal}T00:00:00.000Z`).toISOString().slice(0, 10) !== tanggal
    ) {
      return res.status(400).json({
        message: "Format date harus YYYY-MM-DD dan merupakan tanggal valid",
      });
    }

    // Koordinat harus dikirim berpasangan
    const koordinatAda =
      latitude !== undefined &&
      latitude !== null &&
      longitude !== undefined &&
      longitude !== null;

    const koordinatSebagian =
      (latitude !== undefined && latitude !== null) !==
      (longitude !== undefined && longitude !== null);

    if (koordinatSebagian) {
      return res.status(400).json({
        message: "Latitude dan longitude harus dikirim bersama",
      });
    }

    if (
      koordinatAda &&
      (
        typeof latitude !== "number" ||
        typeof longitude !== "number" ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180
      )
    ) {
      return res.status(400).json({
        message: "Koordinat GPS tidak valid",
      });
    }

    const report = await prisma.report.create({
      data: {
        date: new Date(`${tanggal}T00:00:00.000Z`),
        problem: aktivitas,
        solving: pembelajaran,
        kendala: kendalaTeks,
        saran:
          typeof saran === "string" && saran.trim()
            ? saran.trim()
            : null,
        attendanceStatus,
        approvalStatus: "MENUNGGU",
        latitude: koordinatAda ? latitude : null,
        longitude: koordinatAda ? longitude : null,
        userId: req.user.id,
      },
    });

    return res.status(201).json(report);
  } catch (err) {
    if (err.code === "P2002") {
      return res.status(400).json({
        message: "Laporan untuk tanggal ini sudah ada",
      });
    }

    console.error(err);

    return res.status(500).json({
      message: "Terjadi kesalahan pada server",
    });
  }
});


// GET /reports  -> daftar laporan (USER: miliknya, ADMIN: semua)
router.get("/", async (req, res) => {
  try {
    const isAdmin = req.user.role === "ADMIN";
    const { from, to, userId } = req.query;

    // pagination: nilai dari query berupa string, ubah jadi angka
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);

    // validasi filter tanggal
    if (from && !isValidDate(from)) {
      return res.status(400).json({ message: "from harus berformat YYYY-MM-DD" });
    }
    if (to && !isValidDate(to)) {
      return res.status(400).json({ message: "to harus berformat YYYY-MM-DD" });
    }

    // USER hanya boleh melihat miliknya; ADMIN boleh melihat semua atau memfilter per user
    const where = {};
    if (!isAdmin) {
      where.userId = req.user.id;
    } else if (userId) {
      where.userId = Number(userId);
    }

    // filter rentang tanggal (gte = >=, lte = <=)
    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from);
      if (to) where.date.lte = new Date(to);
    }

    // ambil data halaman ini dan total seluruh data, secara bersamaan
    const [reports, total] = await Promise.all([
      prisma.report.findMany({
        where,
        orderBy: { date: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: { user: { select: { id: true, username: true, name: true } } },
      }),
      prisma.report.count({ where }),
    ]);

    return res.status(200).json({
      data: reports,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "terjadi kesalahan pada server" });
  }
});

// GET /reports/:id  -> satu laporan
router.get("/:id", async (req, res) => {
  try {
    const report = await getAllowedReport(req, res);
    if (!report) return;

    return res.status(200).json(report);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "terjadi kesalahan pada server" });
  }
});

// PATCH /reports/:id  -> ubah sebagian isi laporan
router.patch("/:id", async (req, res) => {
  try {
    const report = await getAllowedReport(req, res);
    if (!report) return;

    const { problem, solving, kendala, saran } = req.body || {};

    if (
      problem === undefined &&
      solving === undefined &&
      kendala === undefined &&
      saran === undefined
    ) {
      return res.status(400).json({ message: "tidak ada data yang diubah" });
    }

    // field yang tidak dikirim bernilai undefined, jadi tidak diubah oleh Prisma
    const updated = await prisma.report.update({
      where: { id: report.id },
      data: { problem, solving, kendala, saran },
    });

    return res.status(200).json(updated);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "terjadi kesalahan pada server" });
  }
});

// DELETE /reports/:id  -> hapus laporan
router.delete("/:id", async (req, res) => {
  try {
    const report = await getAllowedReport(req, res);
    if (!report) return;

    await prisma.report.delete({ where: { id: report.id } });

    return res.status(200).json({ message: "laporan dihapus" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "terjadi kesalahan pada server" });
  }
});

module.exports = router;