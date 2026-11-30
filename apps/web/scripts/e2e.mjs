// Golden-path e2e against the production preview (port 4173) with a clean profile.
import puppeteer from 'puppeteer-core';
import { mkdtempSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const BASE = 'http://localhost:4173';
const SHOTS = path.join(tmpdir(), 'risetku-e2e');
mkdirSync(SHOTS, { recursive: true });
const profileDir = mkdtempSync(path.join(tmpdir(), 'risetku-e2e-profile-'));

const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  userDataDir: profileDir,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,900'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });

const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()}`);
});
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let shot = 0;
async function snap(name) {
  shot++;
  const file = path.join(SHOTS, `${String(shot).padStart(2, '0')}-${name}.png`);
  await page.screenshot({ path: file });
  console.log(`  shot: ${file}`);
}
async function clickText(cands, timeout = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const hit = await page.evaluate((cs) => {
      const btns = [...document.querySelectorAll('button')];
      for (const t of cs) {
        const el = btns.find((b) => !b.disabled && (b.textContent.replace(/\s+/g, ' ').trim().includes(t) || (b.getAttribute('aria-label') ?? '').includes(t)));
        if (el) {
          el.click();
          return t;
        }
      }
      return null;
    }, cands);
    if (hit) return hit;
    await sleep(200);
  }
  throw new Error(`clickText timeout: ${cands.join(' | ')}`);
}
async function bodyHas(text) {
  return page.evaluate((t) => document.body.innerText.toLowerCase().includes(t.toLowerCase()), text);
}
async function expectText(text, label) {
  const t0 = Date.now();
  while (Date.now() - t0 < 8000) {
    if (await bodyHas(text)) return;
    await sleep(200);
  }
  await snap(`FAIL-${label}`);
  throw new Error(`expected text not found: ${text}`);
}
const setVal = (sel, value) =>
  page.evaluate(
    ({ sel, value }) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
      el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
      return true;
    },
    { sel, value },
  );

async function step(name, fn) {
  console.log(`STEP ${name}`);
  await fn();
  console.log(`  ok: ${name}`);
}

await step('onboarding + diagnostik', async () => {
  await page.goto(BASE, { waitUntil: 'networkidle0' });
  await expectText('Pembelajaran Statistik', 'onboarding');
  await clickText(['Mulai Program']);
  await sleep(400);
  await page.type('input[placeholder="mis. Aisyah Rahman"]', 'Tester E2E');
  await clickText(['Lanjut']);
  await sleep(400);
  await clickText(['Mulai Asesmen']);
  await sleep(500);
  for (let i = 0; i < 40; i++) {
    const act = await page.evaluate(() => {
      const btn = (t) => [...document.querySelectorAll('button')].find((b) => !b.disabled && b.textContent.includes(t));
      const done = btn('Lihat profil kesiapan');
      if (done) {
        done.click();
        return 'done';
      }
      const chip = document.querySelector('.chip')?.textContent ?? '';
      const submit = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Periksa jawaban'));
      if (submit) {
        if (chip.includes('Pilihan ganda') || chip.includes('Benar / Salah')) {
          document.querySelector('button[aria-pressed]')?.click();
        } else if (chip.includes('Mengurutkan')) {
          const label = [...document.querySelectorAll('div')].find((d) => d.textContent === 'Pilihan (klik untuk menambah)');
          const pool = label?.parentElement?.querySelector('button');
          if (pool) {
            pool.click();
            return 'order-partial';
          }
        } else if (chip.includes('Mencocokkan')) {
          for (const s of document.querySelectorAll('select')) {
            if (!s.value) {
              const opt = [...s.options].find((o) => o.value);
              Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, opt.value);
              s.dispatchEvent(new Event('change', { bubbles: true }));
            }
          }
        } else if (chip.includes('Isian numerik')) {
          const inp = document.querySelector('input[aria-label="Jawaban numerik"]');
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(inp, '2');
          inp.dispatchEvent(new Event('input', { bubbles: true }));
        } else if (chip.includes('slider')) {
          const r = document.querySelector('input[type="range"]');
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(r, String((Number(r.min) + Number(r.max)) / 2));
          r.dispatchEvent(new Event('input', { bubbles: true }));
        }
        const s2 = btn('Periksa jawaban');
        if (s2 && !s2.disabled) {
          s2.click();
          return 'submitted';
        }
        return 'acted';
      }
      const nxt = btn('Lihat hasil') ?? btn('Lanjut');
      if (nxt) {
        nxt.click();
        return 'next';
      }
      return 'idle';
    });
    if (act === 'done') break;
    console.log(`  iter ${i}: ${act}`);
    await sleep(300);
  }
  await expectText('Peta Kesiapan Peserta', 'diagnostic-result');
  await snap('diagnostic-result');
  await clickText(['Masuk ke Beranda']);
  await sleep(700);
  await snap('home');
});

await step('playground: simulasi normal (POE)', async () => {
  await page.goto(`${BASE}/playground`, { waitUntil: 'networkidle0' });
  await expectText('Distribusi Normal', 'playground-index');
  await page.evaluate(() => document.querySelector('a[href="/playground/normal-distribution"]').click());
  await sleep(700);
  await expectText('Langkah 1 · Prediksi', 'sim-predict');
  await page.evaluate(() => {
    [...document.querySelectorAll('button')].find((b) => b.className.includes('text-left text-sm font-medium'))?.click();
  });
  await sleep(400);
  await clickText(['Amati grafiknya']);
  await sleep(500);
  await setVal('input[type="range"]', '2');
  await sleep(300);
  await snap('sim-observe');
  await clickText(['Lanjut: jelaskan']);
  await sleep(400);
  await page.evaluate(() => {
    [...document.querySelectorAll('button')].find((b) => b.className.includes('text-left text-sm font-medium'))?.click();
  });
  await sleep(400);
  await clickText(['Selesaikan simulasi']);
  await expectText('Simulasi selesai', 'sim-done');
  await snap('sim-done');
});

await step('navigator: wizard sampai plan tersimpan', async () => {
  await page.goto(`${BASE}/navigator`, { waitUntil: 'networkidle0' });
  await clickText(['Mulai']);
  for (let i = 0; i < 10; i++) {
    await sleep(300);
    const inWizard = await page.evaluate(() => {
      if (document.querySelector('textarea[placeholder^="Contoh"]')) return false;
      const opt = [...document.querySelectorAll('button')].find((b) => b.className.includes('border-line px-4 py-3 text-left'));
      if (opt) {
        opt.click();
        return true;
      }
      return false;
    });
    if (!inWizard) break;
  }
  await expectText('Kandidat metode berdasarkan jawaban Anda', 'nav-result');
  await page.evaluate(() => document.querySelector('button.card[aria-pressed]')?.click());
  await sleep(300);
  await setVal('textarea[placeholder^="Contoh"]', 'Saya memilih metode ini karena sesuai dengan desain dua kelompok independen dan skala numerik pada variabel hasil.');
  await sleep(200);
  await snap('navigator-result');
  await clickText(['Simpan ke Rencana Analisis']);
  await expectText('Rencana analisis tersimpan', 'nav-saved');
});

await step('data lab: contoh -> clean -> explore -> selesai', async () => {
  await page.goto(`${BASE}/datalab`, { waitUntil: 'networkidle0' });
  await clickText(['Gunakan dataset ini']);
  await sleep(700);
  await expectText('Lanjut: Bersihkan', 'lab-profile');
  await snap('lab-profile');
  await clickText(['Lanjut: Bersihkan']);
  await sleep(400);
  await clickText(['Terapkan langkah']);
  await sleep(400);
  await clickText(['Lanjut: Jelajahi']);
  await sleep(600);
  await snap('lab-explore');
  await clickText(['Simpan laporan ke Ruang Kerja']);
  await sleep(400);
  await clickText(['Selesaikan pipeline']);
  await expectText('Pipeline selesai', 'lab-done');
});

await step('panduan praktik: alur, tindakan, dan rujukan', async () => {
  await page.goto(`${BASE}/praktik`, { waitUntil: 'networkidle0' });
  await expectText('Panduan Praktik Penelitian', 'practice-guide-title');
  await expectText('Cek hubungan antarbagian', 'practice-guide-alignment');
  await expectText('Pilih metode analisis', 'practice-guide-method');
  await expectText('Best Practices for Survey Research', 'practice-guide-references');
});

await step('workspace: artefak + keselarasan', async () => {
  await page.goto(`${BASE}/workspace`, { waitUntil: 'networkidle0' });
  await clickText(['Rumusan Masalah']);
  await sleep(300);
  await clickText(['Tambah blok']);
  await sleep(300);
  await setVal('textarea[placeholder^="Tuliskan isi artefak"]', 'Nilai statistik mahasiswa tetap rendah meskipun jam belajar tinggi. Fenomena ini mengusik saya.');
  await sleep(200);
  await clickText(['Simpan versi']);
  await sleep(500);
  await expectText('Riwayat (1)', 'artifact-saved');
  await clickText(['Cek hubungan antarbagian']);
  await sleep(400);
  await page.evaluate(() => {
    [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Masalah')?.click();
  });
  await sleep(200);
  await page.evaluate(() => {
    const ta = document.querySelector('textarea[placeholder^="Contoh: Kemampuan statistik"]');
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, 'Nilai statistik rendah meski jam belajar tinggi');
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await clickText(['Tambah masalah']);
  await sleep(300);
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button')];
    btns.find((b) => b.textContent.trim() === 'Pertanyaan')?.click();
  });
  await sleep(200);
  await page.evaluate(() => {
    const ta = document.querySelector('textarea[placeholder^="Contoh: Apakah"]');
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(ta, 'Apakah jam belajar berhubungan dengan nilai statistik?');
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await clickText(['Tambah pertanyaan']);
  await sleep(300);
  await page.evaluate(() => {
    const sels = [...document.querySelectorAll('select')];
    const set = (s, v) => {
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, v);
      s.dispatchEvent(new Event('change', { bubbles: true }));
    };
    if (sels.length >= 2) {
      set(sels[0], sels[0].options[2]?.value ?? '');
      set(sels[1], sels[1].options[1]?.value ?? '');
    }
  });
  await sleep(200);
  await clickText(['Hubungkan']);
  await sleep(500);
  await expectText('2 node, 1 edge', 'alignment-graph');
  await snap('workspace-alignment');
});

await step('tinjauan: sesi review (seed jatuh tempo)', async () => {
  await sleep(500);
  const ids = await page.evaluate(async () => {
    const open = indexedDB.open('risetku');
    const db = await new Promise((res) => (open.onsuccess = () => res(open.result)));
    const row = await new Promise((res) => {
      const r = db.transaction('kv', 'readonly').objectStore('kv').get('state');
      r.onsuccess = () => res(r.result);
    });
    const s = row.value;
    const now = Date.now();
    s.review = [
      { id: 'd1', skill: 'kesiapan', box: 1, dueAt: now - 1000, lastResult: 'salah' },
      { id: 'd2', skill: 'topik', box: 2, dueAt: now - 1000, lastResult: 'salah' },
    ];
    await new Promise((res) => {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put({ key: 'state', value: s });
      tx.oncomplete = res;
    });
    db.close();
    return s.review.map((r) => r.id);
  });
  console.log(`  seeded review: ${ids.join(', ')}`);
  await page.goto(`${BASE}/tinjauan`, { waitUntil: 'networkidle0' });
  await sleep(600);
  await clickText(['Mulai tinjauan', 'Mulai sesi', 'Tinjau sekarang']);
  for (let i = 0; i < 12; i++) {
    const act = await page.evaluate(() => {
      const btn = (t) => [...document.querySelectorAll('button')].find((b) => !b.disabled && b.textContent.includes(t));
      const chip = document.querySelector('.chip')?.textContent ?? '';
      const submit = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('Periksa jawaban'));
      if (submit) {
        if (chip.includes('Pilihan ganda') || chip.includes('Benar / Salah')) document.querySelector('button[aria-pressed]')?.click();
        const s2 = btn('Periksa jawaban');
        if (s2 && !s2.disabled) {
          s2.click();
          return 'submitted';
        }
        return 'acted';
      }
      const nxt = btn('Lihat hasil') ?? btn('Lanjut');
      if (nxt) {
        nxt.click();
        return 'next';
      }
      const fin = btn('Selesai');
      if (fin) {
        fin.click();
        return 'done';
      }
      return 'idle';
    });
    if (act === 'done') break;
    await sleep(300);
  }
  await sleep(500);
  await snap('review-summary');
});

await step('profil', async () => {
  await page.goto(`${BASE}/profil`, { waitUntil: 'networkidle0' });
  await expectText('Tester E2E', 'profile-name');
  await expectText('Lencana Kompetensi', 'profile-badges');
  await snap('profile');
});

await step('sertifikat: penerbitan fase A + guard fase belum selesai', async () => {
  await page.evaluate(async () => {
    const open = indexedDB.open('risetku');
    const db = await new Promise((res) => (open.onsuccess = () => res(open.result)));
    const row = await new Promise((res) => {
      const r = db.transaction('kv', 'readonly').objectStore('kv').get('state');
      r.onsuccess = () => res(r.result);
    });
    const s = row.value;
    const now = Date.now();
    for (const id of ['a-m1-quiz', 'a-m1-reflect', 'a-m2-quiz', 'a-m2-deliverable']) {
      s.progress[id] = { state: 'done', attempts: 1, updatedAt: now };
    }
    await new Promise((res) => {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put({ key: 'state', value: s });
      tx.oncomplete = res;
    });
    db.close();
  });
  await page.goto(`${BASE}/sertifikat/A`, { waitUntil: 'networkidle0' });
  await expectText('Sertifikat Penghargaan', 'cert-issued');
  await expectText('Tester E2E', 'cert-name');
  await expectText('Fondasi Penelitian', 'cert-phase');
  await snap('certificate');
  await page.goto(`${BASE}/sertifikat/C`, { waitUntil: 'networkidle0' });
  await expectText('belum dapat diterbitkan', 'cert-guard');
});

await step('pengaturan: tema, toggle, dialog reset', async () => {
  await page.goto(`${BASE}/pengaturan`, { waitUntil: 'networkidle0' });
  await clickText(['Gelap']);
  await sleep(400);
  const dark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
  if (!dark) throw new Error('dark class not applied');
  await snap('settings-dark');
  await clickText(['Kurangi gerakan']);
  await sleep(200);
  const rm = await page.evaluate(() => document.documentElement.classList.contains('reduce-motion'));
  if (!rm) throw new Error('reduce-motion class not applied');
  await clickText(['Ekspor portofolio']);
  await expectText('berhasil diekspor', 'export-toast');
  await clickText(['Hapus semua data…']);
  await sleep(300);
  await expectText('Hapus semua data?', 'reset-dialog');
  await clickText(['Batal']);
  await sleep(300);
  await clickText(['Terang']);
  await sleep(300);
  const light = await page.evaluate(() => !document.documentElement.classList.contains('dark'));
  if (!light) throw new Error('light theme not applied');
});

await step('mobile: layout 390px + navigasi bawah', async () => {
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await page.goto(BASE, { waitUntil: 'networkidle0' });
  await expectText('Menu', 'mobile-bottom-nav');
  const persistedLight = await page.evaluate(() => !document.documentElement.classList.contains('dark'));
  if (!persistedLight) throw new Error('theme change lost across reload (persist flush)');
  const noOverflow = async (label) => {
    const dx = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (dx > 1) throw new Error(`horizontal overflow ${label}: ${dx}px`);
  };
  await noOverflow('home');
  await snap('mobile-home');
  await clickText(['Menu']);
  await sleep(300);
  await page.evaluate(() => {
    const a = [...document.querySelectorAll('a')].find((x) => x.textContent.trim() === 'Olah & Analisis Data');
    if (!a) throw new Error('mobile menu link Olah & Analisis Data not found');
    a.click();
  });
  await expectText('Olah & Analisis Data', 'mobile-datalab');
  await noOverflow('datalab');
  await snap('mobile-datalab');
  await page.goto(`${BASE}/playground/normal-distribution`, { waitUntil: 'networkidle0' });
  await sleep(600);
  await noOverflow('sim');
  await snap('mobile-sim');
  await page.setViewport({ width: 1280, height: 900, isMobile: false, hasTouch: false });
});

await step('PWA offline: reload tanpa jaringan', async () => {
  await page.goto(BASE, { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller !== null, { timeout: 20000 });
  await sleep(1500);
  await page.setOfflineMode(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(2500);
  const ok = await bodyHas('Tester E2E') || (await bodyHas('Beranda'));
  await snap('offline-home');
  await page.setOfflineMode(false);
  if (!ok) throw new Error('offline reload did not render app');
});

console.log('\nCONSOLE/PAGE ERRORS:');
if (errors.length === 0) console.log('  (none)');
else errors.forEach((e) => console.log('  ' + e));
console.log(`\nE2E SELESAI. Screenshots: ${SHOTS}`);
await browser.close();
process.exit(errors.length > 0 ? 2 : 0);