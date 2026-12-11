# MeetPro — starter project

MeetPro adalah fondasi aplikasi web video conference berbasis Next.js, LiveKit, dan Supabase.

> **Status:** starter/prototype untuk dikembangkan. Jangan digunakan untuk meeting publik/produksi atau mengklaim kapasitas 500 peserta sebelum autentikasi, otorisasi host, moderasi, penyimpanan recording, webhook, load test, dan konfigurasi infrastruktur diselesaikan.

## Teknologi
- Next.js 15 + React 19 + TypeScript
- LiveKit (WebRTC/SFU) untuk audio, video, dan screen share
- Supabase API untuk data meeting; akses database dilakukan server-side
- Tailwind CSS
- PWA manifest dasar

## Persyaratan
- Node.js 20.9 atau lebih baru
- npm
- Akun LiveKit Cloud (atau server LiveKit sendiri)
- Project Supabase

## Jalankan lokal

1. Salin `.env.example` menjadi `.env`.
2. Buat project LiveKit Cloud, lalu ambil WebSocket URL, API key, dan API secret dari pengaturan project.
3. Jalankan:

```bash
npm install
npm run supabase:configure
npm run livekit:configure
npm run dev
```

Saat diminta, masukkan kredensial Supabase dan LiveKit dari dashboard. Input tidak ditampilkan dan perintah menyimpan konfigurasi lokal ke `.env`. Atur `ADMIN_PASSWORD` secara manual di `.env`.

Sebelum memakai fitur meeting, jalankan `supabase/schema.sql` sekali melalui **Supabase Dashboard → SQL Editor**. Buka http://localhost:3000.

## Supabase
API server memakai Supabase JavaScript client dengan secret/service-role key yang hanya disimpan server-side. Jangan memberi awalan `NEXT_PUBLIC_` pada key ini. Supabase Auth dan Storage belum diintegrasikan; panduan ada di `docs/SUPABASE.md`.

## GitHub
Lihat `docs/GITHUB-VERCEL.md` untuk membuat repository dan deploy otomatis ke Vercel.

## API awal
- `POST /api/meetings` — membuat meeting.
- `GET /api/meetings` — mengambil daftar meeting.
- `POST /api/token` — membuat token LiveKit untuk peserta.
- `POST /api/schedule` — membuat jadwal meeting.
- `POST /api/recording/start` dan `POST /api/recording/stop` — memulai dan menghentikan recording; memerlukan LiveKit Egress serta konfigurasi tujuan penyimpanan.
- `POST /api/meetings/breakout` — membuat room breakout terpisah.
- `GET /api/admin/meetings` — mengambil daftar meeting untuk admin. Proteksi password yang tersedia hanya sementara dan bukan pengganti autentikasi produksi.

## Catatan fitur dan batasan
- Tampilan ruang meeting menggunakan komponen `VideoConference` dari LiveKit Components.
- Fitur angkat tangan dan chat menggunakan pesan data LiveKit dengan antarmuka dasar.
- Breakout membuat room terpisah. Belum tersedia antarmuka host untuk memindahkan peserta secara massal.
- Recording memerlukan LiveKit Egress dan tujuan penyimpanan yang dikonfigurasi. Path contoh saja tidak membuat penyimpanan cloud.
- Latar belakang virtual belum tersedia.
- Jadwal disimpan melalui API dasar; pengingat melalui email atau kalender belum tersedia.
- Batas konfigurasi room sebesar 500 peserta bukan jaminan bahwa 500 peserta dapat mengirim video HD secara bersamaan. Uji kapasitas sesuai pola publikasi dan subscription, bandwidth, CPU, region, serta paket LiveKit yang digunakan.
- Sebelum digunakan di produksi, tambahkan autentikasi dan otorisasi server-side, rate limiting, validasi input, proteksi host, webhook untuk status recording, dan kebijakan privasi.

## Perintah
```bash
npm run dev               # development
npm run build             # production build
npm run start             # menjalankan hasil build
npm run supabase:configure # simpan URL dan secret key Supabase secara lokal
```
