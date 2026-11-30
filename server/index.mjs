import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { finished } from 'node:stream/promises';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadEnvFile() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!match || match[1] in process.env) continue;
    process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}
loadEnvFile();
// `npm run dev` sets NODE_ENV=development; direct/server deployment defaults to production.
if (!process.env.NODE_ENV) process.env.NODE_ENV = 'production';

const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads', 'modules');
const DB_FILE = path.join(DATA_DIR, 'store.json');
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '127.0.0.1';
const IS_PROD = process.env.NODE_ENV === 'production';
const COOKIE_NAME = 'ps_session';
const TOKEN_TTL_SECONDS = 60 * 60 * 12;
const LEARNING_CONSENT_POLICY_VERSION = process.env.LEARNING_CONSENT_POLICY_VERSION || '2026-11-v1';
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const MAX_PDF_BYTES = 20 * 1024 * 1024;
const defaultDevOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:8787', 'http://127.0.0.1:8787'];
const ALLOWED_ORIGINS = new Set((process.env.APP_ORIGINS ? process.env.APP_ORIGINS.split(',') : (IS_PROD ? [] : defaultDevOrigins)).map((value) => value.trim()).filter(Boolean));
const CURRENT_SCHEMA_VERSION = 3;
const ALLOW_FIRST_BOOTSTRAP = process.env.ALLOW_FIRST_BOOTSTRAP === 'true' || (!IS_PROD && process.env.ALLOW_FIRST_BOOTSTRAP !== 'false');
fs.mkdirSync(UPLOAD_DIR, { recursive: true, mode: 0o700 });
try { fs.chmodSync(DATA_DIR, 0o700); } catch { /* Windows / filesystem without chmod support. */ }

const now = () => Date.now();
const makeId = () => crypto.randomUUID();
const normalizeEmail = (value) => String(value || '').trim().toLowerCase();
const slugify = (value) => String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 54) || 'materi';
const base64url = (value) => Buffer.from(value).toString('base64url');

function seedThreads() {
  const ago = (days, hours = 0) => now() - (days * 24 + hours) * 60 * 60 * 1000;
  return [
    { id: 'demo-01', title: 'Bagaimana menentukan uji statistik yang tepat untuk dua variabel?', body: 'Saya sedang meneliti hubungan antara intensitas belajar dan nilai ujian. Kedua variabel saya berbentuk numerik. Apakah langsung menggunakan korelasi Pearson, atau ada pemeriksaan asumsi yang perlu dilakukan terlebih dahulu? Saya ingin memastikan pemilihan metode analisis sesuai dengan tujuan dan karakteristik data.', category: 'Analisis Data', author: 'Alya Putri', authorId: null, createdAt: ago(0, 3), votes: 18, voterIds: [], solved: false, tags: ['Uji statistik', 'Korelasi', 'Asumsi'], isDemo: true, replies: [ { id: 'r-01', author: 'Raka Pratama', authorId: null, body: 'Mulai dari tujuan analisis dan skala pengukuran. Untuk hubungan dua variabel numerik, periksa pola hubungan melalui scatter plot dan asumsi yang relevan. Pearson sesuai untuk hubungan linear dengan kondisi yang memadai; Spearman dapat dipertimbangkan untuk hubungan monotonik atau data ordinal.', createdAt: ago(0, 2), isExpert: true }, { id: 'r-02', author: 'Nadia S.', authorId: null, body: 'Saya juga menyarankan membaca plot terlebih dahulu, jangan hanya memilih uji berdasarkan nama variabel.', createdAt: ago(0, 1) } ] },
    { id: 'demo-02', title: 'Menentukan ukuran sampel ketika jumlah populasi belum diketahui', body: 'Penelitian saya menggunakan survei daring untuk kelompok yang populasinya tidak memiliki daftar anggota pasti. Referensi yang saya temukan memberikan beberapa rumus ukuran sampel. Bagaimana cara memilih pendekatan yang dapat dipertanggungjawabkan dan apa saja asumsi yang harus dijelaskan di bab metode?', category: 'Sampling', author: 'Fajar Ramadhan', authorId: null, createdAt: ago(1, 5), votes: 24, voterIds: [], solved: true, tags: ['Ukuran sampel', 'Populasi', 'Survei'], isDemo: true, replies: [ { id: 'r-03', author: 'Dina Kurnia', authorId: null, body: 'Jelaskan terlebih dahulu definisi populasi sasaran, teknik perekrutan responden, tingkat presisi atau margin of error yang dituju, dan keterbatasan kerangka sampel. Rumus bukan pengganti penjelasan desain sampling.', createdAt: ago(1, 3), isExpert: true } ] },
    { id: 'demo-03', title: 'Apakah kuesioner yang diadaptasi dari jurnal perlu diuji validitas ulang?', body: 'Saya menemukan instrumen dari artikel jurnal yang relevan dengan topik skripsi. Instrumen tersebut sudah pernah diuji oleh peneliti sebelumnya. Apakah saya tetap harus melakukan uji coba pada responden penelitian saya? Bagaimana menuliskan proses adaptasi instrumen dengan benar?', category: 'Instrumen', author: 'Nabila Azzahra', authorId: null, createdAt: ago(2, 7), votes: 13, voterIds: [], solved: false, tags: ['Kuesioner', 'Validitas', 'Reliabilitas'], isDemo: true, replies: [ { id: 'r-04', author: 'Bagas W.', authorId: null, body: 'Periksa kesesuaian konteks, bahasa, populasi, dan prosedur administrasi. Adaptasi dapat mengubah karakteristik instrumen, sehingga uji coba atau evaluasi ulang biasanya tetap perlu direncanakan dan dijelaskan.', createdAt: ago(2, 2), isExpert: true } ] },
    { id: 'demo-04', title: 'Perbedaan rumusan masalah, tujuan penelitian, dan hipotesis', body: 'Saya masih kesulitan memastikan ketiga bagian ini saling konsisten. Bolehkah teman-teman berbagi contoh sederhana yang menunjukkan bagaimana satu rumusan masalah diturunkan menjadi tujuan dan hipotesis penelitian?', category: 'Metodologi', author: 'Aditya Saputra', authorId: null, createdAt: ago(3, 4), votes: 9, voterIds: [], solved: false, tags: ['Rumusan masalah', 'Tujuan', 'Hipotesis'], isDemo: true, replies: [ { id: 'r-05', author: 'Maya Puspita', authorId: null, body: 'Coba gunakan satu fokus yang sama. Rumusan masalah berbentuk pertanyaan, tujuan menyatakan apa yang hendak dicapai untuk menjawab pertanyaan tersebut, sedangkan hipotesis adalah dugaan sementara yang dapat diuji bila desain penelitian memang memerlukannya.', createdAt: ago(3, 1) } ] },
    { id: 'demo-05', title: 'Kapan sebaiknya menggunakan pendekatan kuantitatif dan kapan kualitatif?', body: 'Topik saya berkaitan dengan pengalaman mahasiswa menggunakan layanan akademik. Saya tertarik menghitung tingkat kepuasan sekaligus memahami alasan di balik penilaian tersebut. Apakah mixed methods menjadi pilihan yang masuk akal untuk tujuan seperti ini?', category: 'Metodologi', author: 'Siti Rahma', authorId: null, createdAt: ago(4, 6), votes: 21, voterIds: [], solved: true, tags: ['Kuantitatif', 'Kualitatif', 'Mixed methods'], isDemo: true, replies: [ { id: 'r-06', author: 'Raka Pratama', authorId: null, body: 'Mixed methods dapat dipertimbangkan ketika kedua jenis bukti memang dibutuhkan dan ada rencana integrasi hasilnya. Tetapkan apakah desainnya sequential atau concurrent, serta jelaskan pada tahap mana temuan kuantitatif dan kualitatif akan digabungkan.', createdAt: ago(4, 2), isExpert: true } ] },
    { id: 'demo-06', title: 'Bagaimana menyajikan statistik deskriptif untuk data kategorik?', body: 'Data saya terdiri atas jenis kelamin, program studi, dan kategori tingkat kepuasan. Apakah cukup menggunakan tabel frekuensi dan persentase? Apakah diagram batang lebih tepat dibandingkan diagram lingkaran untuk menyajikan hasilnya?', category: 'Analisis Data', author: 'Kevin Maulana', authorId: null, createdAt: ago(6, 2), votes: 7, voterIds: [], solved: false, tags: ['Deskriptif', 'Frekuensi', 'Visualisasi'], isDemo: true, replies: [] },
  ];
}

function seedData() {
  return {
    users: [],
    adminAuditLogs: [],
    learningSnapshots: {},
    videos: [
      { id: 'jenis-penelitian', title: 'Jenis-Jenis Penelitian: Kualitatif, Kuantitatif, dan Mixed Methods', creator: 'Indonesian Publication Center', category: 'Dasar Metode', description: 'Pengantar untuk mengenali karakteristik pendekatan kualitatif, kuantitatif, dan metode campuran, beserta contoh penggunaannya dalam penelitian.', youtubeId: 'MNxd8w3Dgk0', tags: ['Kualitatif', 'Kuantitatif', 'Mixed methods'] },
      { id: 'pengumpulan-data', title: 'Teknik Pengumpulan Data dan Instrumen Penelitian Kuantitatif', creator: 'Rabbani Ischak', category: 'Pengumpulan Data', description: 'Membahas sumber data dan berbagai cara pengumpulan data seperti tes, kuesioner, wawancara, observasi, serta dokumentasi.', youtubeId: 'sW1SlUSfnS0', tags: ['Instrumen', 'Kuesioner', 'Data primer & sekunder'] },
      { id: 'penelitian-kualitatif', title: 'Metode Penelitian Data Kualitatif', creator: 'Dedi Irwansyah', category: 'Pendekatan Penelitian', description: 'Materi pengantar mengenai metode penelitian kualitatif. Tautan video dirujuk melalui repositori institusi pendidikan.', youtubeId: '-suudNQ9X34', tags: ['Kualitatif', 'Data naratif', 'Metodologi'] },
    ],
    modules: [
      { id: 'pengantar-metode-penelitian', title: 'Pengantar Metode Penelitian', description: 'Mengenali alur penelitian, membedakan pendekatan, serta memahami hubungan masalah, data, instrumen, dan analisis.', topic: 'Dasar Metode', file: '/modul-pembelajaran/01-pengantar-metode-penelitian.pdf', fileSize: '69 KB', pages: 5, level: 'Dasar', badge: 'Materi pilihan', readingTime: '10 menit', outcomes: 'Memahami alur umum penelitian dan memilih pendekatan awal yang sesuai dengan pertanyaan penelitian.' },
      { id: 'rumusan-masalah-tujuan-hipotesis', title: 'Merumuskan Masalah, Tujuan, dan Hipotesis', description: 'Latihan menyusun pertanyaan penelitian yang fokus serta menurunkan tujuan dan hipotesis yang konsisten.', topic: 'Perancangan Riset', file: '/modul-pembelajaran/02-rumusan-masalah-tujuan-hipotesis.pdf', fileSize: '70 KB', pages: 5, level: 'Dasar', badge: 'Materi contoh', readingTime: '12 menit', outcomes: 'Menghasilkan rumusan masalah dan tujuan yang selaras dengan rancangan penelitian.' },
      { id: 'teknik-sampling-populasi-sampel', title: 'Teknik Sampling: Populasi dan Sampel', description: 'Memahami unit analisis, kerangka sampel, teknik pemilihan sampel, dan pertimbangan ukuran sampel.', topic: 'Sampling', file: '/modul-pembelajaran/03-teknik-sampling-populasi-sampel.pdf', fileSize: '70 KB', pages: 5, level: 'Menengah', badge: 'Materi contoh', readingTime: '15 menit', outcomes: 'Membedakan teknik sampling dan menjelaskan konsekuensi desain sampel secara transparan.' },
      { id: 'dasar-analisis-statistik-deskriptif', title: 'Dasar Analisis Statistik Deskriptif', description: 'Menyajikan data dengan tabel, ukuran pemusatan dan penyebaran, serta visualisasi yang sesuai.', topic: 'Analisis Data', file: '/modul-pembelajaran/04-analisis-statistik-deskriptif.pdf', fileSize: '70 KB', pages: 5, level: 'Dasar', badge: 'Materi contoh', readingTime: '14 menit', outcomes: 'Memilih ringkasan numerik dan grafik yang sesuai dengan skala serta karakteristik data.' },
    ],
    threads: seedThreads(),
    events: [],
  };
}

const INSTANCE_LOCK = path.join(DATA_DIR, '.server.lock');
function acquireInstanceLock() {
  const writeLock = () => fs.writeFileSync(INSTANCE_LOCK, JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }), { flag: 'wx', mode: 0o600 });
  try { writeLock(); return; }
  catch (error) {
    if (error.code !== 'EEXIST') throw error;
    let existingPid = 0;
    try { existingPid = Number(JSON.parse(fs.readFileSync(INSTANCE_LOCK, 'utf8')).pid); } catch { existingPid = 0; }
    let alive = false;
    if (Number.isInteger(existingPid) && existingPid > 0) {
      try { process.kill(existingPid, 0); alive = true; } catch (probeError) { alive = probeError.code === 'EPERM'; }
    }
    if (alive) throw new Error(`Server lain sudah memakai DATA_DIR yang sama (PID ${existingPid}). Jangan jalankan beberapa instance dengan database JSON.`);
    fs.rmSync(INSTANCE_LOCK, { force: true });
    writeLock();
    console.warn('[DATA] Lock proses lama dibersihkan karena PID tidak aktif.');
  }
}
acquireInstanceLock();

let db;
const defaults = seedData();
const stageCatalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'stages.json'), 'utf8'));
const skillDefinitions = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'skills.json'), 'utf8'));
const MODULE_CATALOG = new Map();
for (const file of fs.readdirSync(path.join(ROOT, 'content', 'modules')).filter((name) => /^m\d+\.json$/.test(name))) {
  const definition = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'modules', file), 'utf8'));
  const stage = stageCatalog.find((item) => item.modules?.includes(definition.id));
  MODULE_CATALOG.set(definition.id, { title: definition.title, phase: stage?.phase || 'A', totalActivities: Array.isArray(definition.activities) ? definition.activities.length : 0 });
}
const SKILL_CATALOG = new Map(skillDefinitions.map((item) => [item.id, { name: item.name, group: item.group }]));

function validateDatabaseShape(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Root database harus berupa objek JSON.');
  for (const key of ['users', 'videos', 'modules', 'threads', 'events']) {
    if (value[key] !== undefined && !Array.isArray(value[key])) throw new Error(`Skema database tidak valid: ${key} harus berupa array.`);
  }
  if (value.learningSnapshots !== undefined && (!value.learningSnapshots || typeof value.learningSnapshots !== 'object' || Array.isArray(value.learningSnapshots))) {
    throw new Error('Skema database tidak valid: learningSnapshots harus berupa objek.');
  }
  return value;
}

function migrateDatabase(value) {
  const migrated = validateDatabaseShape(value);
  const oldVersion = Number.isInteger(migrated.schemaVersion) ? migrated.schemaVersion : 0;
  if (oldVersion > CURRENT_SCHEMA_VERSION) throw new Error(`Database menggunakan schemaVersion ${oldVersion}, sedangkan server hanya mendukung sampai ${CURRENT_SCHEMA_VERSION}.`);
  if (oldVersion < 1) {
    migrated.users ??= [];
    migrated.learningSnapshots ??= {};
    migrated.videos ??= defaults.videos;
    migrated.modules ??= defaults.modules;
    migrated.threads ??= defaults.threads;
    migrated.schemaVersion = 1;
  }
  if (oldVersion < 2) {
    migrated.adminAuditLogs ??= [];
    migrated.schemaVersion = 2;
  }
  if (oldVersion < 3) {
    migrated.events ??= defaults.events;
    migrated.schemaVersion = 3;
  }
  migrated.users ??= [];
  migrated.adminAuditLogs ??= [];
  if (!Array.isArray(migrated.adminAuditLogs)) throw new Error('Skema database tidak valid: adminAuditLogs harus berupa array.');
  migrated.learningSnapshots ??= {};
  migrated.videos ??= defaults.videos;
  migrated.modules ??= defaults.modules;
  migrated.threads ??= defaults.threads;
  migrated.events ??= defaults.events;
  for (const existingUser of migrated.users) {
    if (!existingUser || typeof existingUser !== 'object' || !existingUser.id || !existingUser.email) throw new Error('Database berisi record pengguna yang tidak valid.');
    existingUser.status ??= 'active';
    existingUser.sessionVersion = Number.isInteger(existingUser.sessionVersion) ? existingUser.sessionVersion : 0;
  }
  return { database: migrated, needsWrite: oldVersion !== CURRENT_SCHEMA_VERSION };
}

function backupDatabase(reason = 'rotation') {
  if (!fs.existsSync(DB_FILE)) return;
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = `${DB_FILE}.${reason}.${stamp}.bak`;
  fs.copyFileSync(DB_FILE, backupPath, fs.constants.COPYFILE_EXCL);
  try { fs.chmodSync(backupPath, 0o600); } catch { /* best effort */ }
  const backups = fs.readdirSync(DATA_DIR).filter((name) => name.startsWith('store.json.') && name.endsWith('.bak')).sort().reverse();
  for (const stale of backups.slice(3)) fs.rmSync(path.join(DATA_DIR, stale), { force: true });
}

function persist({ initial = false, backup = true } = {}) {
  const tmp = `${DB_FILE}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  const payload = JSON.stringify(db, null, 2);
  let fd;
  try {
    if (backup && !initial) backupDatabase('rotation');
    fd = fs.openSync(tmp, 'wx', 0o600);
    fs.writeFileSync(fd, payload, 'utf8');
    fs.fsyncSync(fd);
    fs.closeSync(fd); fd = undefined;
    fs.renameSync(tmp, DB_FILE);
    try {
      const dirFd = fs.openSync(DATA_DIR, 'r');
      try { fs.fsyncSync(dirFd); } finally { fs.closeSync(dirFd); }
    } catch { /* Directory fsync is not supported on every platform. */ }
  } catch (error) {
    if (fd !== undefined) try { fs.closeSync(fd); } catch { /* ignore cleanup error */ }
    try { fs.rmSync(tmp, { force: true }); } catch { /* ignore cleanup error */ }
    throw error;
  }
}

if (!fs.existsSync(DB_FILE)) {
  if (!ALLOW_FIRST_BOOTSTRAP) throw new Error(`Database ${DB_FILE} belum tersedia. Untuk first-run produksi, set ALLOW_FIRST_BOOTSTRAP=true satu kali setelah backup direktori data disiapkan.`);
  db = { ...seedData(), schemaVersion: CURRENT_SCHEMA_VERSION };
  persist({ initial: true, backup: false });
  console.info('[DATA] Database baru dibuat melalui first-run bootstrap yang diizinkan.');
} else {
  let raw;
  try { raw = fs.readFileSync(DB_FILE, 'utf8'); }
  catch (error) { throw new Error(`Database ditemukan tetapi tidak dapat dibaca (${error.code || error.message}). Startup dihentikan tanpa mengganti data.`); }
  let parsed;
  try { parsed = JSON.parse(raw); }
  catch (error) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const preserved = `${DB_FILE}.corrupt.${stamp}.json`;
    try { fs.copyFileSync(DB_FILE, preserved, fs.constants.COPYFILE_EXCL); } catch { /* original file remains untouched */ }
    throw new Error(`Database JSON rusak. Startup dihentikan; file asli dipertahankan${fs.existsSync(preserved) ? ` dan salinan diagnostik dibuat di ${preserved}` : ''}. Perbaiki dari backup secara manual. Detail: ${error.message}`);
  }
  const migration = migrateDatabase(parsed);
  db = migration.database;
  if (migration.needsWrite) {
    backupDatabase('pre-migration');
    persist({ backup: false });
    console.info(`[DATA] Database dimigrasikan ke schemaVersion ${CURRENT_SCHEMA_VERSION}.`);
  }
}

let jwtSecret;
const secretFile = path.join(DATA_DIR, '.session-secret');
if (process.env.JWT_SECRET) jwtSecret = process.env.JWT_SECRET;
else if (fs.existsSync(secretFile)) jwtSecret = fs.readFileSync(secretFile, 'utf8');
else {
  jwtSecret = crypto.randomBytes(48).toString('base64url');
  fs.writeFileSync(secretFile, jwtSecret, { mode: 0o600 });
}
if (IS_PROD && Buffer.byteLength(jwtSecret) < 32) throw new Error('JWT_SECRET produksi harus memiliki panjang minimal 32 byte.');

const scryptAsync = promisify(crypto.scrypt);
const SCRYPT_CONCURRENCY = Math.max(1, Number(process.env.SCRYPT_CONCURRENCY || 4));
let activeScryptJobs = 0;
const scryptWaiters = [];
async function withScryptSlot(task) {
  if (activeScryptJobs >= SCRYPT_CONCURRENCY) await new Promise((resolve) => scryptWaiters.push(resolve));
  activeScryptJobs += 1;
  try { return await task(); }
  finally { activeScryptJobs -= 1; scryptWaiters.shift()?.(); }
}
async function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = await withScryptSlot(() => scryptAsync(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }));
  return { salt, hash: Buffer.from(hash).toString('hex') };
}
async function verifyPassword(password, salt, expected) {
  if (typeof salt !== 'string' || typeof expected !== 'string' || !/^[a-f0-9]{128}$/i.test(expected)) return false;
  const actual = await withScryptSlot(() => scryptAsync(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }));
  const wanted = Buffer.from(expected, 'hex');
  return actual.length === wanted.length && crypto.timingSafeEqual(Buffer.from(actual), wanted);
}
function createToken(user) {
  const payload = { sub: user.id, exp: Math.floor(now() / 1000) + TOKEN_TTL_SECONDS, sv: Number(user.sessionVersion || 0) };
  const input = `${base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${base64url(JSON.stringify(payload))}`;
  const signature = crypto.createHmac('sha256', jwtSecret).update(input).digest('base64url');
  return `${input}.${signature}`;
}
function decodeToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const input = `${parts[0]}.${parts[1]}`;
  const expected = crypto.createHmac('sha256', jwtSecret).update(input).digest();
  let actual;
  try { actual = Buffer.from(parts[2], 'base64url'); } catch { return null; }
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    if (!payload.sub || !Number.isFinite(payload.exp) || payload.exp <= Math.floor(now() / 1000)) return null;
    return payload;
  } catch { return null; }
}
function resolveSessionUser(req) {
  const payload = decodeToken(getCookie(req, COOKIE_NAME));
  if (!payload) return { user: null, status: 401, message: 'Sesi berakhir. Silakan masuk kembali.' };
  const user = db.users.find((item) => item.id === payload.sub);
  if (!user) return { user: null, status: 401, message: 'Sesi tidak lagi berlaku. Silakan masuk kembali.' };
  if (user.status === 'suspended') return { user: null, status: 403, message: 'Akun Anda sedang dinonaktifkan. Hubungi administrator untuk mendapatkan bantuan.' };
  if (Number(payload.sv ?? 0) !== Number(user.sessionVersion || 0)) return { user: null, status: 401, message: 'Sesi telah dicabut. Silakan masuk kembali.' };
  return { user, status: 200, message: '' };
}
function safeUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role, status: user.status || 'active', createdAt: user.createdAt, lastLoginAt: user.lastLoginAt || null, learningAnalyticsConsent: user.role === 'user' && user.learningAnalyticsConsent === true, learningAnalyticsConsentAt: user.learningAnalyticsConsentAt || null, learningAnalyticsConsentPolicyVersion: user.learningAnalyticsConsentPolicyVersion || null, learningAnalyticsRevokedAt: user.learningAnalyticsRevokedAt || null };
}
function boundedNumber(value, fallback = 0, min = 0, max = 1000000) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.floor(number))) : fallback;
}
function jakartaDateKey(timestamp) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(timestamp);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
function sessionCookie(token) {
  return `${COOKIE_NAME}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${TOKEN_TTL_SECONDS}${IS_PROD ? '; Secure' : ''}`;
}
function clearSessionCookie() {
  return `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${IS_PROD ? '; Secure' : ''}`;
}
function getCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const entry of header.split(';')) {
    const [key, ...value] = entry.trim().split('=');
    if (key === name) return value.join('=');
  }
  return '';
}
function send(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', ...extraHeaders });
  res.end(JSON.stringify(payload));
}
function fail(res, status, message, extraHeaders = {}) { send(res, status, { error: message }, extraHeaders); }
function readBody(req) {
  return new Promise((resolve, reject) => {
    const contentType = String(req.headers['content-type'] || '').toLowerCase();
    if (!/^application\/json(?:\s*;|$)/.test(contentType)) {
      reject(Object.assign(new Error('Content-Type harus application/json.'), { status: 415 }));
      req.resume();
      return;
    }
    const chunks = [];
    let size = 0;
    let tooLarge = false;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) { tooLarge = true; chunks.length = 0; return; }
      if (!tooLarge) chunks.push(chunk);
    });
    req.on('end', () => {
      if (tooLarge) return reject(Object.assign(new Error('Ukuran permintaan terlalu besar.'), { status: 413 }));
      try {
        const parsed = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return reject(Object.assign(new Error('Body harus berupa objek JSON.'), { status: 400 }));
        resolve(parsed);
      } catch (error) {
        reject(Object.assign(new Error('Format JSON tidak valid.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}
function assertAllowedOrigin(req) {
  const origin = req.headers.origin;
  const fetchSite = req.headers['sec-fetch-site'];
  if (fetchSite === 'cross-site') throw Object.assign(new Error('Request lintas-origin tidak diizinkan.'), { status: 403 });
  if (!origin || !ALLOWED_ORIGINS.has(origin)) throw Object.assign(new Error('Origin tidak diizinkan. Periksa APP_ORIGINS pada konfigurasi server.'), { status: 403 });
}
function requireAuth(req, res) {
  const result = resolveSessionUser(req);
  if (!result.user) { fail(res, result.status, result.message); return null; }
  return result.user;
}
function requireAdmin(req, res) {
  const user = requireAuth(req, res);
  if (!user) return null;
  if (user.role !== 'admin') { fail(res, 403, 'Akses khusus administrator.'); return null; }
  return user;
}
function cleanText(value, maxLength = 500) {
  return String(value ?? '').trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, maxLength);
}
function validateYoutubeId(value) {
  const id = cleanText(value, 32);
  return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}
function youtubeIdFromUrl(value) {
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    let id = '';
    if (hostname === 'youtu.be' || hostname.endsWith('.youtu.be')) {
      id = url.pathname.split('/').filter(Boolean)[0] || '';
    } else if (
      ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'].includes(hostname)
      || hostname.endsWith('.youtube.com') || hostname.endsWith('.youtube-nocookie.com')
    ) {
      id = url.searchParams.get('v') || url.pathname.match(/\/(?:embed|shorts|live)\/([^/?]+)/)?.[1] || '';
    }
    return validateYoutubeId(id);
  } catch { return validateYoutubeId(value); }
}

const rateBuckets = new Map();
const RATE_BUCKET_CAP = 20000;
function clientIp(req) { const forwarded = process.env.TRUST_PROXY === 'true' ? req.headers['x-forwarded-for'] : ''; return String(forwarded || req.socket.remoteAddress || 'unknown').split(',')[0].trim().slice(0, 80); }
function identityKey(email) { return crypto.createHmac('sha256', jwtSecret).update(normalizeEmail(email)).digest('hex'); }
function checkRateLimit(keys, limit, windowMs) {
  const timestamp = now();
  let retryAfter = 0;
  for (const key of keys) {
    const entry = rateBuckets.get(key);
    if (entry && entry.expiresAt > timestamp && entry.count >= limit) retryAfter = Math.max(retryAfter, Math.ceil((entry.expiresAt - timestamp) / 1000));
  }
  if (retryAfter) return retryAfter;
  for (const key of keys) {
    let entry = rateBuckets.get(key);
    if (!entry || entry.expiresAt <= timestamp) entry = { count: 0, expiresAt: timestamp + windowMs };
    entry.count += 1;
    rateBuckets.set(key, entry);
  }
  if (rateBuckets.size > RATE_BUCKET_CAP) {
    for (const [key, entry] of rateBuckets) if (entry.expiresAt <= timestamp) rateBuckets.delete(key);
    while (rateBuckets.size > RATE_BUCKET_CAP) rateBuckets.delete(rateBuckets.keys().next().value);
  }
  return 0;
}
function clearRateLimit(key) { rateBuckets.delete(key); }
const rateCleanupTimer = setInterval(() => {
  const timestamp = now();
  for (const [key, entry] of rateBuckets) if (entry.expiresAt <= timestamp) rateBuckets.delete(key);
}, 60_000);
rateCleanupTimer.unref?.();

function publicThread(thread, userId) {
  const { voterIds = [], ...data } = thread;
  return { ...data, liked: voterIds.includes(userId), votes: Number(thread.votes || 0) };
}
function sortThreads(threads) {
  return [...threads].sort((a, b) => b.createdAt - a.createdAt);
}

async function receivePdfUpload(req, metadata) {
  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  if (!contentType.startsWith('application/pdf')) { req.resume(); throw Object.assign(new Error('Content-Type upload harus application/pdf.'), { status: 415 }); }
  const tempPath = path.join(UPLOAD_DIR, `.staging-${crypto.randomUUID()}.tmp`);
  const output = fs.createWriteStream(tempPath, { flags: 'wx', mode: 0o600 });
  const outputDone = finished(output);
  // Attach a rejection handler immediately; it is awaited below after streaming ends.
  outputDone.catch(() => undefined);
  const hash = crypto.createHash('sha256');
  let size = 0;
  let prefix = Buffer.alloc(0);
  let tooLarge = false;
  try {
    for await (const chunk of req) {
      size += chunk.length;
      if (size > MAX_PDF_BYTES) { tooLarge = true; continue; }
      if (prefix.length < 5) prefix = Buffer.concat([prefix, chunk.subarray(0, 5 - prefix.length)]);
      hash.update(chunk);
      if (!output.write(chunk)) await new Promise((resolve, reject) => { output.once('drain', resolve); output.once('error', reject); });
    }
    output.end();
    await outputDone;
    if (tooLarge) throw Object.assign(new Error('Ukuran PDF maksimal 20 MB.'), { status: 413 });
    if (size < 8 || prefix.toString('ascii', 0, 5) !== '%PDF-') throw Object.assign(new Error('Berkas bukan PDF yang valid.'), { status: 400 });
    if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) throw Object.assign(new Error('Metadata modul tidak valid.'), { status: 400 });
    const title = cleanText(metadata.title, 140);
    const description = cleanText(metadata.description, 600);
    const topic = cleanText(metadata.topic, 60);
    const level = ['Dasar', 'Menengah', 'Lanjutan'].includes(metadata.level) ? metadata.level : 'Dasar';
    if (title.length < 3 || description.length < 10 || !topic) throw Object.assign(new Error('Judul, deskripsi, dan topik wajib diisi.'), { status: 400 });
    const pages = Number(metadata.pages);
    const module = {
      id: makeId(), title, description, topic,
      file: '', fileSize: `${Math.max(1, Math.round(size / 1024))} KB`,
      pages: Number.isFinite(pages) ? Math.max(1, Math.min(500, Math.floor(pages))) : 1,
      level, badge: 'Materi baru', readingTime: cleanText(metadata.readingTime, 30) || '10 menit',
      outcomes: cleanText(metadata.outcomes, 300), sha256: hash.digest('hex'), sizeBytes: size,
    };
    return { tempPath, module };
  } catch (error) {
    output.destroy();
    await outputDone.catch(() => undefined);
    try { await fs.promises.rm(tempPath, { force: true }); } catch { /* cleanup best effort */ }
    throw error;
  }
}

function decodeModuleMetadata(req) {
  const header = req.headers['x-module-metadata'];
  if (typeof header !== 'string' || header.length > 8000) throw Object.assign(new Error('Metadata upload tidak tersedia atau terlalu besar.'), { status: 400 });
  try {
    const parsed = JSON.parse(Buffer.from(header, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('invalid');
    return parsed;
  } catch { throw Object.assign(new Error('Format metadata upload tidak valid.'), { status: 400 }); }
}

async function handleApi(req, res, url) {
  const route = url.pathname;
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method || '')) {
    try { assertAllowedOrigin(req); } catch (error) { return fail(res, error.status || 403, error.message); }
  }
  if (req.method === 'POST' && route === '/api/auth/register') {
    const ipKey = `register:ip:${clientIp(req)}`;
    const retry = checkRateLimit([ipKey], 5, 60 * 60 * 1000);
    if (retry) return fail(res, 429, 'Terlalu banyak pendaftaran dari jaringan ini. Coba kembali nanti.', { 'Retry-After': String(retry) });
    const body = await readBody(req);
    const name = cleanText(body.name, 80);
    const email = normalizeEmail(body.email);
    const password = String(body.password || '');
    if (name.length < 2) return fail(res, 400, 'Nama minimal 2 karakter.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(res, 400, 'Format email belum valid.');
    if (password.length < 10 || password.length > 128) return fail(res, 400, 'Kata sandi harus terdiri dari 10–128 karakter.');
    const emailKey = `register:identity:${identityKey(email)}`;
    const identityRetry = checkRateLimit([emailKey], 3, 60 * 60 * 1000);
    if (identityRetry) return fail(res, 429, 'Permintaan pendaftaran untuk identitas ini dibatasi. Coba kembali nanti.', { 'Retry-After': String(identityRetry) });
    if (db.users.some((user) => normalizeEmail(user.email) === email)) return fail(res, 409, 'Email sudah terdaftar. Silakan masuk.');
    const { salt, hash } = await hashPassword(password);
    const user = { id: makeId(), name, email, salt, passwordHash: hash, role: 'user', status: 'active', sessionVersion: 0, createdAt: now(), lastLoginAt: null };
    db.users.push(user); persist();
    return send(res, 201, { user: safeUser(user) }, { 'Set-Cookie': sessionCookie(createToken(user)) });
  }
  if (req.method === 'POST' && route === '/api/auth/login') {
    const body = await readBody(req);
    const email = normalizeEmail(body.email);
    const password = String(body.password || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return fail(res, 400, 'Format email belum valid.');
    if (password.length < 1 || password.length > 128) return fail(res, 400, 'Kata sandi tidak valid.');
    const ipKey = `login:ip:${clientIp(req)}`;
    const accountKey = `login:identity:${identityKey(email)}`;
    const retryAccount = checkRateLimit([accountKey], 10, 15 * 60 * 1000);
    const retryIp = checkRateLimit([ipKey], 30, 15 * 60 * 1000);
    const retry = Math.max(retryAccount, retryIp);
    if (retry) return fail(res, 429, 'Terlalu banyak percobaan masuk. Coba kembali beberapa saat lagi.', { 'Retry-After': String(retry) });
    const user = db.users.find((item) => normalizeEmail(item.email) === email);
    const valid = user ? await verifyPassword(password, user.salt, user.passwordHash) : await verifyPassword(password, '00000000000000000000000000000000', '0'.repeat(128));
    if (!user || !valid) return fail(res, 401, 'Email atau kata sandi tidak sesuai.');
    if (user.status === 'suspended') return fail(res, 403, 'Akun Anda sedang dinonaktifkan. Hubungi administrator untuk mendapatkan bantuan.');
    clearRateLimit(accountKey);
    user.lastLoginAt = now(); persist();
    return send(res, 200, { user: safeUser(user) }, { 'Set-Cookie': sessionCookie(createToken(user)) });
  }
  if (req.method === 'POST' && route === '/api/auth/logout') return send(res, 200, { ok: true }, { 'Set-Cookie': clearSessionCookie() });
  if (req.method === 'GET' && route === '/api/auth/me') {
    const user = requireAuth(req, res); if (!user) return;
    return send(res, 200, { user: safeUser(user) });
  }

  if (req.method === 'GET' && route === '/api/learning/consent') {
    const learner = requireAuth(req, res); if (!learner) return;
    return send(res, 200, { enabled: learner.role === 'user' && learner.learningAnalyticsConsent === true });
  }
  if (req.method === 'PUT' && route === '/api/learning/consent') {
    const learner = requireAuth(req, res); if (!learner) return;
    if (learner.role !== 'user') return send(res, 200, { ok: true, skipped: true });
    const body = await readBody(req);
    if (typeof body.enabled !== 'boolean') return fail(res, 400, 'Status persetujuan analitik tidak valid.');
    learner.learningAnalyticsConsent = body.enabled;
    if (body.enabled) {
      learner.learningAnalyticsConsentAt = now();
      learner.learningAnalyticsConsentPolicyVersion = LEARNING_CONSENT_POLICY_VERSION;
      learner.learningAnalyticsRevokedAt = null;
    } else {
      learner.learningAnalyticsRevokedAt = now();
      delete db.learningSnapshots[learner.id];
    }
    persist();
    return send(res, 200, { ok: true, enabled: body.enabled, deleted: !body.enabled, policyVersion: learner.learningAnalyticsConsentPolicyVersion || LEARNING_CONSENT_POLICY_VERSION });
  }
  if (req.method === 'DELETE' && route === '/api/learning/snapshot') {
    const learner = requireAuth(req, res); if (!learner) return;
    if (learner.role !== 'user') return send(res, 200, { ok: true, skipped: true });
    learner.learningAnalyticsConsent = false;
    learner.learningAnalyticsRevokedAt = now();
    delete db.learningSnapshots[learner.id]; persist();
    return send(res, 200, { ok: true, deleted: true });
  }
  if (req.method === 'POST' && route === '/api/learning/snapshot') {
    const learner = requireAuth(req, res); if (!learner) return;
    if (learner.role !== 'user') return send(res, 200, { ok: true, skipped: true });
    if (learner.learningAnalyticsConsent !== true) return fail(res, 403, 'Aktifkan persetujuan ringkasan progres belajar terlebih dahulu.');
    const body = await readBody(req);
    const moduleInput = Array.isArray(body.moduleProgress) ? body.moduleProgress : null;
    const skillInput = Array.isArray(body.skillMastery) ? body.skillMastery : null;
    if (!moduleInput || moduleInput.length !== MODULE_CATALOG.size) return fail(res, 400, 'Snapshot harus memuat seluruh modul pada katalog resmi.');
    if (!skillInput || skillInput.length !== SKILL_CATALOG.size) return fail(res, 400, 'Snapshot harus memuat seluruh kompetensi pada katalog resmi.');
    const moduleIds = new Set();
    const moduleProgress = [];
    for (const item of moduleInput) {
      const id = cleanText(item?.id, 40);
      const canonical = MODULE_CATALOG.get(id);
      if (!canonical || moduleIds.has(id)) return fail(res, 400, 'ID modul tidak dikenal atau terduplikasi.');
      if (typeof item.completed !== 'boolean' || typeof item.started !== 'boolean') return fail(res, 400, 'Status modul pada snapshot tidak valid.');
      const totalActivities = item.totalActivities;
      const completedActivities = item.completedActivities;
      const accessCount = item.accessCount;
      if (!Number.isInteger(totalActivities) || totalActivities !== canonical.totalActivities || !Number.isInteger(completedActivities) || completedActivities < 0 || completedActivities > totalActivities || !Number.isInteger(accessCount) || accessCount < 0 || accessCount > 1000000) return fail(res, 400, 'Jumlah aktivitas atau frekuensi akses modul tidak konsisten.');
      moduleIds.add(id);
      moduleProgress.push({
        id,
        title: canonical.title,
        phase: canonical.phase,
        completed: item.completed,
        started: item.started || item.completed,
        accessCount,
        totalActivities,
        completedActivities,
      });
    }
    const skillIds = new Set();
    const skillMastery = [];
    for (const item of skillInput) {
      const id = cleanText(item?.id, 60);
      const canonical = SKILL_CATALOG.get(id);
      if (!canonical || skillIds.has(id)) return fail(res, 400, 'ID kompetensi tidak dikenal atau terduplikasi.');
      const level = item.level;
      const evidenceCount = item.evidenceCount;
      if (!Number.isInteger(level) || level < 0 || level > 4 || !Number.isInteger(evidenceCount) || evidenceCount < 0 || evidenceCount > 1000) return fail(res, 400, 'Level atau jumlah bukti kompetensi tidak valid.');
      skillIds.add(id);
      skillMastery.push({ id, name: canonical.name, group: canonical.group, level, evidenceCount });
    }
    const checkedNow = now();
    const reportedLastProgress = body.lastProgressAt;
    if (!Number.isInteger(reportedLastProgress) || reportedLastProgress < 0 || reportedLastProgress > checkedNow) return fail(res, 400, 'Waktu progres tidak valid.');
    const phaseProgress = ['A', 'B', 'C'].map((phase) => {
      const phaseModules = moduleProgress.filter((item) => item.phase === phase);
      const completedModules = phaseModules.filter((item) => item.completed).length;
      return { phase, totalModules: phaseModules.length, completedModules, completionRate: phaseModules.length ? Math.round(completedModules / phaseModules.length * 100) : 0 };
    });
    const modulesCompleted = moduleProgress.filter((item) => item.completed).length;
    const activitiesCompleted = moduleProgress.reduce((sum, item) => sum + item.completedActivities, 0);
    const activitiesInProgress = body.activitiesInProgress;
    if (!Number.isInteger(activitiesInProgress) || activitiesInProgress < 0 || activitiesInProgress > 10000) return fail(res, 400, 'Jumlah aktivitas berjalan tidak valid.');
    const previous = db.learningSnapshots[learner.id] || {};
    const today = jakartaDateKey(checkedNow);
    const activeDays = [...new Set([...(Array.isArray(previous.activeDays) ? previous.activeDays : []), today])].sort().slice(-30);
    const snapshot = {
      userId: learner.id,
      schemaVersion: 1,
      sourceType: 'client-reported',
      xp: Number.isInteger(body.xp) && body.xp >= 0 && body.xp <= 100000000 ? body.xp : 0,
      modulesTotal: MODULE_CATALOG.size,
      modulesCompleted,
      activitiesCompleted,
      activitiesInProgress,
      phaseProgress,
      moduleProgress,
      skillMastery,
      lastProgressAt: Math.floor(reportedLastProgress),
      firstSyncedAt: previous.firstSyncedAt || checkedNow,
      lastSeenAt: checkedNow,
      receivedAt: checkedNow,
      activeDays,
      updatedAt: checkedNow,
    };
    db.learningSnapshots[learner.id] = snapshot; persist();
    return send(res, 200, { ok: true, updatedAt: checkedNow, sourceType: snapshot.sourceType });
  }

  const user = requireAuth(req, res); if (!user) return;
  if (req.method === 'GET' && route === '/api/resources') {
    return send(res, 200, { videos: db.videos, modules: db.modules });
  }
  if (req.method === 'GET' && route === '/api/community/threads') {
    return send(res, 200, { threads: sortThreads(db.threads).map((thread) => publicThread(thread, user.id)) });
  }
  if (req.method === 'GET' && route === '/api/community/events') {
    const accessibleEvents = (db.events || [])
      .filter((event) => user.role === 'admin' || event.status === 'published')
      .sort((a, b) => a.startAt - b.startAt || a.title.localeCompare(b.title, 'id'));
    const events = user.role === 'admin'
      ? accessibleEvents
      : accessibleEvents.map(({ createdBy, ...event }) => event);
    return send(res, 200, { events });
  }
  if (req.method === 'POST' && route === '/api/community/threads') {
    const body = await readBody(req);
    const title = cleanText(body.title, 120);
    const detail = cleanText(body.body, 1400);
    const category = cleanText(body.category, 60);
    const allowed = ['Metodologi', 'Sampling', 'Analisis Data', 'Instrumen', 'Penulisan'];
    if (title.length < 12 || detail.length < 30 || !allowed.includes(category)) return fail(res, 400, 'Judul, detail, atau kategori pertanyaan belum memenuhi ketentuan.');
    const thread = { id: makeId(), title, body: detail, category, author: user.name, authorId: user.id, createdAt: now(), votes: 0, voterIds: [], solved: false, tags: Array.isArray(body.tags) ? body.tags.map((tag) => cleanText(tag, 30)).filter(Boolean).slice(0, 4) : [], isDemo: false, replies: [] };
    db.threads.push(thread); persist();
    return send(res, 201, { thread: publicThread(thread, user.id) });
  }
  const replyMatch = route.match(/^\/api\/community\/threads\/([^/]+)\/replies$/);
  if (req.method === 'POST' && replyMatch) {
    const body = await readBody(req);
    const thread = db.threads.find((item) => item.id === replyMatch[1]);
    if (!thread) return fail(res, 404, 'Diskusi tidak ditemukan.');
    const detail = cleanText(body.body, 1400);
    if (detail.length < 3) return fail(res, 400, 'Tanggapan minimal 3 karakter.');
    const reply = { id: makeId(), author: user.name, authorId: user.id, body: detail, createdAt: now() };
    thread.replies.push(reply); persist();
    return send(res, 201, { reply });
  }
  const voteMatch = route.match(/^\/api\/community\/threads\/([^/]+)\/vote$/);
  if (req.method === 'POST' && voteMatch) {
    const thread = db.threads.find((item) => item.id === voteMatch[1]);
    if (!thread) return fail(res, 404, 'Diskusi tidak ditemukan.');
    thread.voterIds ??= [];
    const index = thread.voterIds.indexOf(user.id);
    if (index >= 0) { thread.voterIds.splice(index, 1); thread.votes = Math.max(0, thread.votes - 1); }
    else { thread.voterIds.push(user.id); thread.votes += 1; }
    persist();
    return send(res, 200, { thread: publicThread(thread, user.id) });
  }
  const solvedMatch = route.match(/^\/api\/community\/threads\/([^/]+)\/solved$/);
  if (req.method === 'PATCH' && solvedMatch) {
    const body = await readBody(req);
    const thread = db.threads.find((item) => item.id === solvedMatch[1]);
    if (!thread) return fail(res, 404, 'Diskusi tidak ditemukan.');
    if (thread.authorId !== user.id && user.role !== 'admin') return fail(res, 403, 'Hanya penanya yang dapat mengubah status diskusi.');
    thread.solved = Boolean(body.solved); persist();
    return send(res, 200, { thread: publicThread(thread, user.id) });
  }
  if (req.method === 'GET' && route === '/api/admin/users') {
    const admin = requireAdmin(req, res); if (!admin) return;
    const query = cleanText(url.searchParams.get('q'), 120).toLocaleLowerCase('id-ID');
    const role = url.searchParams.get('role') || 'all';
    const status = url.searchParams.get('status') || 'all';
    if (!['all', 'admin', 'user'].includes(role) || !['all', 'active', 'suspended'].includes(status)) return fail(res, 400, 'Filter peran atau status tidak valid.');
    const page = boundedNumber(url.searchParams.get('page') || 1, 1, 1, 1000000);
    const pageSize = boundedNumber(url.searchParams.get('limit') || 20, 20, 10, 100);
    const filtered = db.users.filter((item) => {
      const matchesQuery = !query || `${item.name} ${item.email}`.toLocaleLowerCase('id-ID').includes(query);
      const matchesRole = role === 'all' || item.role === role;
      const matchesStatus = status === 'all' || (item.status || 'active') === status;
      return matchesQuery && matchesRole && matchesStatus;
    }).sort((a, b) => b.createdAt - a.createdAt || String(b.id).localeCompare(String(a.id)));
    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(page, totalPages);
    const users = filtered.slice((safePage - 1) * pageSize, safePage * pageSize).map((item) => {
      const learning = db.learningSnapshots[item.id];
      return { ...safeUser(item), learningSummary: learning ? {
        xp: learning.xp || 0, modulesTotal: learning.modulesTotal || 0, modulesCompleted: learning.modulesCompleted || 0,
        activitiesCompleted: learning.activitiesCompleted || 0, lastSeenAt: learning.lastSeenAt || null,
      } : null };
    });
    return send(res, 200, { users, page: safePage, pageSize, totalItems, totalPages, activeCount: filtered.filter((item) => (item.status || 'active') === 'active').length, suspendedCount: filtered.filter((item) => (item.status || 'active') === 'suspended').length, total: totalItems, generatedAt: now() });
  }
  const adminUserMatch = route.match(/^\/api\/admin\/users\/([^/]+)$/);
  if (req.method === 'GET' && adminUserMatch) {
    const admin = requireAdmin(req, res); if (!admin) return;
    const target = db.users.find((item) => item.id === adminUserMatch[1]);
    if (!target) return fail(res, 404, 'Akun peserta tidak ditemukan.');
    const learning = db.learningSnapshots[target.id] || null;
    return send(res, 200, { user: safeUser(target), learning });
  }
  if (req.method === 'PATCH' && adminUserMatch) {
    const admin = requireAdmin(req, res); if (!admin) return;
    const target = db.users.find((item) => item.id === adminUserMatch[1]);
    if (!target) return fail(res, 404, 'Akun peserta tidak ditemukan.');
    if (target.role === 'admin') return fail(res, 400, 'Status akun administrator tidak dapat diubah dari pengelolaan peserta.');
    if (target.id === admin.id) return fail(res, 400, 'Anda tidak dapat mengubah status akun sendiri.');
    const body = await readBody(req);
    if (!['active', 'suspended'].includes(body.status)) return fail(res, 400, 'Status akun tidak valid.');
    const before = { status: target.status || 'active', sessionVersion: Number(target.sessionVersion || 0), statusUpdatedAt: target.statusUpdatedAt || null, statusUpdatedBy: target.statusUpdatedBy || null };
    const changedAt = now();
    target.status = body.status;
    target.sessionVersion = before.sessionVersion + 1;
    target.statusUpdatedAt = changedAt;
    target.statusUpdatedBy = admin.id;
    db.adminAuditLogs ??= [];
    const auditEntry = { id: makeId(), actorId: admin.id, action: 'user.status.changed', targetType: 'user', targetId: target.id, before: { status: before.status }, after: { status: target.status }, createdAt: changedAt };
    db.adminAuditLogs.push(auditEntry);
    if (db.adminAuditLogs.length > 10000) db.adminAuditLogs.splice(0, db.adminAuditLogs.length - 10000);
    try { persist(); }
    catch (error) {
      target.status = before.status;
      target.sessionVersion = before.sessionVersion;
      if (before.statusUpdatedAt === null) delete target.statusUpdatedAt; else target.statusUpdatedAt = before.statusUpdatedAt;
      if (before.statusUpdatedBy === null) delete target.statusUpdatedBy; else target.statusUpdatedBy = before.statusUpdatedBy;
      const auditIndex = db.adminAuditLogs.indexOf(auditEntry);
      if (auditIndex >= 0) db.adminAuditLogs.splice(auditIndex, 1);
      throw error;
    }
    return send(res, 200, { user: safeUser(target) });
  }
  if (req.method === 'GET' && route === '/api/admin/learning-analytics') {
    const admin = requireAdmin(req, res); if (!admin) return;
    const learners = db.users.filter((item) => item.role === 'user');
    const snapshots = learners.map((item) => ({ user: item, snapshot: db.learningSnapshots[item.id] })).filter((item) => item.snapshot);
    const checkedNow = now();
    const sevenDays = checkedNow - 7 * 24 * 60 * 60 * 1000;
    const thirtyDays = checkedNow - 30 * 24 * 60 * 60 * 1000;
    const active7d = snapshots.filter(({ snapshot }) => (snapshot.lastSeenAt || 0) >= sevenDays).length;
    const active30d = snapshots.filter(({ snapshot }) => (snapshot.lastSeenAt || 0) >= thirtyDays).length;
    const withProgress = snapshots.filter(({ snapshot }) => (snapshot.modulesCompleted || 0) > 0 || (snapshot.activitiesCompleted || 0) > 0).length;
    const completionSample = snapshots.filter(({ snapshot }) => (snapshot.modulesTotal || 0) > 0);
    const averageModuleCompletion = completionSample.length ? Math.round(completionSample.reduce((sum, { snapshot }) => sum + (snapshot.modulesCompleted / snapshot.modulesTotal) * 100, 0) / completionSample.length) : 0;
    const phases = ['A', 'B', 'C'].map((phase) => {
      const rows = snapshots.map(({ snapshot }) => snapshot.phaseProgress?.find((item) => item.phase === phase)).filter((item) => item && item.totalModules > 0);
      return { phase, learners: rows.length, totalModules: rows.reduce((sum, item) => sum + item.totalModules, 0), completedModules: rows.reduce((sum, item) => sum + item.completedModules, 0), averageCompletion: rows.length ? Math.round(rows.reduce((sum, item) => sum + item.completionRate, 0) / rows.length) : 0 };
    });
    const moduleMap = new Map();
    for (const { snapshot } of snapshots) for (const module of snapshot.moduleProgress || []) {
      if (!module.started && !module.completed && !module.accessCount) continue;
      if (!moduleMap.has(module.id)) moduleMap.set(module.id, { id: module.id, title: module.title, phase: module.phase, learners: 0, completed: 0, totalViews: 0 });
      const row = moduleMap.get(module.id);
      row.learners += 1;
      row.totalViews += boundedNumber(module.accessCount, 0, 0, 1000000);
      if (module.completed) row.completed += 1;
    }
    const topModules = [...moduleMap.values()].map((item) => ({ ...item, completionRate: item.learners ? Math.round(item.completed / item.learners * 100) : 0 })).sort((a, b) => b.totalViews - a.totalViews || b.learners - a.learners || b.completed - a.completed).slice(0, 8);
    const activeDays = Array.from({ length: 14 }, (_, index) => {
      const date = new Date(checkedNow - (13 - index) * 24 * 60 * 60 * 1000);
      const key = jakartaDateKey(date.getTime());
      return { date: key, activeLearners: snapshots.filter(({ snapshot }) => (snapshot.activeDays || []).includes(key)).length };
    });
    const recentLearners = snapshots.sort((a, b) => (b.snapshot.lastSeenAt || 0) - (a.snapshot.lastSeenAt || 0)).slice(0, 8).map(({ user: item, snapshot }) => ({ id: item.id, name: item.name, lastSeenAt: snapshot.lastSeenAt || null, modulesCompleted: snapshot.modulesCompleted || 0, modulesTotal: snapshot.modulesTotal || 0 }));
    const skillMap = new Map();
    for (const { snapshot } of snapshots) for (const skill of snapshot.skillMastery || []) {
      if (!skill.evidenceCount) continue;
      if (!skillMap.has(skill.id)) skillMap.set(skill.id, { id: skill.id, name: skill.name, group: skill.group, levelTotal: 0, learners: 0 });
      const row = skillMap.get(skill.id); row.levelTotal += skill.level; row.learners += 1;
    }
    const aggregatedSkills = [...skillMap.values()].map((item) => ({ id: item.id, name: item.name, group: item.group, averageLevel: item.learners ? Math.round((item.levelTotal / item.learners) * 10) / 10 : 0, learners: item.learners })).sort((a, b) => b.averageLevel - a.averageLevel || b.learners - a.learners).slice(0, 10);
    return send(res, 200, { sourceType: 'client-reported', interpretation: 'Ringkasan progres dilaporkan browser dan belum diverifikasi sebagai event aktivitas server.', latestReceivedAt: snapshots.reduce((max, { snapshot }) => Math.max(max, snapshot.receivedAt || snapshot.updatedAt || 0), 0), totalLearners: learners.length, trackedLearners: snapshots.length, activeLearners7d: active7d, activeLearners30d: active30d, learnersWithProgress: withProgress, averageModuleCompletion, totalModulesCompleted: snapshots.reduce((sum, { snapshot }) => sum + (snapshot.modulesCompleted || 0), 0), phases, topModules, activeDays, recentLearners, skillMastery: aggregatedSkills, generatedAt: checkedNow });
  }
  if (req.method === 'GET' && route === '/api/admin/overview') {
    const admin = requireAdmin(req, res); if (!admin) return;
    const threads = db.threads || [];
    const participantThreads = threads.filter((item) => !item.isDemo);
    const replyCount = participantThreads.reduce((total, item) => total + (item.replies?.length || 0), 0);
    const solvedThreads = participantThreads.filter((item) => Boolean(item.solved)).length;
    const unansweredThreads = participantThreads.filter((item) => !item.solved && !(item.replies?.length)).length;
    const sevenDaysAgo = now() - 7 * 24 * 60 * 60 * 1000;
    const recentUsers = db.users.filter((item) => item.role !== 'admin').sort((a, b) => b.createdAt - a.createdAt).slice(0, 6).map((item) => ({ id: item.id, name: item.name, email: item.email, role: item.role, status: item.status || 'active', createdAt: item.createdAt }));
    return send(res, 200, {
      users: db.users.length,
      participantUsers: db.users.filter((item) => item.role !== 'admin').length,
      newUsers7d: db.users.filter((item) => item.role !== 'admin' && item.createdAt >= sevenDaysAgo).length,
      videos: db.videos.length,
      modules: db.modules.length,
      events: (db.events || []).filter((event) => event.status === 'published').length,
      threads: participantThreads.length,
      demoThreads: threads.length - participantThreads.length,
      replies: replyCount,
      solvedThreads,
      openThreads: participantThreads.length - solvedThreads,
      unansweredThreads,
      solvedRate: participantThreads.length ? Math.round((solvedThreads / participantThreads.length) * 100) : 0,
      recentUsers,
      recentThreads: sortThreads(participantThreads).slice(0, 8).map((item) => ({ id: item.id, title: item.title, author: item.author, createdAt: item.createdAt, replies: item.replies?.length || 0, solved: Boolean(item.solved), isDemo: item.isDemo })),
      generatedAt: now(),
    });
  }
  if (req.method === 'POST' && route === '/api/admin/community/events') {
    const admin = requireAdmin(req, res); if (!admin) return;
    const body = await readBody(req);
    const title = cleanText(body.title, 140);
    const summary = cleanText(body.summary, 240);
    const description = cleanText(body.description, 1800);
    const category = cleanText(body.category, 30);
    const mode = cleanText(body.mode, 20);
    const speaker = cleanText(body.speaker, 120);
    const location = cleanText(body.location, 160);
    const startAt = Number(body.startAt);
    const endAt = Number(body.endAt);
    const capacity = body.capacity === null || body.capacity === '' || body.capacity === undefined
      ? null
      : Number(body.capacity);
    const registrationUrl = cleanText(body.registrationUrl, 500);
    const allowedCategories = ['Webinar', 'Pelatihan', 'Workshop', 'Seminar'];
    if (title.length < 5 || summary.length < 12 || description.length < 20) {
      return fail(res, 400, 'Judul minimal 5 karakter, ringkasan 12 karakter, dan deskripsi 20 karakter.');
    }
    if (!allowedCategories.includes(category)) return fail(res, 400, 'Jenis event tidak valid.');
    if (!['Online', 'Offline'].includes(mode)) return fail(res, 400, 'Format event tidak valid.');
    if (!Number.isSafeInteger(startAt) || !Number.isSafeInteger(endAt) || startAt <= 0 || endAt <= startAt) {
      return fail(res, 400, 'Tanggal mulai dan selesai event tidak valid.');
    }
    if (mode === 'Offline' && location.length < 3) return fail(res, 400, 'Lokasi wajib diisi untuk event tatap muka.');
    if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1 || capacity > 100000)) {
      return fail(res, 400, 'Kapasitas peserta harus berupa bilangan 1–100.000.');
    }
    if (registrationUrl) {
      try {
        const parsed = new URL(registrationUrl);
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('protocol');
      } catch { return fail(res, 400, 'Tautan pendaftaran harus berupa URL HTTP atau HTTPS yang valid.'); }
    }
    if (!['draft', 'published'].includes(body.status ?? 'draft')) return fail(res, 400, 'Status publikasi event tidak valid.');
    const status = body.status === 'published' ? 'published' : 'draft';
    const event = {
      id: makeId(), title, summary, description, category, mode, speaker, location,
      startAt, endAt, capacity, registrationUrl, status,
      createdAt: now(), updatedAt: now(), createdBy: admin.id,
    };
    db.events ??= [];
    db.events.unshift(event);
    try { persist(); } catch (error) { db.events = db.events.filter((item) => item.id !== event.id); throw error; }
    return send(res, 201, { event });
  }
  const adminEventMatch = route.match(/^\/api\/admin\/community\/events\/([^/]+)$/);
  if (req.method === 'PATCH' && adminEventMatch) {
    const admin = requireAdmin(req, res); if (!admin) return;
    const body = await readBody(req);
    const event = (db.events || []).find((item) => item.id === adminEventMatch[1]);
    if (!event) return fail(res, 404, 'Event tidak ditemukan.');
    if (!['published', 'draft', 'cancelled'].includes(body.status)) return fail(res, 400, 'Status event tidak valid.');
    const previousStatus = event.status;
    const previousUpdatedAt = event.updatedAt;
    event.status = body.status;
    event.updatedAt = now();
    try { persist(); } catch (error) { event.status = previousStatus; event.updatedAt = previousUpdatedAt; throw error; }
    return send(res, 200, { event });
  }
  if (req.method === 'DELETE' && adminEventMatch) {
    const admin = requireAdmin(req, res); if (!admin) return;
    const previousEvents = db.events || [];
    const nextEvents = previousEvents.filter((item) => item.id !== adminEventMatch[1]);
    if (nextEvents.length === previousEvents.length) return fail(res, 404, 'Event tidak ditemukan.');
    db.events = nextEvents;
    try { persist(); } catch (error) { db.events = previousEvents; throw error; }
    return send(res, 200, { ok: true });
  }
  if (req.method === 'POST' && route === '/api/admin/videos') {
    const admin = requireAdmin(req, res); if (!admin) return;
    const body = await readBody(req);
    const title = cleanText(body.title, 140);
    const creator = cleanText(body.creator, 100);
    const category = cleanText(body.category, 60);
    const description = cleanText(body.description, 500);
    const youtubeId = youtubeIdFromUrl(body.url || body.youtubeId);
    if (title.length < 3 || !category || !youtubeId) return fail(res, 400, 'Judul, kategori, dan tautan YouTube yang valid wajib diisi.');
    const video = { id: makeId(), title, creator: creator || 'Sumber video', category, description, youtubeId, tags: Array.isArray(body.tags) ? body.tags.map((tag) => cleanText(tag, 30)).filter(Boolean).slice(0, 8) : [] };
    db.videos.unshift(video); persist();
    return send(res, 201, { video });
  }
  const videoMatch = route.match(/^\/api\/admin\/videos\/([^/]+)$/);
  if (req.method === 'DELETE' && videoMatch) {
    const admin = requireAdmin(req, res); if (!admin) return;
    const before = db.videos.length; db.videos = db.videos.filter((item) => item.id !== videoMatch[1]);
    if (db.videos.length === before) return fail(res, 404, 'Video tidak ditemukan.');
    persist(); return send(res, 200, { ok: true });
  }
  if (req.method === 'POST' && route === '/api/admin/modules') {
    const admin = requireAdmin(req, res); if (!admin) return;
    let uploaded;
    try {
      uploaded = await receivePdfUpload(req, decodeModuleMetadata(req));
      const fileName = `${uploaded.module.id}.pdf`;
      const finalPath = path.join(UPLOAD_DIR, fileName);
      await fs.promises.rename(uploaded.tempPath, finalPath);
      uploaded.module.file = `/uploads/modules/${fileName}`;
      db.modules.unshift(uploaded.module);
      try { persist(); }
      catch (error) {
        db.modules = db.modules.filter((item) => item.id !== uploaded.module.id);
        await fs.promises.rm(finalPath, { force: true }).catch(() => undefined);
        throw error;
      }
      return send(res, 201, { module: uploaded.module });
    } catch (error) {
      if (!uploaded) req.resume();
      if (uploaded?.tempPath) await fs.promises.rm(uploaded.tempPath, { force: true }).catch(() => undefined);
      if (res.headersSent) return;
      return fail(res, error.status || 500, error.status ? error.message : 'Upload PDF gagal diproses.');
    }
  }
  const moduleMatch = route.match(/^\/api\/admin\/modules\/([^/]+)$/);
  if (req.method === 'DELETE' && moduleMatch) {
    const admin = requireAdmin(req, res); if (!admin) return;
    const module = db.modules.find((item) => item.id === moduleMatch[1]);
    if (!module) return fail(res, 404, 'Modul tidak ditemukan.');
    const previousModules = db.modules;
    db.modules = db.modules.filter((item) => item.id !== moduleMatch[1]);
    try { persist(); } catch (error) { db.modules = previousModules; throw error; }
    if (module.file?.startsWith('/uploads/modules/')) {
      const filePath = path.resolve(UPLOAD_DIR, path.basename(module.file));
      if (filePath.startsWith(`${UPLOAD_DIR}${path.sep}`)) await fs.promises.rm(filePath, { force: true }).catch((error) => console.error('[storage] Gagal membersihkan PDF yatim:', error.message));
    }
    return send(res, 200, { ok: true });
  }
  if (req.method === 'DELETE' && route.startsWith('/api/admin/community/')) {
    const admin = requireAdmin(req, res); if (!admin) return;
    const id = decodeURIComponent(route.slice('/api/admin/community/'.length));
    const before = db.threads.length; db.threads = db.threads.filter((item) => item.id !== id);
    if (db.threads.length === before) return fail(res, 404, 'Diskusi tidak ditemukan.');
    persist(); return send(res, 200, { ok: true });
  }
  return fail(res, 404, 'Endpoint tidak ditemukan.');
}

function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return ({ '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.ico': 'image/x-icon' })[ext] || 'application/octet-stream';
}
function serveStatic(req, res, url) {
  const distDir = path.join(ROOT, 'apps', 'web', 'dist');
  let requested = decodeURIComponent(url.pathname);
  if (requested.startsWith('/uploads/modules/')) {
    const user = requireAuth(req, res); if (!user) return;
    const candidate = path.resolve(UPLOAD_DIR, path.basename(requested));
    if (!candidate.startsWith(`${UPLOAD_DIR}${path.sep}`) || !fs.existsSync(candidate)) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Length': fs.statSync(candidate).size, 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline', 'Cache-Control': 'private, no-store' });
    return fs.createReadStream(candidate).pipe(res);
  }
  if (!fs.existsSync(distDir)) return fail(res, 503, 'Build aplikasi belum tersedia. Jalankan npm run build terlebih dahulu.');
  if (requested === '/') requested = '/index.html';
  let candidate = path.resolve(distDir, `.${requested}`);
  if (!candidate.startsWith(`${distDir}${path.sep}`) && candidate !== path.join(distDir, 'index.html')) { res.writeHead(403); return res.end('Forbidden'); }
  if (!fs.existsSync(candidate) || fs.statSync(candidate).isDirectory()) candidate = path.join(distDir, 'index.html');
  const stat = fs.statSync(candidate);
  res.writeHead(200, { 'Content-Type': contentType(candidate), 'Content-Length': stat.size, 'Cache-Control': candidate.endsWith('index.html') ? 'no-cache' : 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' });
  fs.createReadStream(candidate).pipe(res);
}

// Create the first administrator from environment variables or safe-to-test local demo defaults.
const existingAdmin = db.users.find((user) => user.role === 'admin');
const adminEmail = normalizeEmail(process.env.ADMIN_EMAIL || existingAdmin?.email || 'admin@ruangriset.local');
const adminPassword = process.env.ADMIN_PASSWORD || 'AdminDemo2026!';
if (!existingAdmin) {
  const validProductionEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail) && !adminEmail.endsWith('@ruangriset.local') && !adminEmail.endsWith('@pojokstatistik.local');
  const validProductionPassword = Boolean(process.env.ADMIN_PASSWORD) && process.env.ADMIN_PASSWORD.length >= 12 && !process.env.ADMIN_PASSWORD.startsWith('GANTI_DENGAN_');
  if (IS_PROD && (!validProductionEmail || !validProductionPassword)) {
    console.error('[SETUP] Untuk membuat admin awal di produksi, atur ADMIN_EMAIL yang valid dan ADMIN_PASSWORD minimal 12 karakter di .env.');
    process.exit(1);
  }
  const { salt, hash } = await hashPassword(adminPassword);
  db.users.push({ id: makeId(), name: process.env.ADMIN_NAME || 'Administrator Ruang Riset', email: adminEmail, salt, passwordHash: hash, role: 'admin', status: 'active', sessionVersion: 0, createdAt: now(), lastLoginAt: null });
  persist();
  if (adminPassword === 'AdminDemo2026!') console.warn('\n[SETUP] Admin demo: admin@ruangriset.local / AdminDemo2026!\n[SETUP] Ganti ADMIN_EMAIL dan ADMIN_PASSWORD sebelum deployment publik.\n');
} else if (process.env.ADMIN_PASSWORD) {
  const { salt, hash } = await hashPassword(adminPassword);
  existingAdmin.email = adminEmail;
  existingAdmin.name = process.env.ADMIN_NAME || existingAdmin.name;
  existingAdmin.salt = salt;
  existingAdmin.passwordHash = hash;
  existingAdmin.sessionVersion = Number(existingAdmin.sessionVersion || 0) + 1;
  persist();
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (req.method === 'GET' && url.pathname === '/health/live') return send(res, 200, { ok: true, timestamp: now() });
    if (req.method === 'GET' && url.pathname === '/health/ready') {
      try { validateDatabaseShape(db); if (!fs.existsSync(DB_FILE) || !fs.statSync(DB_FILE).isFile()) throw new Error('database file missing'); return send(res, 200, { ok: true, database: 'available', timestamp: now() }); }
      catch { return send(res, 503, { ok: false, database: 'unavailable' }); }
    }
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end('Method not allowed'); }
    return serveStatic(req, res, url);
  } catch (error) {
    if (error.status && error.status < 500) console.warn(`[request] ${error.status}: ${error.message}`);
    else console.error('[server]', error);
    if (!res.headersSent) fail(res, error.status || 500, error.status ? error.message : 'Terjadi kesalahan pada server.');
    else res.destroy();
  }
});
server.requestTimeout = 5 * 60 * 1000;
server.headersTimeout = 65_000;
server.keepAliveTimeout = 5_000;
server.listen(PORT, HOST, () => {
  console.log(`Ruang Riset API aktif di http://${HOST}:${PORT}`);
  if (IS_PROD && !ALLOWED_ORIGINS.size) console.error('[SECURITY] APP_ORIGINS belum dikonfigurasi; seluruh request tulis akan ditolak.');
});
let shuttingDown = false;
function gracefulShutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.info(`[server] ${signal}: menghentikan penerimaan koneksi baru.`);
  server.close(() => {
    try { fs.rmSync(INSTANCE_LOCK, { force: true }); } catch { /* best effort */ }
    process.exit(0);
  });
  setTimeout(() => {
    try { fs.rmSync(INSTANCE_LOCK, { force: true }); } catch { /* best effort */ }
    process.exit(1);
  }, 10_000).unref();
}
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('exit', () => { try { fs.rmSync(INSTANCE_LOCK, { force: true }); } catch { /* best effort */ } });
