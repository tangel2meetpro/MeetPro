'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

function localDateTimeValue(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function Home() {
  const [name, setName] = useState('');
  const [title, setTitle] = useState('Rapat baru');
  const [adminPassword, setAdminPassword] = useState('');
  const [code, setCode] = useState('');
  const [startMode, setStartMode] = useState<'now' | 'scheduled'>('now');
  const [scheduledAt, setScheduledAt] = useState('');
  const [minimumStartAt, setMinimumStartAt] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const room = new URLSearchParams(window.location.search).get('room');
    if (room) setCode(room);
    setMinimumStartAt(localDateTimeValue(new Date()));
  }, []);

  async function create() {
    if (!name.trim()) return alert('Isi nama Anda.');
    if (!adminPassword) return alert('Password admin wajib diisi untuk membuat meeting.');
    let startTime: string | null = null;
    if (startMode === 'scheduled') {
      const selectedTime = new Date(scheduledAt);
      if (!scheduledAt || Number.isNaN(selectedTime.getTime()) || selectedTime <= new Date()) {
        return alert('Pilih tanggal dan jam di masa depan.');
      }
      startTime = selectedTime.toISOString();
    }

    setBusy(true);
    try {
      const response = await fetch('/api/meetings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': adminPassword,
        },
        body: JSON.stringify({ hostName: name, title, scheduledAt: startTime }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      try {
        window.sessionStorage.setItem(`meetpro-host:${result.roomName}`, result.hostCredential);
      } catch {
        throw new Error('Meeting dibuat, tetapi akses host tidak dapat disimpan di browser ini.');
      }
      router.push(`/meeting/${result.roomName}?name=${encodeURIComponent(name)}`);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Gagal membuat meeting');
    } finally {
      setBusy(false);
    }
  }

  function join() {
    if (!name.trim() || !code.trim()) return alert('Isi nama dan kode meeting.');
    router.push(`/meeting/${encodeURIComponent(code.trim())}?name=${encodeURIComponent(name)}`);
  }

  return (
    <main className="min-h-screen flex flex-col">
      <nav className="max-w-6xl w-full mx-auto px-6 py-6 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 grid place-items-center" aria-hidden="true">
            ▣
          </div>
          <b className="text-xl">MeetPro</b>
        </div>
        <a className="muted text-sm hover:text-white" href="/admin">
          Admin dashboard ↗
        </a>
      </nav>

      <section className="max-w-6xl w-full mx-auto px-6 pt-8 pb-12 flex-1 grid min-[900px]:grid-cols-[minmax(0,1fr)_432px] gap-10 min-[900px]:gap-12 items-center">
        <div className="min-w-0">
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-6">TANGSEL 2</h1>
          <p className="text-blue-400 text-sm font-bold tracking-widest mb-4">
            VIDEO CONFERENCE PLATFORM
          </p>
          <p className="text-4xl md:text-5xl font-bold leading-tight">
            Meet better.
            <br />
            <span className="text-blue-400">Work together.</span>
          </p>
          <p className="muted text-xs mt-1">Credit: Helmi.alatas</p>
          <img
            className="w-full max-w-[440px] h-auto object-contain object-left-top mt-2"
            src="/team-photo.png"
            alt="Tim Tangsel 2"
          />
        </div>

        <div className="panel p-6 md:p-7 shadow-2xl w-full">
          <h2 className="text-2xl font-bold">Mulai meeting</h2>
          <p className="muted text-sm mt-2 mb-6">Masukkan nama untuk membuat atau bergabung.</p>

          <label className="text-sm" htmlFor="participant-name">Nama Anda</label>
          <input
            id="participant-name"
            className="field mt-2 mb-5"
            placeholder="Contoh: Andi"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />

          <label className="text-sm" htmlFor="meeting-title">Nama meeting baru</label>
          <input
            id="meeting-title"
            className="field mt-2 mb-4"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />

          <label className="text-sm" htmlFor="admin-password">Password admin (wajib untuk membuat meeting)</label>
          <input
            id="admin-password"
            className="field mt-2 mb-4"
            type="password"
            autoComplete="current-password"
            placeholder="Masukkan password admin"
            value={adminPassword}
            onChange={(event) => setAdminPassword(event.target.value)}
          />

          <fieldset className="mb-4">
            <legend className="text-sm">Waktu mulai meeting</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 p-3 text-sm">
                <input
                  type="radio"
                  name="meeting-start-mode"
                  value="now"
                  checked={startMode === 'now'}
                  onChange={() => setStartMode('now')}
                  className="accent-blue-500"
                />
                <span>Mulai sekarang</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 p-3 text-sm">
                <input
                  type="radio"
                  name="meeting-start-mode"
                  value="scheduled"
                  checked={startMode === 'scheduled'}
                  onChange={() => {
                    setStartMode('scheduled');
                    if (!scheduledAt) {
                      setScheduledAt(localDateTimeValue(new Date(Date.now() + 15 * 60 * 1000)));
                    }
                  }}
                  className="accent-blue-500"
                />
                <span>Atur tanggal &amp; jam</span>
              </label>
            </div>
            {startMode === 'scheduled' && (
              <>
                <label className="mt-3 block text-sm" htmlFor="meeting-start-time">Tanggal dan jam mulai</label>
                <input
                  id="meeting-start-time"
                  className="field mt-2"
                  type="datetime-local"
                  min={minimumStartAt}
                  value={scheduledAt}
                  onChange={(event) => setScheduledAt(event.target.value)}
                />
                <p className="muted mt-2 text-xs">Peserta baru bisa masuk pada waktu yang dipilih.</p>
              </>
            )}
          </fieldset>

          <button className="btn w-full" onClick={create} disabled={busy}>
            {busy ? 'Membuat...' : startMode === 'scheduled' ? '＋ Jadwalkan meeting' : '＋ Buat meeting baru'}
          </button>

          <div className="flex items-center gap-3 my-5">
            <div className="h-px bg-slate-700 flex-1" />
            <span className="muted text-xs">ATAU GABUNG</span>
            <div className="h-px bg-slate-700 flex-1" />
          </div>

          <label className="text-sm" htmlFor="meeting-code">Kode / nama ruang meeting</label>
          <input
            id="meeting-code"
            className="field mt-2 mb-3"
            placeholder="Masukkan kode meeting"
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
          <button className="btn btn-secondary w-full" onClick={join}>
            Gabung meeting →
          </button>
        </div>
      </section>

      <footer className="text-center muted text-xs px-6 pb-8">
        © 2026 MeetPro. Built By Helmi alatas
      </footer>
    </main>
  );
}
