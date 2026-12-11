import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { mapMeetingWithCounts, type MeetingWithCounts } from '@/lib/supabase-meetings';

const meetingSelect =
  'id,room_name,title,host_name,scheduled_at,status,max_participants,is_public,created_at,participants(count),recordings(count)';

export async function GET(req: NextRequest) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || req.headers.get('x-admin-password') !== expected) {
    return NextResponse.json({ error: 'Password admin salah atau belum diatur' }, { status: 401 });
  }

  try {
    const { data, error } = await getSupabaseAdmin()
      .from('meetings')
      .select(meetingSelect)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) throw error;
    return NextResponse.json(data.map((row) => mapMeetingWithCounts(row as MeetingWithCounts)));
  } catch {
    return NextResponse.json({ error: 'Database belum dikonfigurasi' }, { status: 503 });
  }
}
