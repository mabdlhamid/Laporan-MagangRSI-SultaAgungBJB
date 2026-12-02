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
        _count: { select: { reports: true } },
      },
    });

    return res.status(200).json({ data: mentees });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Gagal mengambil daftar peserta bimbingan" });
  }
});

module.exports = router;
