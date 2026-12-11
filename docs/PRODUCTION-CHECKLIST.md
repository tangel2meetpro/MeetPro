# Checklist sebelum produksi

- [ ] Implementasikan login/register dan verifikasi email.
- [ ] Simpan session aman dan validasi user pada semua API.
- [ ] Ganti proteksi admin berbasis password sementara dengan role-based access control.
- [ ] Validasi host/co-host sebelum recording, mute, breakout, dan tindakan moderator.
- [ ] Tambahkan rate limiting dan proteksi abuse untuk endpoint pembuatan room/token.
- [ ] Simpan recording ke S3-compatible storage dan proses webhook status Egress.
- [ ] Implementasikan virtual background (belum tersedia di starter).
- [ ] Implementasikan assignment peserta ke breakout rooms dan kontrol host.
- [ ] Tambahkan kebijakan privasi, persetujuan recording, retensi, dan penghapusan data.
- [ ] Uji browser/HP, permission kamera/mikrofon, reconnect, jaringan lemah.
- [ ] Jalankan load test bertahap. Jangan menganggap `maxParticipants: 500` sebagai bukti kapasitas 500 peserta.
- [ ] Rencanakan observability, backup database, alert, dan biaya bandwidth/recording.
