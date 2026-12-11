import { readFile, writeFile } from 'node:fs/promises';
import { RoomServiceClient } from 'livekit-server-sdk';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import process from 'node:process';

const envPath = join(process.cwd(), '.env');

async function promptVisible(label) {
  const readline = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await readline.question(label)).trim();
  } finally {
    readline.close();
  }
}

async function promptHidden(label) {
  const { stdin, stdout } = process;

  if (!stdin.isTTY || !stdout.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('Jalankan perintah ini dari terminal interaktif.');
  }

  return new Promise((resolve, reject) => {
    let value = '';
    const cleanup = () => {
      stdin.off('data', onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
    };
    const onData = (chunk) => {
      for (const character of chunk.toString('utf8')) {
        if (character === '\u0003') {
          cleanup();
          reject(new Error('Konfigurasi dibatalkan.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          cleanup();
          resolve(value.trim());
          return;
        }
        if (character === '\u007f' || character === '\b') {
          value = value.slice(0, -1);
        } else {
          value += character;
        }
      }
    };

    stdout.write(label);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on('data', onData);
  });
}

function setEnvValue(contents, name, value) {
  const line = `${name}=${JSON.stringify(value)}`;
  const pattern = new RegExp(`^${name}=.*$`, 'm');
  return pattern.test(contents)
    ? contents.replace(pattern, line)
    : `${contents.trimEnd()}\n${line}\n`;
}

async function main() {
  const gitignore = await readFile(join(process.cwd(), '.gitignore'), 'utf8');
  if (!gitignore.split(/\r?\n/).some((line) => line.trim() === '.env')) {
    throw new Error('.env harus diabaikan oleh Git sebelum menyimpan kredensial.');
  }

  const url = await promptVisible('LiveKit WebSocket URL (wss://...): ');
  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error('URL LiveKit tidak valid.');
  }
  if (!['wss:', 'ws:'].includes(parsedUrl.protocol) || !parsedUrl.hostname) {
    throw new Error('Gunakan URL LiveKit yang dimulai dengan wss:// (atau ws:// untuk server lokal).');
  }

  const apiKey = await promptHidden('LiveKit API key: ');
  const apiSecret = await promptHidden('LiveKit API secret: ');
  const confirmation = await promptHidden('Konfirmasi API secret: ');
  if (!apiKey || !apiSecret) {
    throw new Error('URL, API key, dan API secret wajib diisi.');
  }
  if (apiSecret !== confirmation) {
    throw new Error('API secret dan konfirmasi tidak sama.');
  }

  const serverUrl = url.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:').replace(/\/+$/, '');
  try {
    await new RoomServiceClient(serverUrl, apiKey, apiSecret).listRooms();
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Kesalahan tidak diketahui';
    throw new Error(
      `LiveKit menolak kredensial (${detail}). Pastikan API key dan secret berasal dari project yang sama.`,
    );
  }

  let contents = await readFile(envPath, 'utf8');
  contents = setEnvValue(contents, 'LIVEKIT_URL', url.replace(/\/+$/, ''));
  contents = setEnvValue(contents, 'LIVEKIT_API_KEY', apiKey);
  contents = setEnvValue(contents, 'LIVEKIT_API_SECRET', apiSecret);
  await writeFile(envPath, contents, 'utf8');
  console.log('LiveKit berhasil dikonfigurasi di .env. Kredensial tidak ditampilkan.');
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
