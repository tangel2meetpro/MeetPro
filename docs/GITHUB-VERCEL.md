# GitHub + VS Code + Vercel

## Upload project ke GitHub

Repository publik untuk project ini sudah dibuat di
https://github.com/tangel2meetpro/MeetPro. Pada salinan project yang sudah memiliki
commit awal lokal, buka Terminal di folder project dan jalankan:

```bash
git remote add origin https://github.com/tangel2meetpro/MeetPro.git
git push -u origin main
```

Jika `origin` sudah ada, periksa alamatnya dengan `git remote -v`. Untuk
memperbaikinya, jalankan `git remote set-url origin
https://github.com/tangel2meetpro/MeetPro.git`, lalu ulangi push.

Jika Anda memulai dari salinan source yang belum diinisialisasi sebagai
repository Git, jalankan `git init -b main`, `git add .`, dan
`git commit -m "Initial MeetPro"` terlebih dahulu. Jangan menginisialisasi
ulang repository atau membuat commit awal kedua jika langkah tersebut sudah
dilakukan. Jika Git meminta autentikasi, selesaikan login GitHub melalui
browser atau credential manager yang digunakan di komputer.

## Deploy ke Vercel

1. Masuk https://vercel.com/ dan pilih **Add New → Project**.
2. Import repository `MeetPro` dari GitHub.
3. Tambahkan environment variables dari `.env.example` pada pengaturan project Vercel.
4. Deploy.
5. Setiap push ke branch utama akan memicu deployment otomatis.

## Environment variables

Tambahkan variabel berikut di Vercel → Project → Settings → Environment Variables:

- `SUPABASE_URL`
- `SUPABASE_SECRET_KEY` (server-only secret/service-role key; jangan gunakan prefix `NEXT_PUBLIC_`)
- `LIVEKIT_URL`
- `LIVEKIT_API_KEY`
- `LIVEKIT_API_SECRET`
- `ADMIN_PASSWORD` (sementara; ganti dengan sistem admin auth sebelum produksi)
- `NEXT_PUBLIC_APP_NAME`
- `NEXT_PUBLIC_APP_URL` (alamat deployment)
- `LIVEKIT_EGRESS_S3_ACCESS_KEY`, `LIVEKIT_EGRESS_S3_SECRET`, `LIVEKIT_EGRESS_S3_BUCKET`, dan `LIVEKIT_EGRESS_S3_REGION` (opsional; diperlukan untuk recording)

Jangan memasukkan `.env` ke GitHub. `.gitignore` sudah mengecualikannya.

Admin dapat menghapus meeting dari `/admin`. Penghapusan bersifat permanen: ruang LiveKit ditutup dan data meeting beserta data terkait di database ikut dihapus.

## Catatan

Vercel meng-host Next.js, bukan server media LiveKit. Media meeting tetap berjalan melalui LiveKit Cloud / infrastruktur LiveKit terpisah. Pastikan domain Vercel diizinkan dalam pengaturan LiveKit bila diperlukan.
