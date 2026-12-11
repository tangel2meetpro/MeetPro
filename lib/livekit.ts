import { AccessToken, RoomServiceClient, EgressClient } from 'livekit-server-sdk';
const url = process.env.LIVEKIT_URL;
const key = process.env.LIVEKIT_API_KEY;
const secret = process.env.LIVEKIT_API_SECRET;
if (!url || !key || !secret) console.warn('LiveKit credentials are not configured.');
export function roomService() { if (!url || !key || !secret) throw new Error('LiveKit belum dikonfigurasi. Isi LIVEKIT_URL, LIVEKIT_API_KEY, dan LIVEKIT_API_SECRET.'); return new RoomServiceClient(url.replace('wss://','https://').replace('ws://','http://'), key, secret); }
export function egressService() { if (!url || !key || !secret) throw new Error('LiveKit belum dikonfigurasi.'); return new EgressClient(url.replace('wss://','https://').replace('ws://','http://'), key, secret); }
export async function createParticipantToken(roomName: string, identity: string, name: string, canPublish = true) {
  if (!key || !secret) throw new Error('LiveKit credentials missing');
  const token = new AccessToken(key, secret, { identity, name, ttl: '4h' });
  token.addGrant({ roomJoin: true, room: roomName, canPublish, canSubscribe: true, canPublishData: true });
  return token.toJwt();
}
