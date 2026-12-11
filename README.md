# MeetPro — starter project

MeetPro adalah fondasi aplikasi web video conference berbasis Next.js, LiveKit, dan PostgreSQL (dapat memakai database Supabase).

> **Status:** starter/prototype untuk dikembangkan. Jangan digunakan untuk meeting publik/produksi atau mengklaim kapasitas 500 peserta sebelum autentikasi, otorisasi host, moderasi, penyimpanan recording, webhook, load test, dan konfigurasi infrastruktur diselesaikan.

## Teknologi
- Next.js 15 + React 19 + TypeScript
- LiveKit (WebRTC/SFU) untuk audio, video, dan screen share
- PostgreSQL melalui Prisma; bisa memakai Supabase Postgres
- Tailwind CSS
- PWA manifest dasar

## Persyaratan
- Node.js 20.9 atau lebih baru
- npm
- Akun LiveKit Cloud (atau server LiveKit sendiri)
- Database PostgreSQL (Supabase Postgres bisa digunakan)

## Jalankan lokal

1. Salin `.env.example` menjadi `.env`.
2. Isi `DATABASE_URL`, `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, dan `ADMIN_PASSWORD`.
3. Jalankan:

```bash
npm install
npx prisma generate
npx prisma db push
npm run dev
```

4. Buka http://localhost:3000.

Jika database belum siap, halaman depan masih dapat dibuka, tetapi pembuatan meeting, token, jadwal, dan admin membutuhkan koneksi database serta LiveKit.

## Supabase
Supabase digunakan sebagai **PostgreSQL database** pada starter ini. Prisma terhubung melalui `DATABASE_URL`; Supabase Auth dan Supabase Storage belum diintegrasikan ke alur aplikasi. Panduan ada di `docs/SUPABASE.md`.

## GitHub
Lihat `docs/GITHUB-VERCEL.md` untuk membuat repository dan deploy otomatis ke Vercel.

## API awal
- `POST /api/meetings` — membuat meeting
- `GET /api/meetings` — daftar meeting
- `POST /api/token` — membuat token peserta LiveKit
- `POST /api/schedule` — membuat jadwal
- `POST /api/recording/start` dan `/api/recording/stop` — endpoint recording (butuh LiveKit Egress dan output storage yang benar)
- `POST /api/meetings/breakout` — membuat room breakout dasar
- `GET /api/admin/meetings` — daftar meeting admin (proteksi password sementara, bukan autentikasi produksi)

## Catatan fitur dan batasan
- Komponen ruang menggunakan `VideoConference` dari LiveKit Components.
- Raise hand dan chat memakai LiveKit data messages dengan UI dasar.
- Breakout saat ini membuat room terpisah; belum ada UI host untuk memindahkan peserta secara massal.
- Recording membutuhkan LiveKit Egress dan konfigurasi object storage/output yang sesuai. Path contoh belum otomatis menjadi penyimpanan cloud.
- Virtual background belum diimplementasikan.
- Jadwal tersimpan melalui API dasar; pengingat email/kalender belum dibuat.
- Maksimum 500 adalah batas konfigurasi room, bukan jaminan 500 video HD simultan. Kapasitas harus diuji dengan pola publikasi/subscription yang ditentukan, bandwidth, CPU, region, dan paket LiveKit.
- Untuk produksi wajib menambahkan autentikasi dan otorisasi server-side, rate limiting, validasi input, proteksi host, webhook status recording, dan kebijakan privasi.

## Perintah
```bash
npm run dev       # development
npm run build     # production build
npm run start     # menjalankan hasil build
npm run db:push   # sinkronkan schema Prisma ke database
npm run db:studio # buka Prisma Studio
```
