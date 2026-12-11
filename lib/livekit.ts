import { AccessToken, RoomServiceClient, EgressClient } from 'livekit-server-sdk';
import { createHmac, timingSafeEqual } from 'crypto';
const url = process.env.LIVEKIT_URL;
const key = process.env.LIVEKIT_API_KEY;
const secret = process.env.LIVEKIT_API_SECRET;
if (!url || !key || !secret) console.warn('LiveKit credentials are not configured.');

type HostCredential = {
  roomName: string;
  hostIdentity: string;
  expiresAt: number;
};

function signHostCredential(payload: string) {
  if (!secret) throw new Error('LiveKit credentials missing');
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function createHostCredential(roomName: string, hostIdentity: string, startsAt?: Date) {
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({
      roomName,
      hostIdentity,
      expiresAt: Math.max(
        now + 4 * 60 * 60,
        startsAt ? Math.floor(startsAt.getTime() / 1000) + 4 * 60 * 60 : 0,
      ),
    } satisfies HostCredential),
  ).toString('base64url');
  return `${payload}.${signHostCredential(payload)}`;
}

export function verifyHostCredential(value: string, roomName: string): HostCredential | null {
  if (!value || value.length > 2048) return null;
  const [payload, signature, ...extra] = value.split('.');
  if (!payload || !signature || extra.length > 0) return null;

  const expected = Buffer.from(signHostCredential(payload), 'base64url');
  const actual = Buffer.from(signature, 'base64url');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as HostCredential;
    if (
      decoded.roomName !== roomName ||
      typeof decoded.hostIdentity !== 'string' ||
      !decoded.hostIdentity ||
      typeof decoded.expiresAt !== 'number' ||
      decoded.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function roomService() { if (!url || !key || !secret) throw new Error('LiveKit belum dikonfigurasi. Isi LIVEKIT_URL, LIVEKIT_API_KEY, dan LIVEKIT_API_SECRET.'); return new RoomServiceClient(url.replace('wss://','https://').replace('ws://','http://'), key, secret); }
export function egressService() { if (!url || !key || !secret) throw new Error('LiveKit belum dikonfigurasi.'); return new EgressClient(url.replace('wss://','https://').replace('ws://','http://'), key, secret); }
export async function createParticipantToken(roomName: string, identity: string, name: string, canPublish = true) {
  if (!key || !secret) throw new Error('LiveKit credentials missing');
  const token = new AccessToken(key, secret, { identity, name, ttl: '4h' });
  token.addGrant({ roomJoin: true, room: roomName, canPublish, canSubscribe: true, canPublishData: true });
  return token.toJwt();
}
