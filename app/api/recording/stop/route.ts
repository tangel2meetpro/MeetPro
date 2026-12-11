import { NextRequest, NextResponse } from 'next/server';
import { egressService } from '@/lib/livekit';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const { roomName } = await req.json();
    const supabase = getSupabaseAdmin();
    const { data: meeting, error: meetingError } = await supabase
      .from('meetings')
      .select('id')
      .eq('room_name', roomName)
      .maybeSingle();

    if (meetingError) throw meetingError;
    if (!meeting) {
      return NextResponse.json({ error: 'Tidak ada recording aktif' }, { status: 404 });
    }

    const { data: recording, error: recordingError } = await supabase
      .from('recordings')
      .select('id,egress_id')
      .eq('meeting_id', meeting.id)
      .eq('status', 'recording')
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (recordingError) throw recordingError;
    if (!recording) {
      return NextResponse.json({ error: 'Tidak ada recording aktif' }, { status: 404 });
    }

    await egressService().stopEgress(recording.egress_id);
    const { error } = await supabase
      .from('recordings')
      .update({ status: 'processing', stopped_at: new Date().toISOString() })
      .eq('id', recording.id);

    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Gagal menghentikan recording' },
      { status: 500 },
    );
  }
}
