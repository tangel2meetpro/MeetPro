import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';

const projectUrl = 'https://ibosyjqddjtgivhadnwl.supabase.co';
const envPath = join(process.cwd(), '.env');

async function promptSecret(label) {
  const { stdin, stdout } = process;

  if (!stdin.isTTY || !stdout.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('Run this command in an interactive terminal.');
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
          reject(new Error('Key entry cancelled.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          cleanup();
          resolve(value);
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
  const line = `${name}="${value}"`;
  const pattern = new RegExp(`^${name}=.*$`, 'm');
  return pattern.test(contents)
    ? contents.replace(pattern, line)
    : `${contents.trimEnd()}\n${line}\n`;
}

function removeEnvValue(contents, name) {
  return contents.replace(new RegExp(`^${name}=.*(?:\\r?\\n|$)`, 'm'), '');
}

async function main() {
  const gitignore = await readFile(join(process.cwd(), '.gitignore'), 'utf8');
  if (!gitignore.split(/\r?\n/).some((line) => line.trim() === '.env')) {
    throw new Error('.env must be ignored by Git before saving the Supabase key.');
  }

  let contents = await readFile(envPath, 'utf8');
  const key = await promptSecret('Supabase secret/service_role key (input hidden): ');
  const confirmation = await promptSecret('Confirm key (input hidden): ');
  const normalizedKey = key.trim();
  const normalizedConfirmation = confirmation.trim();

  const isSecretKey = normalizedKey.startsWith('sb_secret_') && normalizedKey.length >= 30;
  const isLegacyServiceRoleKey =
    normalizedKey.startsWith('eyJ') && normalizedKey.split('.').length === 3;
  if (!isSecretKey && !isLegacyServiceRoleKey) {
    throw new Error(
      'Key tidak valid atau terpotong. Salin seluruh secret key (sb_secret_...) atau service_role key lama.',
    );
  }
  if (normalizedKey !== normalizedConfirmation) {
    throw new Error('Keys do not match.');
  }

  contents = removeEnvValue(contents, 'DATABASE_URL');
  contents = removeEnvValue(contents, 'DIRECT_URL');
  contents = setEnvValue(contents, 'SUPABASE_URL', projectUrl);
  contents = setEnvValue(contents, 'SUPABASE_SECRET_KEY', normalizedKey);
  await writeFile(envPath, contents, 'utf8');
  console.log('Configured Supabase API access in .env. Key was not displayed.');
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
