import crypto from "node:crypto";
import { json, fail, readJson, assertAllowedOrigin, HttpError } from "./http.js";

const COOKIE_NAME = "ps_session";
const TOKEN_TTL_SECONDS = 60 * 60 * 12;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Sama persis dengan server lama agar hash password lama tetap berlaku.
const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

const normalizeEmail = (value) => String(value || "").trim().toLowerCase();
const cleanText = (value, max) => String(value ?? "").trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").slice(0, max);
const base64url = (value) => Buffer.from(value).toString("base64url");

function getSecret(env) {
  const secret = env.SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error("SESSION_SECRET belum diatur atau kurang dari 32 byte.");
  return secret;
}

const hmac = (secret, input) => crypto.createHmac("sha256", secret).update(input).digest();

function scrypt(password, salt) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, SCRYPT_OPTIONS, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

async function verifyPassword(password, salt, expected) {
  if (typeof salt !== "string" || typeof expected !== "string" || !/^[a-f0-9]{128}$/i.test(expected)) return false;
  const actual = await scrypt(password, salt);
  const wanted = Buffer.from(expected, "hex");
  return actual.length === wanted.length && crypto.timingSafeEqual(actual, wanted);
}

function createToken(user, secret) {
  const payload = { sub: user.id, exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS, sv: Number(user.session_version || 0) };
  const input = `${base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }))}.${base64url(JSON.stringify(payload))}`;
  return `${input}.${hmac(secret, input).toString("base64url")}`;
}

function decodeToken(token, secret) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  const expected = hmac(secret, `${parts[0]}.${parts[1]}`);
  const actual = Buffer.from(parts[2], "base64url");
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (!payload.sub || !Number.isFinite(payload.exp) || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function getCookie(request, name) {
  for (const entry of (request.headers.get("cookie") || "").split(";")) {
    const [key, ...value] = entry.trim().split("=");
    if (key === name) return value.join("=");
  }
  return "";
}

function cookie(url, value, maxAge) {
  const secure = url.protocol === "https:" ? "; Secure" : "";
  return `${COOKIE_NAME}=${value}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function safeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    status: row.status,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at || null,
    learningAnalyticsConsent: row.role === "user" && row.learning_analytics_consent === 1,
    learningAnalyticsConsentAt: row.learning_consent_at || null,
    learningAnalyticsConsentPolicyVersion: row.learning_consent_policy_version || null,
    learningAnalyticsRevokedAt: row.learning_revoked_at || null,
  };
}

// Dipakai juga oleh endpoint berikutnya yang wajib login.
export async function requireAuth(request, env) {
  const payload = decodeToken(getCookie(request, COOKIE_NAME), getSecret(env));
  if (!payload) throw new HttpError(401, "Sesi berakhir. Silakan masuk kembali.");
  const user = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(payload.sub).first();
  if (!user) throw new HttpError(401, "Sesi tidak lagi berlaku. Silakan masuk kembali.");
  if (user.status === "suspended") throw new HttpError(403, "Akun Anda sedang dinonaktifkan. Hubungi administrator untuk mendapatkan bantuan.");
  if (Number(payload.sv ?? 0) !== Number(user.session_version || 0)) throw new HttpError(401, "Sesi telah dicabut. Silakan masuk kembali.");
  return user;
}

export async function requireAdmin(request, env) {
  const user = await requireAuth(request, env);
  if (user.role !== "admin") throw new HttpError(403, "Akses khusus administrator.");
  return user;
}

// Hitung percobaan di D1 (memori Worker tidak bisa diandalkan).
// Mengembalikan 0 bila masih diizinkan, atau jumlah detik untuk menunggu.
async function rateLimit(env, key, limit, windowMs) {
  const now = Date.now();
  const row = await env.DB.prepare(`
    INSERT INTO rate_limits (key, count, expires_at) VALUES (?1, 1, ?2)
    ON CONFLICT(key) DO UPDATE SET
      count = CASE WHEN expires_at <= ?3 THEN 1 ELSE count + 1 END,
      expires_at = CASE WHEN expires_at <= ?3 THEN ?2 ELSE expires_at END
    RETURNING count, expires_at
  `).bind(key, now + windowMs, now).first();
  return row.count > limit ? Math.max(1, Math.ceil((row.expires_at - now) / 1000)) : 0;
}

const tooMany = (message, seconds) => fail(429, message, { "Retry-After": String(seconds) });
const clientIp = (request) => request.headers.get("cf-connecting-ip") || "unknown";
const identityKey = (env, email) => hmac(getSecret(env), email).toString("hex");

async function register(request, env, url) {
  const secret = getSecret(env);
  const ipRetry = await rateLimit(env, `register:ip:${clientIp(request)}`, 5, 60 * 60 * 1000);
  if (ipRetry) return tooMany("Terlalu banyak pendaftaran dari jaringan ini. Coba kembali nanti.", ipRetry);

  const body = await readJson(request);
  const name = cleanText(body.name, 80);
  const email = normalizeEmail(body.email);
  const password = String(body.password || "");
  if (name.length < 2) return fail(400, "Nama minimal 2 karakter.");
  if (!EMAIL_PATTERN.test(email) || email.length > 254) return fail(400, "Format email belum valid.");
  if (password.length < 10 || password.length > 128) return fail(400, "Kata sandi harus terdiri dari 10–128 karakter.");

  const identityRetry = await rateLimit(env, `register:identity:${identityKey(env, email)}`, 3, 60 * 60 * 1000);
  if (identityRetry) return tooMany("Permintaan pendaftaran untuk identitas ini dibatasi. Coba kembali nanti.", identityRetry);

  const duplicate = () => fail(409, "Email sudah terdaftar. Silakan masuk.");
  if (await env.DB.prepare("SELECT 1 FROM users WHERE email = ?").bind(email).first()) return duplicate();

  const salt = crypto.randomBytes(16).toString("hex");
  const hash = (await scrypt(password, salt)).toString("hex");
  let user;
  try {
    user = await env.DB.prepare(`
      INSERT INTO users (id, name, email, salt, password_hash, created_at)
      VALUES (?, ?, ?, ?, ?, ?) RETURNING *
    `).bind(crypto.randomUUID(), name, email, salt, hash, Date.now()).first();
  } catch (error) {
    if (String(error.message).includes("UNIQUE")) return duplicate();
    throw error;
  }
  return json({ user: safeUser(user) }, 201, { "Set-Cookie": cookie(url, createToken(user, secret), TOKEN_TTL_SECONDS) });
}

async function login(request, env, ctx, url) {
  const secret = getSecret(env);
  const body = await readJson(request);
  const email = normalizeEmail(body.email);
  const password = String(body.password || "");
  if (!EMAIL_PATTERN.test(email) || email.length > 254) return fail(400, "Format email belum valid.");
  if (password.length < 1 || password.length > 128) return fail(400, "Kata sandi tidak valid.");

  const accountKey = `login:identity:${identityKey(env, email)}`;
  const retry = Math.max(
    await rateLimit(env, accountKey, 10, 15 * 60 * 1000),
    await rateLimit(env, `login:ip:${clientIp(request)}`, 30, 15 * 60 * 1000),
  );
  if (retry) return tooMany("Terlalu banyak percobaan masuk. Coba kembali beberapa saat lagi.", retry);

  const found = await env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(email).first();
  // Tetap hitung hash walau email tidak ada, agar waktu respons tidak membocorkan akun.
  const valid = await verifyPassword(password, found?.salt ?? "0".repeat(32), found?.password_hash ?? "0".repeat(128));
  if (!found || !valid) return fail(401, "Email atau kata sandi tidak sesuai.");
  if (found.status === "suspended") return fail(403, "Akun Anda sedang dinonaktifkan. Hubungi administrator untuk mendapatkan bantuan.");

  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET last_login_at = ? WHERE id = ?").bind(now, found.id),
    env.DB.prepare("DELETE FROM rate_limits WHERE key = ?").bind(accountKey),
  ]);
  ctx.waitUntil(env.DB.prepare("DELETE FROM rate_limits WHERE expires_at <= ?").bind(now).run());
  const user = { ...found, last_login_at: now };
  return json({ user: safeUser(user) }, 200, { "Set-Cookie": cookie(url, createToken(user, secret), TOKEN_TTL_SECONDS) });
}

export async function handleAuth(request, env, ctx, url) {
  const route = `${request.method} ${url.pathname}`;
  if (request.method !== "GET") assertAllowedOrigin(request, env, url);

  if (route === "POST /api/auth/register") return register(request, env, url);
  if (route === "POST /api/auth/login") return login(request, env, ctx, url);
  if (route === "POST /api/auth/logout") return json({ ok: true }, 200, { "Set-Cookie": cookie(url, "", 0) });
  if (route === "GET /api/auth/me") return json({ user: safeUser(await requireAuth(request, env)) });
  return null;
}
