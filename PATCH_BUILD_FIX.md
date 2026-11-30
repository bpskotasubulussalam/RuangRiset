# Patch perbaikan TypeScript — `migrate.ts`

## Gejala

Saat `npm run build`, TypeScript melaporkan:

```text
src/lib/migrate.ts:101:41 - error TS2339: Property 'consents' does not exist on type '{}'.
```

## Akar masalah

Ekspresi conditional `isObj(s.settings) ? s.settings : {}` diinferensikan sebagai gabungan tipe objek record dan objek kosong. Pada konfigurasi TypeScript proyek, hasil inferensi tersebut tidak menjamin properti `consents` dapat diakses.

## Perbaikan

`rawSettings` dan `rawConsents` kini diberi tipe eksplisit `Record<string, unknown>`. Pemeriksaan runtime melalui `isObj` tetap dipakai; tidak ada penggunaan `any`, non-null assertion, atau pelonggaran `strict`.

```ts
const rawSettings: Record<string, unknown> = isObj(s.settings) ? s.settings : {};
const rawConsents: Record<string, unknown> = isObj(rawSettings.consents) ? rawSettings.consents : {};
```

Penggabungan dengan `base.settings` dan `base.settings.consents` tetap sama, sehingga nilai default tetap tersedia dan nilai consent tersimpan tetap dipertahankan.

## Validasi

- Snippet TypeScript yang mereproduksi pola narrowing ini lolos `tsc --strict --noEmit`.
- Build keseluruhan aplikasi belum dapat dijalankan di lingkungan pembuatan ZIP karena instalasi dependensi npm mengalami timeout dan cache lokal tidak lengkap. Jalankan kembali `npm ci` lalu `npm run build` pada mesin pengembangan.
