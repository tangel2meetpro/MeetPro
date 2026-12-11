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

    const supabase = getSupabaseAdmin();
    const { data: meeting, error: meetingError } = await supabase
      .from('meetings')
      .select('id,scheduled_at,status')
      .eq('room_name', room)
      .maybeSingle();

    if (meetingError) throw meetingError;
    if (meeting?.scheduled_at) {
      const startsAt = new Date(meeting.scheduled_at);
      if (Number.isNaN(startsAt.getTime())) throw new Error('Jadwal meeting tidak valid');
      if (startsAt.getTime() > Date.now()) {
        return NextResponse.json(
          { error: 'Meeting belum dimulai', scheduledAt: meeting.scheduled_at },
          { status: 403 },
        );
      }
    }

    const service = roomService();
    let rooms = await service.listRooms([room]);
    if (!rooms.length && meeting?.scheduled_at && meeting.status === 'scheduled') {
      try {
        await service.createRoom({ name: room, maxParticipants: 500, emptyTimeout: 24 * 60 * 60 });
      } catch (createError) {
        const existingRooms = await service.listRooms([room]);
        if (!existingRooms.length) throw createError;
      }
      rooms = await service.listRooms([room]);
    }
    if (!rooms.length) {
      return NextResponse.json({ error: 'Meeting tidak ditemukan atau sudah berakhir' }, { status: 404 });
    }

    if (meeting?.scheduled_at && meeting.status === 'scheduled') {
      const { error } = await supabase
        .from('meetings')
        .update({ status: 'active' })
        .eq('id', meeting.id)
        .eq('status', 'scheduled');
      if (error) throw error;
    }

    const participants = await service.listParticipants(room);
    if (participants.length >= 500) {
      return NextResponse.json({ error: 'Meeting sudah mencapai batas peserta' }, { status: 409 });
    }

    const identity = host?.hostIdentity
      ?? `${displayName.replace(/[^a-zA-Z0-9_-]/g, '-')}-${crypto.randomUUID().slice(0, 8)}`;
    const token = await createParticipantToken(room, identity, displayName);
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
