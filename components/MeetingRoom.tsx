'use client';

import { useEffect, useState } from 'react';
import { LiveKitRoom, VideoConference, RoomAudioRenderer, useRemoteParticipants, useRoomContext } from '@livekit/components-react';
import { RoomEvent, Track, type Participant, type TrackPublication } from 'livekit-client';

function HostControls({ roomName, hostCredential }: { roomName: string; hostCredential: string }) {
  const room = useRoomContext();
  const participants = useRemoteParticipants({
    updateOnlyOn: [
      RoomEvent.TrackPublished,
      RoomEvent.TrackUnpublished,
      RoomEvent.TrackMuted,
      RoomEvent.TrackUnmuted,
    ],
  });
  const [pending, setPending] = useState('');
  const [notice, setNotice] = useState('');
  const [mutedStates, setMutedStates] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const syncTrackState = (publication: TrackPublication, participant: Participant) => {
      const source = publication.source === Track.Source.Microphone
        ? 'microphone'
        : publication.source === Track.Source.Camera
          ? 'camera'
          : null;
      if (!source) return;

      const key = `${participant.identity}:${source}`;
      setMutedStates((current) => ({ ...current, [key]: publication.isMuted }));
    };

    room.on(RoomEvent.TrackMuted, syncTrackState);
    room.on(RoomEvent.TrackUnmuted, syncTrackState);
    room.on(RoomEvent.TrackPublished, syncTrackState);
    return () => {
      room.off(RoomEvent.TrackMuted, syncTrackState);
      room.off(RoomEvent.TrackUnmuted, syncTrackState);
      room.off(RoomEvent.TrackPublished, syncTrackState);
    };
  }, [room]);

  async function toggleTrack(targetIdentity: string, source: 'microphone' | 'camera', muted: boolean) {
    const key = `${targetIdentity}:${source}`;
    setPending(key);
    try {
      const response = await fetch('/api/moderation/mute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomName, hostCredential, targetIdentity, source, muted }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (typeof result.muted !== 'boolean') {
        throw new Error('Server tidak mengembalikan status perangkat terbaru.');
      }
      setMutedStates((current) => ({ ...current, [key]: result.muted }));
      setNotice(`${source === 'microphone' ? 'Mikrofon' : 'Kamera'} peserta berhasil ${muted ? 'dimatikan' : 'diaktifkan'}.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Gagal mengatur peserta.');
    } finally {
      setPending('');
    }
  }

  return (
    <details className="absolute top-3 left-3 z-20">
      <summary className="btn btn-secondary cursor-pointer list-none text-xs">
        Kelola tamu ({participants.length})
      </summary>
      <div className="mt-2 max-h-[60vh] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-slate-700 bg-slate-900/95 p-3 shadow-xl">
        {participants.length === 0 ? (
          <p className="text-sm text-slate-300">Belum ada tamu di meeting.</p>
        ) : (
          <ul className="space-y-3">
            {participants.map((participant) => (
              <li key={participant.identity} className="border-b border-slate-700 pb-3 last:border-0 last:pb-0">
                <p className="mb-2 truncate text-sm font-medium">{participant.name || participant.identity}</p>
                <div className="flex gap-2">
                  {([
                    { source: 'microphone', track: Track.Source.Microphone, label: 'Mic' },
                    { source: 'camera', track: Track.Source.Camera, label: 'Kamera' },
                  ] as const).map((control) => {
                    const publication = participant.getTrackPublication(control.track);
                    const key = `${participant.identity}:${control.source}`;
                    const isMuted = mutedStates[key] ?? publication?.isMuted ?? false;
                    return (
                      <button
                        key={control.source}
                        className="btn btn-secondary flex-1 !px-2 !py-1.5 text-xs"
                        disabled={!publication || pending === key}
                        onClick={() => publication && toggleTrack(participant.identity, control.source, !isMuted)}
                      >
                        {!publication
                          ? `${control.label} belum aktif`
                          : pending === key
                            ? 'Memproses...'
                            : `${isMuted ? 'Aktifkan' : 'Matikan'} ${control.label}`}
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        )}
        {notice && <p className="mt-3 text-xs text-slate-300" role="status">{notice}</p>}
      </div>
    </details>
  );
}

function MeetingTools({ roomName, hostCredential, isHost }: { roomName: string; hostCredential: string; isHost: boolean }) {
  const room = useRoomContext();
  const [hand, setHand] = useState(false);
  const [chat, setChat] = useState('');
  const [recording, setRecording] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const fn = (payload: Uint8Array, participant: { name?: string } | undefined) => {
      try {
        const msg = JSON.parse(new TextDecoder().decode(payload));
        if (msg.type === 'chat') setNotice(`${participant?.name || 'Peserta'}: ${msg.text}`);
        if (msg.type === 'hand') setNotice(`${participant?.name || 'Peserta'} ${msg.up ? 'mengangkat' : 'menurunkan'} tangan`);
      } catch {
        return;
      }
    };
    room.on(RoomEvent.DataReceived, fn);
    return () => {
      room.off(RoomEvent.DataReceived, fn);
    };
  }, [room]);

  async function send() {
    if (!chat.trim()) return;
    const data = new TextEncoder().encode(JSON.stringify({ type: 'chat', text: chat }));
    await room.localParticipant.publishData(data, { reliable: true });
    setNotice(`Anda: ${chat}`);
    setChat('');
  }

  async function toggleHand() {
    const next = !hand;
    setHand(next);
    await room.localParticipant.publishData(
      new TextEncoder().encode(JSON.stringify({ type: 'hand', up: next })),
      { reliable: true },
    );
  }

  async function record(action: 'start' | 'stop') {
    try {
      const response = await fetch(`/api/recording/${action}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomName }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setRecording(action === 'start');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Recording gagal');
    }
  }

  async function breakout() {
    const label = prompt('Nama breakout room:', 'Diskusi 1');
    if (!label) return;
    try {
      const response = await fetch('/api/meetings/breakout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomName, name: label }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      alert(`Breakout room dibuat: ${result.roomName}. Peserta dapat bergabung melalui kode tersebut.`);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Gagal membuat breakout room');
    }
  }

  async function shareMeeting() {
    const invite = new URL(`/meeting/${encodeURIComponent(roomName)}`, window.location.origin);
    invite.searchParams.set('name', 'Tamu');
    const message = 'Klik tautan ini untuk langsung bergabung ke meeting MeetPro.';
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Undangan meeting MeetPro', text: message, url: invite.toString() });
        return;
      }
      await navigator.clipboard.writeText(`${message}\n${invite.toString()}`);
      setNotice('Link meeting disalin. Peserta dapat mengubah nama sebelum masuk.');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      window.prompt('Salin link meeting ini untuk dibagikan:', invite.toString());
    }
  }

  return (
    <>
      {isHost && <HostControls roomName={roomName} hostCredential={hostCredential} />}
      <div className="absolute top-3 right-3 z-20 flex flex-wrap justify-end gap-2">
        <button className="btn btn-secondary text-xs" onClick={shareMeeting}>↗ Bagikan meeting</button>
        <button className="btn btn-secondary text-xs" onClick={toggleHand}>
          {hand ? '✋ Turunkan' : '✋ Raise hand'}
        </button>
        <button className="btn btn-secondary text-xs" onClick={() => record(recording ? 'stop' : 'start')}>
          {recording ? '■ Stop recording' : '● Record'}
        </button>
        <button className="btn btn-secondary text-xs" onClick={breakout}>▦ Breakout</button>
        <div className="flex gap-1">
          <input
            className="field !w-40 !py-2 text-xs"
            value={chat}
            onChange={(event) => setChat(event.target.value)}
            onKeyDown={(event) => event.key === 'Enter' && send()}
            placeholder="Kirim chat..."
          />
          <button className="btn !py-2 text-xs" onClick={send}>Kirim</button>
        </div>
        {notice && <div className="basis-full text-right text-xs text-slate-200">{notice}</div>}
      </div>
    </>
  );
}

export default function MeetingRoom({ roomName, name }: { roomName: string; name: string }) {
  const [displayName, setDisplayName] = useState(name);
  const [hostCredential, setHostCredential] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [accessReady, setAccessReady] = useState(false);
  const [token, setToken] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [accessWarning, setAccessWarning] = useState('');
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    try {
      setHostCredential(window.sessionStorage.getItem(`meetpro-host:${roomName}`) || '');
      setAccessReady(true);
    } catch {
      setAccessWarning('Akses host tidak tersedia di browser ini. Anda tetap dapat masuk sebagai tamu.');
      setAccessReady(true);
    }
  }, [roomName]);

  async function join() {
    const cleanName = displayName.trim().slice(0, 80);
    if (!cleanName) {
      setError('Masukkan nama sebelum masuk.');
      return;
    }
    setJoining(true);
    setError('');
    try {
      const response = await fetch('/api/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomName, name: cleanName, hostCredential: hostCredential || undefined }),
      });
      const result = await response.json();
      if (!response.ok) {
        const scheduledStart = result.scheduledAt
          ? new Date(result.scheduledAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
          : '';
        throw new Error(scheduledStart
          ? `Meeting belum dimulai. Anda bisa masuk mulai ${scheduledStart}.`
          : result.error);
      }
      setIsHost(Boolean(result.isHost));
      setToken(result.token);
      setUrl(result.serverUrl);
    } catch (joinError) {
      setError(joinError instanceof Error ? joinError.message : 'Tidak dapat bergabung ke meeting.');
    } finally {
      setJoining(false);
    }
  }

  if (token) {
    return (
      <div className="relative h-screen bg-[#080d18]">
        <LiveKitRoom
          serverUrl={url}
          token={token}
          connect
          video
          audio
          data-lk-theme="default"
          style={{ height: '100%' }}
          onDisconnected={() => location.href = '/'}
        >
          <MeetingTools roomName={roomName} hostCredential={hostCredential} isHost={isHost} />
          <VideoConference />
          <RoomAudioRenderer />
        </LiveKitRoom>
      </div>
    );
  }

  if (!accessReady) {
    return <div className="p-10 text-center">Menyiapkan meeting...</div>;
  }

  return (
    <main className="relative isolate grid min-h-screen place-items-center overflow-hidden bg-[#080d18] px-4 py-8 text-white">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-45"
        style={{
          backgroundImage: "url('/team-photo.png')",
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          backgroundSize: 'min(100vw, 900px) auto',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#080d18]/60 via-[#080d18]/55 to-blue-950/70"
      />
      <section className="relative z-10 w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900/85 p-6 shadow-2xl backdrop-blur-md">
        <h1 className="text-2xl font-bold">Siap bergabung?</h1>
        <p className="mt-2 text-sm text-slate-300">Periksa atau ganti nama Anda sebelum masuk ke meeting.</p>
        <label className="mt-6 block text-sm" htmlFor="meeting-display-name">Nama yang ditampilkan</label>
        <input
          id="meeting-display-name"
          className="field mt-2"
          maxLength={80}
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          onKeyDown={(event) => event.key === 'Enter' && join()}
          autoFocus
        />
        {accessWarning && <p className="mt-3 text-sm text-amber-300" role="status">{accessWarning}</p>}
        {error && <p className="mt-3 text-sm text-red-300" role="alert">{error}</p>}
        <button className="btn mt-5 w-full" onClick={join} disabled={joining}>
          {joining ? 'Menghubungkan...' : 'Masuk ke meeting'}
        </button>
        <a className="mt-4 block text-center text-sm text-blue-300 hover:text-blue-200" href="/">
          Kembali ke halaman utama
        </a>
      </section>
    </main>
  );
}
