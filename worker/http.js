const MAX_JSON_BYTES = 512 * 1024;

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function json(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "same-origin",
      "X-Frame-Options": "DENY",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
      ...extraHeaders,
    },
  });
}

export const fail = (status, message, extraHeaders) => json({ error: message }, status, extraHeaders);

export async function readJson(request) {
  const type = (request.headers.get("content-type") || "").toLowerCase();
  if (!/^application\/json(?:\s*;|$)/.test(type)) throw new HttpError(415, "Content-Type harus application/json.");

  // Baca bertahap agar body yang terlalu besar langsung dihentikan.
  const chunks = [];
  let size = 0;
  if (request.body) {
    for await (const chunk of request.body) {
      size += chunk.byteLength;
      if (size > MAX_JSON_BYTES) throw new HttpError(413, "Ukuran permintaan terlalu besar.");
      chunks.push(chunk);
    }
  }
  if (!size) return {};

  let parsed;
  try {
    parsed = JSON.parse(await new Blob(chunks).text());
  } catch {
    throw new HttpError(400, "Format JSON tidak valid.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new HttpError(400, "Body harus berupa objek JSON.");
  return parsed;
}

// Request tulis hanya boleh berasal dari aplikasi sendiri (atau daftar APP_ORIGINS).
export function assertAllowedOrigin(request, env, url) {
  const origin = request.headers.get("origin");
  const extra = (env.APP_ORIGINS || "").split(",").map((v) => v.trim()).filter(Boolean);
  const crossSite = request.headers.get("sec-fetch-site") === "cross-site";
  if (crossSite || !origin || (origin !== url.origin && !extra.includes(origin))) {
    throw new HttpError(403, "Origin tidak diizinkan.");
  }
}

export const boundedNumber = (value, fallback, min, max) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.floor(number))) : fallback;
};

export const cleanText = (value, max = 500) =>
  String(value ?? "").trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").slice(0, max);

export const parseJson = (text, fallback) => {
  try { return JSON.parse(text) ?? fallback; } catch { return fallback; }
};
