import { NextRequest, NextResponse } from 'next/server';
import { createParticipantToken, roomService, verifyHostCredential } from '@/lib/livekit';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const { roomName, name, hostCredential } = await req.json();
    const room = String(roomName || '').trim();
    const displayName = String(name || 'Guest').trim().slice(0, 80) || 'Guest';
    if (!room) {
      return NextResponse.json({ error: 'Room wajib diisi' }, { status: 400 });
    }

    const host = typeof hostCredential === 'string'
      ? verifyHostCredential(hostCredential, room)
      : null;
    if (hostCredential && !host) {
      return NextResponse.json({ error: 'Akses host tidak valid atau sudah kedaluwarsa' }, { status: 403 });
    }

    const rooms = await roomService().listRooms([room]);
    if (!rooms.length) {
      return NextResponse.json({ error: 'Meeting tidak ditemukan atau sudah berakhir' }, { status: 404 });
    }

    const participants = await roomService().listParticipants(room);
    if (participants.length >= 500) {
      return NextResponse.json({ error: 'Meeting sudah mencapai batas peserta' }, { status: 409 });
    }

    const identity = host?.hostIdentity
      ?? `${displayName.replace(/[^a-zA-Z0-9_-]/g, '-')}-${crypto.randomUUID().slice(0, 8)}`;
    const token = await createParticipantToken(room, identity, displayName);
    const supabase = getSupabaseAdmin();
    const { data: meeting, error: meetingError } = await supabase
      .from('meetings')
      .select('id')
      .eq('room_name', room)
      .maybeSingle();

    if (meetingError) throw meetingError;
    if (meeting) {
      const { error } = await supabase.from('participants').insert({
        identity,
        display_name: displayName,
        meeting_id: meeting.id,
        role: host ? 'host' : 'participant',
      });

      if (error) throw error;
    }

    return NextResponse.json({ token, serverUrl: process.env.LIVEKIT_URL, identity, isHost: Boolean(host) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Gagal membuat token' },
      { status: 500 },
    );
  }
}
