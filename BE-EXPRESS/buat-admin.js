require("dotenv").config();

const readline = require("node:readline");
const bcrypt = require("bcrypt");
const prisma = require("./lib/prisma");

function tanya(prompt) {
  const terminal = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    terminal.question(prompt, (jawaban) => {
      terminal.close();
      resolve(jawaban.trim());
    });
  });
}

function tanyaPassword(prompt) {
  const input = process.stdin;

  if (!input.isTTY || typeof input.setRawMode !== "function") {
    throw new Error("Jalankan skrip ini langsung dari terminal interaktif.");
  }

  return new Promise((resolve, reject) => {
    const karakter = [];
    const modeRawSebelumnya = input.isRaw;

    function selesai(error) {
      input.off("data", saatDiketik);
      input.setRawMode(Boolean(modeRawSebelumnya));
      input.pause();
      process.stdout.write("\n");

      if (error) reject(error);
      else resolve(karakter.join(""));
    }

    function saatDiketik(buffer) {
      for (const huruf of buffer.toString("utf8")) {
        if (huruf === "\u0003") {
          selesai(new Error("Input password dibatalkan."));
          return;
        }

        if (huruf === "\r" || huruf === "\n") {
          selesai();
          return;
        }

        if (huruf === "\u007f" || huruf === "\b") {
          if (karakter.length > 0) {
            karakter.pop();
            process.stdout.write("\b \b");
          }
          continue;
        }

        karakter.push(huruf);
        process.stdout.write("*");
      }
    }

    process.stdout.write(prompt);
    input.setRawMode(true);
    input.resume();
    input.on("data", saatDiketik);
  });
}

async function main() {
  const username = await tanya("Username admin yang akan dibuat/dirotasi: ");
  if (!username) throw new Error("Username admin wajib diisi.");

  const password = await tanyaPassword("Password admin baru (minimal 6 karakter): ");
  if (password.length < 6) {
    throw new Error("Password minimal 6 karakter.");
  }

  const akunLama = await prisma.user.findUnique({
    where: { username },
    select: { id: true, role: true },
  });

  if (akunLama && akunLama.role !== "ADMIN") {
    throw new Error("Username tersebut sudah dipakai akun non-admin.");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  if (akunLama) {
    await prisma.user.update({
      where: { id: akunLama.id },
      data: { password: hashedPassword },
    });
    console.log("Password akun admin berhasil diperbarui.");
    return;
  }

  const name = await tanya("Nama Admin: ");
  if (!name) throw new Error("Nama Admin wajib diisi untuk akun baru.");

  await prisma.user.create({
    data: { username, password: hashedPassword, name, role: "ADMIN" },
  });
  console.log("Akun admin berhasil dibuat.");
}

main()
  .catch((error) => {
    console.error("Gagal menyiapkan akun Admin:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
