# Menghubungkan MeetPro ke Supabase

Starter ini menggunakan Prisma untuk mengakses PostgreSQL. Jadi Supabase dipakai sebagai penyedia database PostgreSQL; Supabase Auth dan Storage belum dipakai langsung.

1. Buat project di https://supabase.com/.
2. Buka **Project Settings → Database → Connection string**.
3. Pilih URI / connection string. Untuk aplikasi serverless gunakan connection pooling (transaction/session sesuai instruksi Supabase dan Prisma). Untuk migrasi/schema gunakan direct connection bila tersedia.
4. Salin URI ke `.env` sebagai `DATABASE_URL`. Ganti placeholder password dan pastikan karakter khusus pada password di-URL-encode.
5. Jalankan `npx prisma generate` lalu `npx prisma db push`.
6. Periksa tabel melalui Supabase Table Editor.

Contoh bentuk variabel (jangan menyalin placeholder apa adanya):

```env
DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@[HOST]:6543/postgres?pgbouncer=true&connection_limit=1"
```

Gunakan format connection string aktual yang diberikan dashboard Supabase. Jangan commit `.env` atau membagikan password database. `DATABASE_URL` hanya digunakan server-side.

**Penting:** tabel dibuat dan diakses melalui Prisma. Row Level Security Supabase belum menjadi lapisan otorisasi aplikasi pada starter ini. Sebelum produksi, implementasikan autentikasi/otorisasi yang benar dan tinjau akses database.
