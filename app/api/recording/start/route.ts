import { NextRequest, NextResponse } from 'next/server';
import { EncodedFileOutput, S3Upload } from 'livekit-server-sdk';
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
      return NextResponse.json({ error: 'Meeting tidak ditemukan' }, { status: 404 });
    }

    const accessKey = process.env.LIVEKIT_EGRESS_S3_ACCESS_KEY;
    const secret = process.env.LIVEKIT_EGRESS_S3_SECRET;
    const bucket = process.env.LIVEKIT_EGRESS_S3_BUCKET;
    const region = process.env.LIVEKIT_EGRESS_S3_REGION;
    if (!accessKey || !secret || !bucket || !region) {
      throw new Error('Konfigurasi output S3 untuk recording belum lengkap.');
    }

    const output = await egressService().startRoomCompositeEgress(roomName, {
      file: new EncodedFileOutput({
        filepath: `meetpro/${roomName}-${Date.now()}.mp4`,
        output: {
          case: 's3',
          value: new S3Upload({ accessKey, secret, bucket, region }),
        },
      }),
    });
    const { error } = await supabase.from('recordings').insert({
      egress_id: output.egressId,
      meeting_id: meeting.id,
    });

    if (error) throw error;
    return NextResponse.json({ egressId: output.egressId });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Gagal memulai recording. Periksa konfigurasi Egress dan storage.',
      },
      { status: 500 },
    );
  }
}
