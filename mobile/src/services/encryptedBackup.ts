import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { Buffer } from 'buffer';
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync, getRandomBytesAsync } from 'expo-crypto';

const FORMAT = 'vinnoli.encrypted-backup.v1';
const ROUNDS = 600_000;
export const MAX_BACKUP_BYTES = 24 * 1024 * 1024;
const aad = Buffer.from(FORMAT);

const encode = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64');
const decode = (base64: string) => new Uint8Array(Buffer.from(base64, 'base64'));

async function deriveKey(passphrase: string, salt: Uint8Array) {
  const password = new Uint8Array(Buffer.from(passphrase, 'utf8'));
  try {
    const raw = await pbkdf2Async(sha256, password, salt, { c: ROUNDS, dkLen: 32 });
    try {
      return await AESEncryptionKey.import(raw);
    } finally {
      raw.fill(0);
    }
  } finally {
    password.fill(0);
  }
}

export async function encryptBackup(json: string, passphrase: string) {
  if (Array.from(passphrase).length < 12 || !passphrase.trim()) throw new Error('Passphrase is too short');
  const salt = await getRandomBytesAsync(16);
  const key = await deriveKey(passphrase, salt);
  const sealed = await aesEncryptAsync(new Uint8Array(Buffer.from(json)), key, { additionalData: new Uint8Array(aad) });
  const envelope = JSON.stringify({ format: FORMAT, salt: encode(salt), data: await sealed.combined('base64') });
  if (envelope.length > MAX_BACKUP_BYTES) throw new Error('Backup is too large');
  return envelope;
}

export async function decryptBackup(envelope: string, passphrase: string) {
  if (envelope.length > MAX_BACKUP_BYTES) throw new Error('Backup is too large');
  const parsed: unknown = JSON.parse(envelope);
  const file = parsed as { format?: unknown; salt?: unknown; data?: unknown } | null;
  if (!file || file.format !== FORMAT || typeof file.salt !== 'string' || typeof file.data !== 'string' ||
    !/^[A-Za-z0-9+/]{22}==$/.test(file.salt) || !/^[A-Za-z0-9+/]+={0,2}$/.test(file.data)) {
    throw new Error('Invalid encrypted backup');
  }
  const combined = decode(file.data);
  if (combined.byteLength < 29) throw new Error('Invalid encrypted backup');
  const key = await deriveKey(passphrase, decode(file.salt));
  const sealed = AESSealedData.fromCombined(combined, { ivLength: 12, tagLength: 16 });
  const plaintext = await aesDecryptAsync(sealed, key, { additionalData: new Uint8Array(aad) });
  return Buffer.from(plaintext).toString('utf8');
}
