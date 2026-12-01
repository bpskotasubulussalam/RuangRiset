# Patch Build Fix — StagePage useState

## Masalah
Build frontend gagal pada `apps/web/src/features/learn/StagePage.tsx` karena `StageReflection()` menggunakan `useState` tanpa mengimpornya dari React.

## Perbaikan
Menambahkan `import { useState } from 'react';` pada bagian import file. Error `implicit any` pada parameter callback `current` serta parameter `id` merupakan error turunan karena pemanggilan `useState` tidak dikenali TypeScript; generic state yang sudah ada (`Record<string, ReflectionAnswer>`) dan tipe `selected` kemudian dapat diinferensikan.

## Validasi
- Jalankan `npm ci`
- Jalankan `npm run build`
- Jalankan `npm run test`
