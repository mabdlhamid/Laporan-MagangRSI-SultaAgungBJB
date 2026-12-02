const express = require("express");
const prisma = require("../lib/prisma");
const { authenticate, authorize } = require("../middlewares/auth");

const router = express.Router();

router.use(authenticate, authorize("MENTOR"));

// GET /mentor/mentees -> peserta yang ditetapkan kepada mentor yang login
router.get("/mentees", async (req, res) => {
  try {
    const mentees = await prisma.user.findMany({
      where: { mentorId: req.user.id, role: "USER" },
      orderBy: { name: "asc" },
      select: {
        id: true,
        username: true,
        name: true,
        createdAt: true,
        tanggalMulaiMagang: true,
        _count: { select: { reports: true } },
      },
    });

    return res.status(200).json({ data: mentees });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Gagal mengambil daftar peserta bimbingan" });
  }
});

// PATCH /mentor/mentees/:id/start-date -> atur awal periode laporan peserta bimbingan
router.patch("/mentees/:id/start-date", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { tanggalMulaiMagang } = req.body || {};
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ message: "ID peserta tidak valid" });
    }

    const peserta = await prisma.user.findFirst({
      where: { id, mentorId: req.user.id, role: "USER" },
      select: { id: true },
    });
    if (!peserta) {
      return res.status(404).json({ message: "Peserta bimbingan tidak ditemukan" });
    }

    if (
      typeof tanggalMulaiMagang !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(tanggalMulaiMagang) ||
      !Number.isFinite(new Date(`${tanggalMulaiMagang}T00:00:00.000Z`).getTime()) ||
      new Date(`${tanggalMulaiMagang}T00:00:00.000Z`).toISOString().slice(0, 10) !== tanggalMulaiMagang
    ) {
      return res.status(400).json({ message: "Tanggal mulai magang tidak valid" });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { tanggalMulaiMagang: new Date(`${tanggalMulaiMagang}T00:00:00.000Z`) },
      select: { id: true, tanggalMulaiMagang: true },
    });
    return res.status(200).json(updated);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Gagal menyimpan tanggal mulai magang" });
  }
});

module.exports = router;
