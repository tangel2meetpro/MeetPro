# GitHub + VS Code + Vercel

## Upload project ke GitHub

1. Buat repository kosong bernama `MeetPro` di https://github.com/new.
2. Ekstrak ZIP dan buka folder `meetpro` di VS Code.
3. Buka Terminal → New Terminal, lalu jalankan:

```bash
git init
git add .
git commit -m "Initial MeetPro project"
git branch -M main
git remote add origin https://github.com/USERNAME/MeetPro.git
git push -u origin main
```

Ganti `USERNAME` dengan username GitHub. Jika Git meminta autentikasi, ikuti login GitHub di browser atau gunakan GitHub CLI.

## Deploy ke Vercel

1. Masuk https://vercel.com/ dan pilih **Add New → Project**.
2. Import repository `MeetPro` dari GitHub.
3. Tambahkan environment variables dari `.env.example` pada pengaturan project Vercel.
4. Deploy.
5. Setiap push ke branch utama akan memicu deployment otomatis.

## Environment variables

Tambahkan variabel berikut di Vercel → Project → Settings → Environment Variables:

- `DATABASE_URL`
- `LIVEKIT_URL`
- `LIVEKIT_API_KEY`
- `LIVEKIT_API_SECRET`
- `ADMIN_PASSWORD` (sementara; ganti dengan sistem admin auth sebelum produksi)
- `NEXT_PUBLIC_APP_NAME`
- `NEXT_PUBLIC_APP_URL` (alamat deployment)

Jangan memasukkan `.env` ke GitHub. `.gitignore` sudah mengecualikannya.

## Catatan

Vercel meng-host Next.js, bukan server media LiveKit. Media meeting tetap berjalan melalui LiveKit Cloud / infrastruktur LiveKit terpisah. Pastikan domain Vercel diizinkan dalam pengaturan LiveKit bila diperlukan.
