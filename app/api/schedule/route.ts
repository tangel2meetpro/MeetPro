import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { mapMeeting, type MeetingRow } from '@/lib/supabase-meetings';
import { hasValidAdminPassword } from '@/lib/admin-auth';

export async function POST(req: NextRequest) {
  if (!hasValidAdminPassword(req)) {
    return NextResponse.json({ error: 'Password admin salah atau belum diatur' }, { status: 401 });
  }

  try {
    const { title, hostName, scheduledAt } = await req.json();
    const date = new Date(scheduledAt);
    if (!title || !hostName || !scheduledAt || Number.isNaN(date.getTime()) || date <= new Date()) {
      return NextResponse.json(
        { error: 'Isi judul, nama host, dan waktu jadwal di masa depan.' },
        { status: 400 },
      );
    }

    const roomName = `meet-${randomBytes(5).toString('hex')}`;
    const { data, error } = await getSupabaseAdmin()
      .from('meetings')
      .insert({
        room_name: roomName,
        title: String(title).slice(0, 120),
        host_name: String(hostName).slice(0, 80),
        scheduled_at: date.toISOString(),
        status: 'scheduled',
        max_participants: 500,
        is_public: true,
      })
      .select('id,room_name,title,host_name,scheduled_at,status,max_participants,is_public,created_at')
      .single();

    if (error) throw error;
    return NextResponse.json({
      id: data.id,
      roomName: data.room_name,
      scheduledAt: data.scheduled_at,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Gagal menjadwalkan meeting' },
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from('meetings')
      .select('id,room_name,title,host_name,scheduled_at,status,max_participants,is_public,created_at')
      .not('scheduled_at', 'is', null)
      .order('scheduled_at', { ascending: true })
      .limit(100);

    if (error) throw error;
    return NextResponse.json(data.map((row) => mapMeeting(row as MeetingRow)));
  } catch {
    return NextResponse.json({ error: 'Database belum tersedia' }, { status: 503 });
  }
}
