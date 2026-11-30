import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ORIGIN = (port) => `http://127.0.0.1:${port}`;

async function freePort() {
  const server = createServer();
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function waitForServer(child, baseUrl, timeoutMs = 12_000) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Server berhenti sebelum siap. exit=${child.exitCode}`);
    try {
      const response = await fetch(`${baseUrl}/health/live`);
      if (response.ok) return;
    } catch (error) { lastError = error; }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Server tidak siap dalam ${timeoutMs} ms: ${lastError?.message || 'timeout'}`);
}

function cookieFrom(response) {
  const raw = response.headers.get('set-cookie') || '';
  const first = raw.split(';', 1)[0];
  assert.match(first, /^ps_session=/, 'Cookie sesi tidak diterbitkan oleh server');
  return first;
}

async function jsonRequest(baseUrl, endpoint, { method = 'GET', body, cookie, origin = true, contentType = 'application/json', headers = {} } = {}) {
  const requestHeaders = { ...headers };
  if (origin) requestHeaders.Origin = baseUrl;
  if (cookie) requestHeaders.Cookie = cookie;
  if (body !== undefined && contentType) requestHeaders['Content-Type'] = contentType;
  return fetch(`${baseUrl}${endpoint}`, {
    method,
    headers: requestHeaders,
    body: body === undefined ? undefined : (typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body)),
  });
}

function loadCanonicalSnapshot() {
  const contentDir = path.join(ROOT, 'content');
  const moduleDir = path.join(contentDir, 'modules');
  const modules = (awaitlessReadDir(moduleDir)).map((name) => JSON.parse(awaitlessReadFile(path.join(moduleDir, name))))
    .filter((item) => item && /^m\d+$/.test(item.id));
  const skills = JSON.parse(awaitlessReadFile(path.join(contentDir, 'skills.json')));
  return {
    xp: 120,
    lastProgressAt: Date.now(),
    activitiesInProgress: 0,
    moduleProgress: modules.map((item) => ({
      id: item.id,
      completed: false,
      started: false,
      accessCount: 1,
      totalActivities: Array.isArray(item.activities) ? item.activities.length : 0,
      completedActivities: 0,
    })),
    skillMastery: skills.map((item) => ({ id: item.id, level: 0, evidenceCount: 0 })),
  };
}

// Synchronous helpers keep the fixture builder independent of async test setup.
import { readdirSync as awaitlessReadDir, readFileSync as awaitlessReadFile } from 'node:fs';

test('backend security, account lifecycle, snapshot integrity, PDF ACL, and safe recovery', async (t) => {
  const dataDir = await mkdtemp(path.join(tmpdir(), 'ruang-riset-api-'));
  const port = await freePort();
  const baseUrl = ORIGIN(port);
  const adminEmail = 'admin.integration@example.test';
  const adminPassword = 'StrongAdminPass-Integration-2026!';
  const child = spawn(process.execPath, [path.join(ROOT, 'server', 'index.mjs')], {
    cwd: ROOT,
    env: {
      ...process.env,
      NODE_ENV: 'development',
      HOST: '127.0.0.1',
      PORT: String(port),
      DATA_DIR: dataDir,
      APP_ORIGINS: baseUrl,
      ADMIN_EMAIL: adminEmail,
      ADMIN_PASSWORD: adminPassword,
      TRUST_PROXY: 'false',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', (chunk) => { output += chunk.toString(); });
  child.stderr.on('data', (chunk) => { output += chunk.toString(); });

  t.after(async () => {
    if (child.exitCode === null) {
      child.kill('SIGTERM');
      await Promise.race([
        new Promise((resolve) => child.once('exit', resolve)),
        new Promise((resolve) => setTimeout(resolve, 3_000)),
      ]);
      if (child.exitCode === null) child.kill('SIGKILL');
    }
    await rm(dataDir, { recursive: true, force: true });
  });

  await waitForServer(child, baseUrl);
  const live = await fetch(`${baseUrl}/health/live`);
  assert.equal(live.status, 200);
  const ready = await fetch(`${baseUrl}/health/ready`);
  assert.equal(ready.status, 200);

  const missingOrigin = await jsonRequest(baseUrl, '/api/auth/register', {
    method: 'POST', origin: false,
    body: { name: 'User Tanpa Origin', email: 'no-origin@example.test', password: 'LongPassword123!' },
  });
  assert.equal(missingOrigin.status, 403, 'Request tulis tanpa Origin harus ditolak');

  const untrustedOrigin = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { Origin: 'https://origin-tidak-diizinkan.example', 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'User Jahat', email: 'evil@example.test', password: 'LongPassword123!' }),
  });
  assert.equal(untrustedOrigin.status, 403, 'Origin yang tidak ada di allowlist harus ditolak');

  const wrongContentType = await jsonRequest(baseUrl, '/api/auth/register', {
    method: 'POST', contentType: 'text/plain',
    body: JSON.stringify({ name: 'User', email: 'plain@example.test', password: 'LongPassword123!' }),
  });
  assert.equal(wrongContentType.status, 415, 'Endpoint JSON harus menolak text/plain');

  const nullBody = await jsonRequest(baseUrl, '/api/auth/register', { method: 'POST', body: 'null' });
  assert.equal(nullBody.status, 400, 'JSON null harus dikembalikan sebagai 400, bukan 500');

  const arrayBody = await jsonRequest(baseUrl, '/api/auth/register', { method: 'POST', body: '[]' });
  assert.equal(arrayBody.status, 400, 'Array JSON tidak boleh dianggap sebagai objek request');

  const oversizedBody = await jsonRequest(baseUrl, '/api/auth/register', {
    method: 'POST', body: Buffer.alloc(2 * 1024 * 1024 + 1, 0x20),
  });
  assert.equal(oversizedBody.status, 413, 'Body di atas batas harus menghasilkan HTTP 413');

  const adminLogin = await jsonRequest(baseUrl, '/api/auth/login', {
    method: 'POST', body: { email: adminEmail, password: adminPassword },
  });
  assert.equal(adminLogin.status, 200, `Admin login gagal: ${await adminLogin.clone().text()}`);
  const adminCookie = cookieFrom(adminLogin);

  const shortLoginInput = await jsonRequest(baseUrl, '/api/auth/login', {
    method: 'POST', body: { email: adminEmail, password: 'x'.repeat(129) },
  });
  assert.equal(shortLoginInput.status, 400, 'Password terlalu panjang harus ditolak sebelum hashing');

  const register = await jsonRequest(baseUrl, '/api/auth/register', {
    method: 'POST', body: { name: 'Peserta Uji', email: 'peserta.integration@example.test', password: 'Participant-Strong-2026!' },
  });
  assert.equal(register.status, 201, `Registrasi gagal: ${await register.clone().text()}`);
  const participant = await register.json();
  const participantId = participant.user.id;
  const participantCookie = cookieFrom(register);

  const participantCannotCreateEvent = await jsonRequest(baseUrl, '/api/admin/community/events', {
    method: 'POST', cookie: participantCookie,
    body: { title: 'Webinar Uji Peserta', summary: 'Ringkasan agenda uji peserta.', description: 'Deskripsi agenda uji peserta minimal dua puluh karakter.', category: 'Webinar', mode: 'Online', startAt: Date.now() + 86400000, endAt: Date.now() + 90000000, status: 'published' },
  });
  assert.equal(participantCannotCreateEvent.status, 403, 'Peserta tidak boleh membuat event admin');

  const invalidEvent = await jsonRequest(baseUrl, '/api/admin/community/events', {
    method: 'POST', cookie: adminCookie,
    body: { title: 'Webinar Uji', summary: 'Ringkasan agenda uji.', description: 'Deskripsi agenda uji minimal dua puluh karakter.', category: 'Konser', mode: 'Online', startAt: Date.now() + 86400000, endAt: Date.now() + 90000000, status: 'published' },
  });
  assert.equal(invalidEvent.status, 400, 'Kategori event di luar daftar yang didukung harus ditolak');

  const invalidEventStatus = await jsonRequest(baseUrl, '/api/admin/community/events', {
    method: 'POST', cookie: adminCookie,
    body: { title: 'Webinar Uji Status', summary: 'Ringkasan agenda uji status.', description: 'Deskripsi agenda uji status minimal dua puluh karakter.', category: 'Webinar', mode: 'Online', startAt: Date.now() + 86400000, endAt: Date.now() + 90000000, status: 'public-now' },
  });
  assert.equal(invalidEventStatus.status, 400, 'Status publikasi di luar daftar yang didukung harus ditolak');

  const publishedEventResponse = await jsonRequest(baseUrl, '/api/admin/community/events', {
    method: 'POST', cookie: adminCookie,
    body: {
      title: 'Webinar Metode Analisis', summary: 'Memahami pemilihan metode analisis data.',
      description: 'Kegiatan pengantar untuk memahami pemilihan metode analisis berdasarkan tujuan penelitian dan karakteristik data.',
      category: 'Webinar', mode: 'Online', speaker: 'Tim Ruang Riset', location: 'Zoom',
      startAt: Date.now() + 4 * 86400000, endAt: Date.now() + 4 * 86400000 + 90 * 60000,
      capacity: 100, registrationUrl: 'https://example.test/daftar', status: 'published',
    },
  });
  assert.equal(publishedEventResponse.status, 201, `Admin dapat menerbitkan event: ${await publishedEventResponse.clone().text()}`);
  const publishedEvent = (await publishedEventResponse.json()).event;
  assert.equal(publishedEvent.status, 'published');
  assert.equal(publishedEvent.capacity, 100);

  const draftEventResponse = await jsonRequest(baseUrl, '/api/admin/community/events', {
    method: 'POST', cookie: adminCookie,
    body: {
      title: 'Pelatihan Uji Instrumen', summary: 'Belajar menyusun dan menguji instrumen.',
      description: 'Pelatihan praktik untuk mengenali proses penyusunan dan pengujian instrumen penelitian secara bertahap.',
      category: 'Pelatihan', mode: 'Offline', location: 'Jakarta Timur',
      startAt: Date.now() + 5 * 86400000, endAt: Date.now() + 5 * 86400000 + 120 * 60000,
      status: 'draft',
    },
  });
  assert.equal(draftEventResponse.status, 201);
  const draftEvent = (await draftEventResponse.json()).event;
  assert.equal(draftEvent.status, 'draft');

  const participantEvents = await jsonRequest(baseUrl, '/api/community/events', { cookie: participantCookie });
  assert.equal(participantEvents.status, 200);
  const participantEventRows = (await participantEvents.json()).events;
  assert.deepEqual(participantEventRows.map((event) => event.id), [publishedEvent.id], 'Peserta hanya menerima event terbit');
  assert.equal('createdBy' in participantEventRows[0], false, 'Data internal pembuat event tidak diekspos ke peserta');
  const adminEvents = await jsonRequest(baseUrl, '/api/community/events', { cookie: adminCookie });
  assert.equal((await adminEvents.json()).events.length, 2, 'Admin dapat melihat event terbit dan draf');

  const promoteDraft = await jsonRequest(baseUrl, `/api/admin/community/events/${encodeURIComponent(draftEvent.id)}`, {
    method: 'PATCH', cookie: adminCookie, body: { status: 'published' },
  });
  assert.equal(promoteDraft.status, 200);
  const participantEventsAfterPublish = await jsonRequest(baseUrl, '/api/community/events', { cookie: participantCookie });
  assert.equal((await participantEventsAfterPublish.json()).events.length, 2, 'Event muncul untuk peserta setelah diterbitkan');

  const hideDraft = await jsonRequest(baseUrl, `/api/admin/community/events/${encodeURIComponent(draftEvent.id)}`, {
    method: 'PATCH', cookie: adminCookie, body: { status: 'draft' },
  });
  assert.equal(hideDraft.status, 200);
  const deleteDraft = await jsonRequest(baseUrl, `/api/admin/community/events/${encodeURIComponent(draftEvent.id)}`, {
    method: 'DELETE', cookie: adminCookie,
  });
  assert.equal(deleteDraft.status, 200);
  const overviewResponse = await jsonRequest(baseUrl, '/api/admin/overview', { cookie: adminCookie });
  assert.equal((await overviewResponse.json()).events, 1, 'Ringkasan admin menghitung event yang sudah diterbitkan');

  const usersPage = await jsonRequest(baseUrl, '/api/admin/users?q=peserta.integration&page=1&limit=10', { cookie: adminCookie });
  assert.equal(usersPage.status, 200);
  const usersPayload = await usersPage.json();
  assert.equal(usersPayload.totalItems, 1);
  assert.equal(usersPayload.users.length, 1);
  assert.equal(usersPayload.users[0].id, participantId);

  const metadata = {
    title: 'Modul Integrasi Keamanan',
    description: 'Materi PDF untuk menguji keamanan dan akses file privat dalam pengujian integrasi.',
    topic: 'Pengujian', level: 'Dasar', pages: 1,
    readingTime: '5 menit', outcomes: 'Memastikan akses PDF mengikuti status autentikasi.',
  };
  const metadataHeader = Buffer.from(JSON.stringify(metadata)).toString('base64url');
  const pdfBytes = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n');
  const upload = await jsonRequest(baseUrl, '/api/admin/modules', {
    method: 'POST', cookie: adminCookie, contentType: 'application/pdf', body: pdfBytes,
    headers: { 'X-Module-Metadata': metadataHeader },
  });
  assert.equal(upload.status, 201, `Upload PDF gagal: ${await upload.clone().text()}`);
  const uploadedModule = (await upload.json()).module;
  assert.match(uploadedModule.file, /^\/uploads\/modules\/[a-f0-9-]+\.pdf$/);

  const downloadBeforeSuspend = await fetch(`${baseUrl}${uploadedModule.file}`, { headers: { Cookie: participantCookie } });
  assert.equal(downloadBeforeSuspend.status, 200, 'Peserta aktif boleh mengunduh PDF privat');
  assert.equal(Buffer.from(await downloadBeforeSuspend.arrayBuffer()).toString('ascii'), pdfBytes.toString('ascii'));

  const consent = await jsonRequest(baseUrl, '/api/learning/consent', {
    method: 'PUT', cookie: participantCookie, body: { enabled: true },
  });
  assert.equal(consent.status, 200);

  const snapshot = loadCanonicalSnapshot();
  const invalidSnapshot = structuredClone(snapshot);
  invalidSnapshot.moduleProgress[0].id = 'module-fiktif';
  const invalidSnapshotResponse = await jsonRequest(baseUrl, '/api/learning/snapshot', {
    method: 'POST', cookie: participantCookie, body: invalidSnapshot,
  });
  assert.equal(invalidSnapshotResponse.status, 400, 'ID modul di luar katalog resmi harus ditolak');

  const acceptedSnapshot = await jsonRequest(baseUrl, '/api/learning/snapshot', {
    method: 'POST', cookie: participantCookie, body: snapshot,
  });
  assert.equal(acceptedSnapshot.status, 200, `Snapshot valid harus diterima: ${await acceptedSnapshot.clone().text()}`);
  assert.equal((await acceptedSnapshot.json()).sourceType, 'client-reported');

  const suspend = await jsonRequest(baseUrl, `/api/admin/users/${encodeURIComponent(participantId)}`, {
    method: 'PATCH', cookie: adminCookie, body: { status: 'suspended' },
  });
  assert.equal(suspend.status, 200);
  const revokedApi = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: participantCookie } });
  assert.equal(revokedApi.status, 403, 'Cookie lama peserta suspended harus ditolak oleh API');
  const revokedPdf = await fetch(`${baseUrl}${uploadedModule.file}`, { headers: { Cookie: participantCookie } });
  assert.equal(revokedPdf.status, 403, 'Cookie lama peserta suspended harus ditolak untuk PDF privat');

  const store = JSON.parse(await readFile(path.join(dataDir, 'store.json'), 'utf8'));
  assert.ok(store.adminAuditLogs.some((entry) => entry.targetId === participantId && entry.action === 'user.status.changed'));
  assert.ok(store.learningSnapshots[participantId], 'Snapshot yang valid tersimpan');
  assert.equal(store.learningSnapshots[participantId].sourceType, 'client-reported');
  assert.equal(store.schemaVersion, 3, 'Database baru menggunakan schemaVersion 3 untuk penyimpanan event');
  assert.equal(store.events.length, 1, 'Event yang tersisa harus tersimpan ke database');

  await t.test('database JSON korup menghentikan startup dan file asli tidak ditimpa', async () => {
    const corruptDir = await mkdtemp(path.join(tmpdir(), 'ruang-riset-corrupt-'));
    try {
      const corruptFile = path.join(corruptDir, 'store.json');
      const originalContent = '{"users": [broken json';
      await mkdir(corruptDir, { recursive: true });
      await writeFile(corruptFile, originalContent, 'utf8');
      const corruptPort = await freePort();
      const failed = spawn(process.execPath, [path.join(ROOT, 'server', 'index.mjs')], {
        cwd: ROOT,
        env: { ...process.env, NODE_ENV: 'development', HOST: '127.0.0.1', PORT: String(corruptPort), DATA_DIR: corruptDir, APP_ORIGINS: ORIGIN(corruptPort) },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      let failedOutput = '';
      failed.stdout.on('data', (chunk) => { failedOutput += chunk.toString(); });
      failed.stderr.on('data', (chunk) => { failedOutput += chunk.toString(); });
      const exitCode = await new Promise((resolve) => {
        const timeout = setTimeout(() => { failed.kill('SIGKILL'); resolve(999); }, 5_000);
        failed.once('exit', (code) => { clearTimeout(timeout); resolve(code); });
      });
      assert.notEqual(exitCode, 0, 'Startup wajib gagal jika file database korup');
      assert.match(failedOutput, /Database JSON rusak/);
      assert.equal(await readFile(corruptFile, 'utf8'), originalContent, 'File asli tidak boleh diganti data seed');
    } finally {
      await rm(corruptDir, { recursive: true, force: true });
    }
  });

  await t.test('database schemaVersion 2 dimigrasikan tanpa kehilangan data dan membuat backup', async () => {
    const migrationDir = await mkdtemp(path.join(tmpdir(), 'ruang-riset-migration-'));
    try {
      const oldStore = {
        schemaVersion: 2,
        users: [],
        adminAuditLogs: [],
        learningSnapshots: {},
        videos: [],
        modules: [],
        threads: [],
      };
      await writeFile(path.join(migrationDir, 'store.json'), JSON.stringify(oldStore), 'utf8');
      const migrationPort = await freePort();
      const migrationUrl = ORIGIN(migrationPort);
      const migrationServer = spawn(process.execPath, [path.join(ROOT, 'server', 'index.mjs')], {
        cwd: ROOT,
        env: {
          ...process.env,
          NODE_ENV: 'development',
          HOST: '127.0.0.1',
          PORT: String(migrationPort),
          DATA_DIR: migrationDir,
          APP_ORIGINS: migrationUrl,
          ADMIN_EMAIL: 'migration-admin@example.test',
          ADMIN_PASSWORD: 'StrongMigrationPass-2026!',
          TRUST_PROXY: 'false',
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      let migrationOutput = '';
      migrationServer.stdout.on('data', (chunk) => { migrationOutput += chunk.toString(); });
      migrationServer.stderr.on('data', (chunk) => { migrationOutput += chunk.toString(); });
      try {
        await waitForServer(migrationServer, migrationUrl);
        const migrated = JSON.parse(await readFile(path.join(migrationDir, 'store.json'), 'utf8'));
        assert.equal(migrated.schemaVersion, 3);
        assert.deepEqual(migrated.events, []);
        assert.ok((await readdir(migrationDir)).some((name) => name.startsWith('store.json.pre-migration.') && name.endsWith('.bak')), 'Backup pra-migrasi harus dibuat');
        assert.match(migrationOutput, /dimigrasikan ke schemaVersion 3/);
      } finally {
        if (migrationServer.exitCode === null) {
          migrationServer.kill('SIGTERM');
          await Promise.race([
            new Promise((resolve) => migrationServer.once('exit', resolve)),
            new Promise((resolve) => setTimeout(resolve, 3_000)),
          ]);
          if (migrationServer.exitCode === null) migrationServer.kill('SIGKILL');
        }
      }
    } finally {
      await rm(migrationDir, { recursive: true, force: true });
    }
  });
});
