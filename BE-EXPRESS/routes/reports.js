const express = require("express");
const prisma = require("../lib/prisma");
const { authenticate, authorize } = require("../middlewares/auth");

const router = express.Router();

// semua route di file ini wajib login
router.use(authenticate);

// tanggal hari ini (zona WITA) dalam format YYYY-MM-DD
const today = () =>
  new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Makassar" });

function formatLaporanUntukApi(laporan) {
  if (laporan.attendanceStatus !== "IZIN") return laporan;

  return {
    ...laporan,
    attendanceStatus: laporan.alasanIzin
      ? "IZIN_DENGAN_KETERANGAN"
      : "IZIN_TANPA_KETERANGAN",
  };
}

// cek format tanggal YYYY-MM-DD
const isValidDate = (str) =>
  /^\d{4}-\d{2}-\d{2}$/.test(str) && !isNaN(new Date(str));

// Ambil laporan berdasarkan :id sekaligus cek hak akses.
// Mengembalikan laporan kalau boleh, atau null (response sudah dikirim) kalau tidak.
async function getAllowedReport(req, res, { allowMentorRead = false } = {}) {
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

  const isOwner = req.user.role === "USER" && report.userId === req.user.id;
  const isAdmin = req.user.role === "ADMIN";
  let isAssignedMentor = false;

  if (allowMentorRead && req.user.role === "MENTOR") {
    const mentee = await prisma.user.findFirst({
      where: { id: report.userId, mentorId: req.user.id, role: "USER" },
      select: { id: true },
    });
    isAssignedMentor = Boolean(mentee);
  }

  if (!isOwner && !isAdmin && !isAssignedMentor) {
    res.status(403).json({ message: "akses ditolak" });
    return null;
  }

  return report;
}

// POST /reports  -> buat laporan

router.post("/", authorize("USER"), async (req, res) => {
  try {
    const {
      date,
      problem,
      solving,
      kendala,
      saran,
      attendanceStatus = "HADIR",
      alasanIzin,
      latitude,
      longitude,
    } = req.body || {};

    // Tugas dan rekomendasi wajib; kendala opsional.
    if (
      typeof problem !== "string" ||
      typeof solving !== "string" ||
      (kendala !== undefined && kendala !== null && typeof kendala !== "string")
    ) {
      return res.status(400).json({
        message: "Tugas dan rekomendasi wajib diisi, sedangkan kendala harus berupa teks",
      });
    }

    const aktivitas = problem.trim();
    const rekomendasi = solving.trim();
    const kendalaTeks = typeof kendala === "string" ? kendala.trim() : "";

    if (attendanceStatus === "HADIR" && (
      aktivitas.length < 50 ||
      rekomendasi.length < 50 ||
      (kendalaTeks.length > 0 && kendalaTeks.length < 50)
    )) {
      return res.status(400).json({
        message: "Tugas dan rekomendasi minimal 50 karakter; kendala opsional dengan minimal 50 karakter jika diisi",
      });
    }

    if (
      !["HADIR", "IZIN_DENGAN_KETERANGAN", "IZIN_TANPA_KETERANGAN"].includes(attendanceStatus)
    ) {
      return res.status(400).json({
        message: "Status kehadiran tidak valid",
      });
    }

    if (
      alasanIzin !== undefined &&
      alasanIzin !== null &&
      typeof alasanIzin !== "string"
    ) {
      return res.status(400).json({ message: "Alasan izin harus berupa teks" });
    }

    const alasanIzinTeks = typeof alasanIzin === "string" ? alasanIzin.trim() : "";
    if (attendanceStatus === "IZIN_DENGAN_KETERANGAN" && !alasanIzinTeks) {
      return res.status(400).json({ message: "Alasan izin wajib diisi" });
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

    if (tanggal > today()) {
      return res.status(400).json({
        message: "Tanggal laporan tidak boleh melebihi hari ini",
      });
    }

    const peserta = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { tanggalMulaiMagang: true },
    });
    if (peserta?.tanggalMulaiMagang) {
      const mulaiMagang = peserta.tanggalMulaiMagang.toISOString().slice(0, 10);
      if (tanggal < mulaiMagang) {
        return res.status(400).json({ message: "Tanggal laporan tidak boleh sebelum tanggal mulai magang" });
      }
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
        problem: attendanceStatus === "HADIR" ? aktivitas : "",
        solving: attendanceStatus === "HADIR" ? rekomendasi : "",
        kendala: attendanceStatus === "HADIR" ? kendalaTeks || null : null,
        saran:
          typeof saran === "string" && saran.trim()
            ? saran.trim()
            : null,
        attendanceStatus: attendanceStatus.startsWith("IZIN_") ? "IZIN" : attendanceStatus,
        alasanIzin:
          attendanceStatus === "IZIN_DENGAN_KETERANGAN" ? alasanIzinTeks : null,
        approvalStatus: "MENUNGGU",
        latitude: koordinatAda ? latitude : null,
        longitude: koordinatAda ? longitude : null,
        userId: req.user.id,
      },
    });

    return res.status(201).json(formatLaporanUntukApi(report));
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
    const isMentor = req.user.role === "MENTOR";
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

    if (userId && (!Number.isInteger(Number(userId)) || Number(userId) < 1)) {
      return res.status(400).json({ message: "userId tidak valid" });
    }

    // Setiap role hanya melihat data yang memang berada dalam lingkupnya.
    const where = {};
    if (isAdmin) {
      if (userId) where.userId = Number(userId);
    } else if (isMentor) {
      where.user = { is: { mentorId: req.user.id, role: "USER" } };
      if (userId) where.userId = Number(userId);
    } else {
      where.userId = req.user.id;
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
      data: reports.map(formatLaporanUntukApi),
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
    const report = await getAllowedReport(req, res, { allowMentorRead: true });
    if (!report) return;

    return res.status(200).json(formatLaporanUntukApi(report));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "terjadi kesalahan pada server" });
  }
});

// PATCH /reports/:id/approval -> mentor meninjau laporan peserta bimbingannya
router.patch("/:id/approval", authorize("MENTOR"), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { approvalStatus, mentorFeedback } = req.body || {};
    const statusYangDiizinkan = ["DISETUJUI", "DITOLAK", "PERLU_TINDAKAN"];

    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ message: "id laporan tidak valid" });
    }

    if (!statusYangDiizinkan.includes(approvalStatus)) {
      return res.status(400).json({ message: "status persetujuan tidak valid" });
    }

    if (typeof mentorFeedback !== "string" || !mentorFeedback.trim()) {
      return res.status(400).json({ message: "Feedback mentor wajib diisi" });
    }

    const report = await prisma.report.findUnique({
      where: { id },
      select: { id: true, userId: true, approvalStatus: true },
    });

    if (!report) {
      return res.status(404).json({ message: "laporan tidak ditemukan" });
    }

    if (!["MENUNGGU", "PERLU_TINDAKAN"].includes(report.approvalStatus)) {
      return res.status(409).json({ message: "laporan sudah mendapat keputusan final" });
    }

    const mentee = await prisma.user.findFirst({
      where: { id: report.userId, mentorId: req.user.id, role: "USER" },
      select: { id: true },
    });

    if (!mentee) {
      return res.status(403).json({ message: "laporan bukan milik peserta bimbingan Anda" });
    }

    const updated = await prisma.report.update({
      where: { id },
      data: { approvalStatus, mentorFeedback: mentorFeedback.trim() },
      select: { id: true, approvalStatus: true, mentorFeedback: true, updatedAt: true },
    });

    return res.status(200).json(updated);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "gagal memperbarui status persetujuan" });
  }
});

// PATCH /reports/:id  -> ubah sebagian isi laporan
router.patch("/:id", async (req, res) => {
  try {
    const report = await getAllowedReport(req, res);
    if (!report) return;

    const { problem, solving, kendala, saran, attendanceStatus, alasanIzin } = req.body || {};

    if (
      req.user.role === "USER" &&
      ["DISETUJUI", "DITOLAK"].includes(report.approvalStatus)
    ) {
      return res.status(409).json({ message: "laporan yang sudah diputuskan tidak dapat diedit" });
    }

    if (
      problem === undefined &&
      solving === undefined &&
      kendala === undefined &&
      saran === undefined &&
      attendanceStatus === undefined &&
      alasanIzin === undefined
    ) {
      return res.status(400).json({ message: "tidak ada data yang diubah" });
    }

    const statusBaruDiizinkan = [
      "HADIR",
      "IZIN_DENGAN_KETERANGAN",
      "IZIN_TANPA_KETERANGAN",
    ];
    const statusSaatIni = report.attendanceStatus === "IZIN"
      ? (report.alasanIzin ? "IZIN_DENGAN_KETERANGAN" : "IZIN_TANPA_KETERANGAN")
      : report.attendanceStatus;
    if (
      attendanceStatus !== undefined &&
      !statusBaruDiizinkan.includes(attendanceStatus) &&
      attendanceStatus !== statusSaatIni
    ) {
      return res.status(400).json({ message: "Status kehadiran tidak valid" });
    }

    if (
      alasanIzin !== undefined &&
      alasanIzin !== null &&
      typeof alasanIzin !== "string"
    ) {
      return res.status(400).json({ message: "Alasan izin harus berupa teks" });
    }

    const statusAkhir = attendanceStatus ?? statusSaatIni;
    const alasanIzinAkhir = statusAkhir === "IZIN_DENGAN_KETERANGAN"
      ? (typeof alasanIzin === "string" ? alasanIzin.trim() : report.alasanIzin || "")
      : null;
    if (statusAkhir === "IZIN_DENGAN_KETERANGAN" && !alasanIzinAkhir) {
      return res.status(400).json({ message: "Alasan izin wajib diisi" });
    }

    if (req.user.role === "USER" && statusAkhir === "HADIR") {
      if (
        (problem !== undefined && (typeof problem !== "string" || problem.trim().length < 50)) ||
        (solving !== undefined && (typeof solving !== "string" || solving.trim().length < 50))
      ) {
        return res.status(400).json({ message: "Tugas dan rekomendasi minimal 50 karakter" });
      }

      if (
        kendala !== undefined &&
        kendala !== null &&
        (typeof kendala !== "string" || (kendala.trim().length > 0 && kendala.trim().length < 50))
      ) {
        return res.status(400).json({ message: "Kendala boleh dikosongkan atau minimal 50 karakter" });
      }
    }

    // field yang tidak dikirim bernilai undefined, jadi tidak diubah oleh Prisma
    const data = {
      problem: statusAkhir === "HADIR"
        ? (typeof problem === "string" ? problem.trim() : problem)
        : "",
      solving: statusAkhir === "HADIR"
        ? (typeof solving === "string" ? solving.trim() : solving)
        : "",
      kendala: statusAkhir === "HADIR"
        ? (typeof kendala === "string" ? kendala.trim() || null : kendala)
        : null,
      saran: typeof saran === "string" ? saran.trim() || null : saran,
      attendanceStatus: attendanceStatus === undefined
        ? undefined
        : attendanceStatus.startsWith("IZIN_")
          ? "IZIN"
          : attendanceStatus,
      alasanIzin: alasanIzinAkhir || null,
    };
    if (req.user.role === "USER" && report.approvalStatus === "PERLU_TINDAKAN") {
      data.approvalStatus = "MENUNGGU";
    }

    const updated = await prisma.report.update({
      where: { id: report.id },
      data,
    });

    return res.status(200).json(formatLaporanUntukApi(updated));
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

    if (req.user.role === "USER") {
      return res.status(403).json({
        message: "Peserta tidak dapat menghapus laporan",
      });
    }

    await prisma.report.delete({ where: { id: report.id } });

    return res.status(200).json({ message: "laporan dihapus" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "terjadi kesalahan pada server" });
  }
});

module.exports = router;
