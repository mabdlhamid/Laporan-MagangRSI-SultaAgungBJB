const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const prisma = require("../lib/prisma");

const router = express.Router();

// POST /login
// Body: { "username": "...", "password": "..." }
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body || {};

    if (!username && !password) {
      return res.status(400).json({ message: "Login Gagal" });
    }

    if (!username) {
      return res.status(400).json({ message: "username harus terisi" });
    }

    if (!password) {
      return res.status(400).json({ message: "password harus terisi" });
    }

    const user = await prisma.user.findUnique({ where: { username } });

    // pesan sengaja sama untuk username salah dan password salah
    if (!user) {
      return res.status(401).json({ message: "username atau password salah" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "username atau password salah" });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
       id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    token,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "terjadi kesalahan pada server" });
  }
});

module.exports = router;
