import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createHostCredential, roomService } from '@/lib/livekit';
import { getSupabaseAdmin } from '@/lib/supabase';
import { mapMeetingWithCounts, type MeetingWithCounts } from '@/lib/supabase-meetings';
import { hasValidAdminPassword } from '@/lib/admin-auth';

const meetingSelect =
  'id,room_name,title,host_name,scheduled_at,status,max_participants,is_public,created_at,participants(count),recordings(count)';

export async function POST(req: NextRequest) {
  if (!hasValidAdminPassword(req)) {
    return NextResponse.json({ error: 'Password admin salah atau belum diatur' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const hostName = String(body.hostName || '').trim().slice(0, 80);
    const title = String(body.title || 'Meeting').trim().slice(0, 120);
    let scheduledAt: Date | null = null;
    if (!hostName) {
      return NextResponse.json({ error: 'Nama host wajib diisi' }, { status: 400 });
    }
    if (body.scheduledAt) {
      const selectedTime = new Date(body.scheduledAt);
      if (Number.isNaN(selectedTime.getTime()) || selectedTime <= new Date()) {
        return NextResponse.json({ error: 'Tanggal dan jam mulai harus berada di masa depan.' }, { status: 400 });
      }
      scheduledAt = selectedTime;
    }

    const roomName = `meet-${randomBytes(5).toString('hex')}`;
    const hostIdentity = `host-${randomBytes(8).toString('hex')}`;
    const hostCredential = createHostCredential(roomName, hostIdentity, scheduledAt ?? undefined);
    if (!scheduledAt) {
      await roomService().createRoom({ name: roomName, maxParticipants: 500, emptyTimeout: 600 });
    }

    const { data, error } = await getSupabaseAdmin()
      .from('meetings')
      .insert({
        room_name: roomName,
        title,
        host_name: hostName,
        scheduled_at: scheduledAt?.toISOString() ?? null,
        status: scheduledAt ? 'scheduled' : 'created',
        max_participants: 500,
        is_public: true,
      })
      .select('id')
      .single();

    if (error) throw error;
    return NextResponse.json({ id: data.id, roomName, hostCredential });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Tidak dapat membuat meeting' },
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('meetings')
      .select(meetingSelect)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) throw error;
    return NextResponse.json(data.map((row) => mapMeetingWithCounts(row as MeetingWithCounts)));
  } catch {
    return NextResponse.json({ error: 'Database belum tersedia' }, { status: 503 });
  }
}
