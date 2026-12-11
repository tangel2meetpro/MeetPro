# Menghubungkan MeetPro ke Supabase

MeetPro menggunakan Supabase API melalui `@supabase/supabase-js`; API routes mengakses PostgreSQL di server dengan secret/service-role key. Supabase Auth dan Storage belum diintegrasikan.

Project MeetPro tersedia di [Supabase Dashboard](https://supabase.com/dashboard/project/ibosyjqddjtgivhadnwl).

## Konfigurasi lokal

1. Salin `.env.example` menjadi `.env`.
2. Buka **Project Settings → API Keys** di dashboard. Salin secret key terbaru atau key `service_role` legacy. Jangan gunakan publishable/anon key untuk operasi server ini.
3. Dari root project, jalankan `npm run supabase:configure`. Masukkan key dua kali saat diminta; input tersembunyi dan `.env` diperbarui tanpa menampilkan key.
4. Di **SQL Editor**, jalankan isi file `supabase/schema.sql` satu kali untuk membuat tabel dan mengaktifkan RLS.
5. Jalankan `npm run dev`.

Untuk Vercel, atur `SUPABASE_URL` dan `SUPABASE_SECRET_KEY` pada Project → Settings → Environment Variables. `SUPABASE_SECRET_KEY` adalah rahasia server-side: jangan commit, jangan beri prefix `NEXT_PUBLIC_`, dan rotasi key jika pernah terpapar.

Schema mengaktifkan RLS tanpa policy untuk membatasi akses publik; server menggunakan secret/service-role key yang melewati RLS. Karena key ini sangat berkuasa, semua akses harus tetap melalui API server. API meeting saat ini belum menerapkan autentikasi user/host produksi.
