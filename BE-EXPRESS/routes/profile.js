const express = require("express");
const multer = require("multer");
const { Readable } = require("stream");
const cloudinary = require("cloudinary").v2;
const prisma = require("../lib/prisma");
const { authenticate } = require("../middlewares/auth");

const router = express.Router();

// semua route di file ini wajib login
router.use(authenticate);

const select = {
  id: true,
  username: true,
  name: true,
  role: true,
  email: true,
  telepon: true,
  institusi: true,
  jurusan: true,
  divisi: true,
  tanggalMulaiMagang: true,
  bio: true,
  fotoProfilUrl: true,
};

const batasUkuranFoto = 2 * 1024 * 1024;
const tipeFotoDiizinkan = ["image/jpeg", "image/png", "image/webp"];

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const parserFoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: batasUkuranFoto, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!tipeFotoDiizinkan.includes(file.mimetype)) {
      return callback(new Error("Foto harus berformat JPG, PNG, atau WebP"));
    }
    return callback(null, true);
  },
});

function terimaFoto(req, res, next) {
  parserFoto.single("foto")(req, res, (error) => {
    if (!error) return next();

    const pesan = error.code === "LIMIT_FILE_SIZE"
      ? "Ukuran foto maksimal 2 MB"
      : error.message || "Foto tidak dapat diproses";
    return res.status(400).json({ message: pesan });
  });
}

function signatureFotoValid(buffer, mimeType) {
  if (mimeType === "image/jpeg") {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (mimeType === "image/webp") {
    return buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
  }
  return false;
}

function uploadFotoCloudinary(buffer, userId) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "maganghub/profile-photos",
        public_id: `user-${userId}-${Date.now()}`,
        resource_type: "image",
        transformation: [{ width: 512, height: 512, crop: "fill", gravity: "face", quality: "auto", fetch_format: "auto" }],
      },
      (error, result) => error ? reject(error) : resolve(result)
    );
    Readable.from(buffer).pipe(stream);
  });
}

function cloudinarySiap() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
}

// GET /profile → data profil milik user yang sedang login
router.get("/", async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select,
    });
    if (!user) return res.status(404).json({ message: "user tidak ditemukan" });
    return res.status(200).json(user);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "terjadi kesalahan server" });
  }
});

const FIELD_TEKS = ["email", "telepon", "institusi", "jurusan", "divisi", "bio"];

// POST /profile/photo -> unggah foto ke Cloudinary, lalu simpan URL di profil.
router.post("/photo", terimaFoto, async (req, res) => {
  if (!cloudinarySiap()) {
    return res.status(503).json({ message: "Penyimpanan foto belum dikonfigurasi" });
  }
  if (!req.file) {
    return res.status(400).json({ message: "Pilih foto terlebih dahulu" });
  }
  if (!signatureFotoValid(req.file.buffer, req.file.mimetype)) {
    return res.status(400).json({ message: "Isi file bukan gambar JPG, PNG, atau WebP yang valid" });
  }

  let fotoBaru;
  let profilTersimpan = false;
  try {
    const profilLama = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { fotoProfilPublicId: true },
    });
    if (!profilLama) return res.status(404).json({ message: "User tidak ditemukan" });

    fotoBaru = await uploadFotoCloudinary(req.file.buffer, req.user.id);
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { fotoProfilUrl: fotoBaru.secure_url, fotoProfilPublicId: fotoBaru.public_id },
      select,
    });
    profilTersimpan = true;

    if (profilLama.fotoProfilPublicId) {
      cloudinary.uploader.destroy(profilLama.fotoProfilPublicId, { resource_type: "image" })
        .catch((error) => console.error("Gagal menghapus foto profil lama dari Cloudinary:", error));
    }

    return res.status(200).json(user);
  } catch (error) {
    if (fotoBaru && !profilTersimpan) {
      cloudinary.uploader.destroy(fotoBaru.public_id, { resource_type: "image" })
        .catch((cleanupError) => console.error("Gagal membersihkan unggahan foto:", cleanupError));
    }
    console.error(error);
    return res.status(500).json({ message: "Gagal menyimpan foto profil" });
  }
});

// DELETE /profile/photo -> hapus foto milik user yang sedang login.
router.delete("/photo", async (req, res) => {
  try {
    const profilLama = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { fotoProfilPublicId: true },
    });
    if (!profilLama) return res.status(404).json({ message: "User tidak ditemukan" });

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { fotoProfilUrl: null, fotoProfilPublicId: null },
      select,
    });

    if (profilLama.fotoProfilPublicId && cloudinarySiap()) {
      try {
        await cloudinary.uploader.destroy(profilLama.fotoProfilPublicId, { resource_type: "image" });
      } catch (error) {
        console.error("Gagal menghapus aset foto profil dari Cloudinary:", error);
      }
    }

    return res.status(200).json(user);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Gagal menghapus foto profil" });
  }
});

// PATCH /profile → ubah profil. Hanya field yang DIKIRIM yang diubah.
router.patch("/", async (req, res) => {
  try {
    const body = req.body || {};
    const data = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (!name) return res.status(400).json({ message: "nama tidak boleh kosong" });
      if (name.length > 100) return res.status(400).json({ message: "nama terlalu panjang" });
      data.name = name;
    }

    for (const f of FIELD_TEKS) {
      if (body[f] === undefined) continue;
      const v = String(body[f] ?? "").trim();
      if (v.length > (f === "bio" ? 1000 : 191)) {
        return res.status(400).json({ message: `${f} terlalu panjang` });
      }
      data[f] = v === "" ? null : v; // kosong → NULL di database
    }

    if (data.email) {
      data.email = data.email.toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(data.email)) {
        return res.status(400).json({ message: "format email tidak valid" });
      }
    }
    if (data.telepon && !/^[0-9+\-\s]{8,16}$/.test(data.telepon)) {
      return res.status(400).json({ message: "nomor telepon tidak valid" });
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ message: "tidak ada data yang diubah" });
    }

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data,
      select,
    });
    return res.status(200).json(user);
  } catch (err) {
    if (err.code === "P2002") {
      return res.status(400).json({ message: "email sudah digunakan" });
    }
    console.error(err);
    return res.status(500).json({ message: "terjadi kesalahan server" });
  }
});

module.exports = router;
