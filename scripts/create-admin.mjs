// Membuat atau mengatur ulang akun admin di D1.
// Pemakaian: node scripts/create-admin.mjs --local   (atau --remote)
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { spawnSync } from "node:child_process";

const target = process.argv[2];
if (!["--local", "--remote"].includes(target)) {
  console.error("Pakai: node scripts/create-admin.mjs --local   atau   --remote");
  process.exit(1);
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();
const write = rl._writeToOutput?.bind(rl);
let hidden = false;
rl._writeToOutput = (text) => { if (!hidden) write?.(text); };

async function ask(label, secret = false) {
  process.stdout.write(label);
  hidden = secret;
  const { value = "" } = await lines.next();
  hidden = false;
  if (secret) process.stdout.write("\n");
  return value;
}

const stop = (message) => { console.error(message); process.exit(1); };

const email = (await ask("Email admin: ")).trim().toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) stop("Format email belum valid.");
const name = (await ask("Nama admin: ")).trim().slice(0, 80) || "Administrator Ruang Riset";
const password = await ask("Kata sandi (12-128 karakter, tidak ditampilkan): ", true);
if (password.length < 12 || password.length > 128) stop("Kata sandi harus 12-128 karakter.");
if (password === "AdminDemo2026!") stop("Jangan pakai kata sandi demo.");
if (password !== (await ask("Ulangi kata sandi: ", true))) stop("Kata sandi tidak sama.");
rl.close();

const salt = crypto.randomBytes(16).toString("hex");
const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }).toString("hex");
const q = (value) => `'${String(value).replace(/'/g, "''")}'`;

const sql = `INSERT INTO users (id, name, email, salt, password_hash, role, created_at)
VALUES (${q(crypto.randomUUID())}, ${q(name)}, ${q(email)}, ${q(salt)}, ${q(hash)}, 'admin', ${Date.now()})
ON CONFLICT(email) DO UPDATE SET
  name = excluded.name, salt = excluded.salt, password_hash = excluded.password_hash,
  role = 'admin', status = 'active', session_version = session_version + 1;
`;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rr-admin-"));
const file = path.join(dir, "admin.sql");
fs.writeFileSync(file, sql, { mode: 0o600 });
let status = 1;
try {
  status = spawnSync(`npx wrangler d1 execute ruang-riset-db ${target} --yes --file="${file}"`, { stdio: "inherit", shell: true }).status;
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
if (status !== 0) stop("Gagal menyimpan akun admin.");
console.log(`\nAkun admin ${email} tersimpan (${target.slice(2)}).`);
