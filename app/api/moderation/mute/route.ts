import { NextRequest, NextResponse } from 'next/server';
import { TrackSource } from 'livekit-server-sdk';
import { roomService, verifyHostCredential } from '@/lib/livekit';

export async function POST(req: NextRequest) {
  try {
    const { roomName, hostCredential, targetIdentity, source, muted } = await req.json();
    const room = String(roomName || '').trim();
    const target = String(targetIdentity || '').trim();
    const normalizedSource = source === 'microphone' || source === TrackSource.MICROPHONE
      ? 'microphone'
      : source === 'camera' || source === TrackSource.CAMERA
        ? 'camera'
        : null;
    const muteState = typeof muted === 'boolean'
      ? muted
      : muted === 'true'
        ? true
        : muted === 'false'
          ? false
          : null;

    if (!room) {
      return NextResponse.json({ error: 'Nama ruang meeting tidak terkirim' }, { status: 400 });
    }
    if (!target) {
      return NextResponse.json({ error: 'Peserta yang akan diatur tidak terkirim' }, { status: 400 });
    }
    if (!normalizedSource) {
      return NextResponse.json({ error: 'Jenis perangkat tidak valid' }, { status: 400 });
    }
    if (muteState === null) {
      return NextResponse.json({ error: 'Status mute tidak valid' }, { status: 400 });
    }

    const host = typeof hostCredential === 'string'
      ? verifyHostCredential(hostCredential, room)
      : null;
    if (!host) {
      return NextResponse.json({ error: 'Hanya host meeting yang dapat mengatur peserta' }, { status: 403 });
    }
    if (target === host.hostIdentity) {
      return NextResponse.json({ error: 'Host tidak dapat mengatur dirinya sendiri dari panel ini' }, { status: 400 });
    }

    const service = roomService();
    const participants = await service.listParticipants(room);
    const participant = participants.find((item) => item.identity === target);
    if (!participant) {
      return NextResponse.json({ error: 'Peserta tidak ditemukan di meeting ini' }, { status: 404 });
    }

    const trackSource = normalizedSource === 'microphone' ? TrackSource.MICROPHONE : TrackSource.CAMERA;
    const track = participant.tracks.find((item) => item.source === trackSource);
    if (!track) {
      return NextResponse.json({ error: 'Peserta belum mengaktifkan perangkat ini' }, { status: 409 });
    }

    const updatedTrack = await service.mutePublishedTrack(room, target, track.sid, muteState);
    return NextResponse.json({ success: true, muted: updatedTrack.muted });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Gagal mengatur peserta' },
      { status: 500 },
    );
  }
}
