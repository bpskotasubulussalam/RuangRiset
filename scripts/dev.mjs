import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Resolve paths from this script, not from the shell's current directory.
// Every executable is launched directly through Node (shell: false), which is
// important on Windows when Node is installed under "C:\\Program Files".
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const API_ENTRY = path.join(ROOT, 'server', 'index.mjs');
const WEB_ROOT = path.join(ROOT, 'apps', 'web');
const VITE_ENTRY = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');

const env = { ...process.env, NODE_ENV: 'development' };
const children = [];
let stopping = false;

function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;

  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) {
      try {
        child.kill('SIGTERM');
      } catch (error) {
        console.error(`Gagal menghentikan proses anak: ${error.message}`);
      }
    }
  }

  process.exitCode = code;
}

function start(label, entry, cwd) {
  // Do not use shell:true or npm.cmd here. Passing the Node executable and
  // script path as separate arguments avoids cmd.exe splitting paths that
  // contain spaces (for example, C:\\Program Files\\nodejs\\node.exe).
  const child = spawn(process.execPath, [entry], {
    cwd,
    stdio: 'inherit',
    env,
    windowsHide: true,
    shell: false,
  });

  children.push(child);

  child.once('error', (error) => {
    console.error(`${label} gagal dijalankan: ${error.message}`);
    shutdown(1);
  });

  child.once('exit', (code, signal) => {
    if (stopping) return;
    if (code !== 0) {
      const reason = signal ? `sinyal ${signal}` : `kode ${code ?? 'tidak diketahui'}`;
      console.error(`${label} berhenti dengan ${reason}`);
    }
    shutdown(code ?? 1);
  });
}

if (!fs.existsSync(API_ENTRY)) {
  console.error(`File API tidak ditemukan: ${API_ENTRY}`);
  process.exit(1);
}

if (!fs.existsSync(VITE_ENTRY)) {
  console.error('Vite belum ditemukan di node_modules. Jalankan "npm ci" dari folder utama proyek, lalu ulangi "npm run dev".');
  process.exit(1);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

start('API server', API_ENTRY, ROOT);
start('Vite', VITE_ENTRY, WEB_ROOT);
