import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { roomService } from '@/lib/livekit';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const { roomName, name } = await req.json();
    const supabase = getSupabaseAdmin();
    const { data: parent, error: parentError } = await supabase
      .from('meetings')
      .select('id')
      .eq('room_name', roomName)
      .maybeSingle();

    if (parentError) throw parentError;
    if (!parent) {
      return NextResponse.json({ error: 'Meeting utama tidak ditemukan' }, { status: 404 });
    }

    const childRoomName = `${roomName}-br-${randomBytes(3).toString('hex')}`;
    await roomService().createRoom({ name: childRoomName, maxParticipants: 100 });

    const { error } = await supabase.from('breakout_rooms').insert({
      name: String(name || 'Diskusi').slice(0, 80),
      room_name: childRoomName,
      meeting_id: parent.id,
    });

    if (error) throw error;
    return NextResponse.json({ roomName: childRoomName });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Gagal membuat breakout room' },
      { status: 500 },
    );
  }
}
