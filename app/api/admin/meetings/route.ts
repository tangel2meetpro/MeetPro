import { NextRequest, NextResponse } from 'next/server';
import { roomService } from '@/lib/livekit';
import { getSupabaseAdmin } from '@/lib/supabase';
import { mapMeetingWithCounts, type MeetingWithCounts } from '@/lib/supabase-meetings';

const meetingSelect =
  'id,room_name,title,host_name,scheduled_at,status,max_participants,is_public,created_at,participants(count),recordings(count)';

function isAdmin(req: NextRequest) {
  const expected = process.env.ADMIN_PASSWORD;
  return Boolean(expected && req.headers.get('x-admin-password') === expected);
}

function unauthorized() {
  return NextResponse.json({ error: 'Password admin salah atau belum diatur' }, { status: 401 });
}

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return unauthorized();
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('meetings')
      .select(meetingSelect)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) throw error;
    const participantNames = new Map<string, string[]>();
    const seenNames = new Map<string, Set<string>>();
    const meetingIds = data.map((meeting) => meeting.id);
    const pageSize = 1000;
    let offset = 0;

    while (meetingIds.length > 0) {
      const { data: participants, error: participantsError } = await supabase
        .from('participants')
        .select('id,meeting_id,display_name,joined_at')
        .in('meeting_id', meetingIds)
        .order('joined_at', { ascending: true })
        .order('id', { ascending: true })
        .range(offset, offset + pageSize - 1);

      if (participantsError) throw participantsError;
      for (const participant of participants) {
        const name = participant.display_name.trim();
        if (!name) continue;

        const names = participantNames.get(participant.meeting_id) ?? [];
        const seen = seenNames.get(participant.meeting_id) ?? new Set<string>();
        const normalizedName = name.toLocaleLowerCase();
        if (!seen.has(normalizedName)) {
          names.push(name);
          seen.add(normalizedName);
          participantNames.set(participant.meeting_id, names);
          seenNames.set(participant.meeting_id, seen);
        }
      }

      if (participants.length < pageSize) break;
      offset += pageSize;
    }

    return NextResponse.json(data.map((row) => ({
      ...mapMeetingWithCounts(row as MeetingWithCounts),
      participantNames: participantNames.get(row.id) ?? [],
    })));
  } catch {
    return NextResponse.json({ error: 'Database belum dikonfigurasi' }, { status: 503 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdmin(req)) return unauthorized();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Permintaan penghapusan tidak valid' }, { status: 400 });
  }

  const id =
    typeof body === 'object' && body !== null && 'id' in body && typeof body.id === 'string'
      ? body.id.trim()
      : '';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: 'ID meeting tidak valid' }, { status: 400 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: meeting, error: lookupError } = await supabase
      .from('meetings')
      .select('id,room_name')
      .eq('id', id)
      .maybeSingle();

    if (lookupError) throw lookupError;
    if (!meeting) {
      return NextResponse.json({ error: 'Meeting tidak ditemukan' }, { status: 404 });
    }

    try {
      const livekit = roomService();
      const rooms = await livekit.listRooms([meeting.room_name]);
      if (rooms.some((room) => room.name === meeting.room_name)) {
        await livekit.deleteRoom(meeting.room_name);
      }
    } catch (error) {
      console.error('Failed to close LiveKit room during admin deletion', error);
      return NextResponse.json(
        { error: 'Ruang LiveKit gagal ditutup. Data meeting belum dihapus.' },
        { status: 502 },
      );
    }

    const { data: deleted, error: deleteError } = await supabase
      .from('meetings')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();

    if (deleteError) {
      console.error('Failed to delete meeting record after closing LiveKit room', deleteError);
      return NextResponse.json(
        { error: 'Ruang meeting sudah ditutup, tetapi datanya gagal dihapus. Muat ulang lalu coba lagi.' },
        { status: 500 },
      );
    }
    if (!deleted) {
      return NextResponse.json({ error: 'Meeting tidak ditemukan' }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id: deleted.id });
  } catch (error) {
    console.error('Failed to delete admin meeting', error);
    return NextResponse.json({ error: 'Database gagal menghapus meeting' }, { status: 503 });
  }
}
