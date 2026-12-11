'use client';
import { useState } from 'react';

type AdminMeeting = {
  id: string;
  title: string;
  hostName: string;
  roomName: string;
  createdAt: string;
  _count: { participants: number };
  participantNames: string[];
};

export default function Admin() {
  const [password, setPassword] = useState('');
  const [data, setData] = useState<AdminMeeting[]>([]);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setErr('');
    try {
      const response = await fetch('/api/admin/meetings', {
        headers: { 'x-admin-password': password },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Gagal memuat daftar meeting');
      setData(result);
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Gagal memuat daftar meeting');
      setData([]);
    } finally {
      setLoading(false);
    }
  }

  async function deleteMeeting(meeting: AdminMeeting) {
    const confirmed = window.confirm(
      `Hapus meeting "${meeting.title}"? Ruang LiveKit akan ditutup dan data terkait di database ikut dihapus. Tindakan ini tidak dapat dibatalkan.`,
    );
    if (!confirmed) return;

    setDeletingId(meeting.id);
    setErr('');
    try {
      const response = await fetch('/api/admin/meetings', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify({ id: meeting.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Gagal menghapus meeting');
      setData((current) => current.filter((item) => item.id !== meeting.id));
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Gagal menghapus meeting');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="max-w-6xl mx-auto p-6">
      <a href="/" className="text-blue-400">← Beranda</a>
      <h1 className="text-3xl font-bold mt-8">Admin dashboard</h1>
      <p className="muted mt-2">Ringkasan ruang meeting yang tersimpan di database.</p>

      <div className="panel p-5 mt-6">
        <label className="text-sm">Admin password</label>
        <div className="flex gap-2 mt-2">
          <input
            className="field"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Masukkan password admin"
          />
          <button className="btn" onClick={load} disabled={loading}>
            {loading ? 'Memuat...' : 'Masuk'}
          </button>
        </div>
        {err && <p className="text-red-400 mt-3">{err}</p>}
      </div>

      <div className="panel p-5 mt-5">
        <h2 className="font-bold mb-4">Daftar meeting</h2>
        {data.length === 0 ? (
          <p className="muted">Belum ada data atau silakan login.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left muted">
                  <th className="p-2">Judul</th>
                  <th className="p-2">Host</th>
                  <th className="p-2">Kode</th>
                  <th className="p-2">Dibuat</th>
                  <th className="p-2">Peserta tercatat</th>
                  <th className="p-2">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.map((meeting) => (
                  <tr key={meeting.id} className="border-t border-slate-700">
                    <td className="p-2">{meeting.title}</td>
                    <td className="p-2">{meeting.hostName}</td>
                    <td className="p-2">{meeting.roomName}</td>
                    <td className="p-2">{new Date(meeting.createdAt).toLocaleString('id-ID')}</td>
                    <td className="max-w-64 p-2">
                      {meeting._count.participants === 0 ? (
                        <span className="muted">0</span>
                      ) : (
                        <details>
                          <summary className="cursor-pointer text-blue-300">
                            {meeting._count.participants} catatan · lihat nama
                          </summary>
                          <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-xs">
                            {meeting.participantNames.map((name) => (
                              <li key={name}>{name}</li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </td>
                    <td className="p-2">
                      <button
                        className="btn btn-secondary text-xs"
                        onClick={() => deleteMeeting(meeting)}
                        disabled={deletingId !== null}
                      >
                        {deletingId === meeting.id ? 'Menghapus...' : 'Hapus'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
