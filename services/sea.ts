import nacl from 'tweetnacl';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

async function deriveKey(secret: string): Promise<Uint8Array> {
  if (globalThis.crypto?.subtle) {
    const data = encoder.encode(secret);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return new Uint8Array(hash).slice(0, 32);
  }
  const hash = nacl.hash(encoder.encode(secret));
  return hash.slice(0, 32);
}

export async function encrypt(
  data: string,
  secret: string,
): Promise<string> {
  const key = await deriveKey(secret);
  const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
  const msg = encoder.encode(data);
  const box = nacl.secretbox(msg, nonce, key);
  const out = new Uint8Array(nonce.length + box.length);
  out.set(nonce, 0);
  out.set(box, nonce.length);
  return Buffer.from(out).toString('base64');
}

export async function decrypt(
  payload: string,
  secret: string,
): Promise<string> {
  const buf = Buffer.from(payload, 'base64');
  const nonce = buf.slice(0, nacl.secretbox.nonceLength);
  const box = buf.slice(nacl.secretbox.nonceLength);
  const key = await deriveKey(secret);
  const msg = nacl.secretbox.open(box, nonce, key);
  if (!msg) throw new Error('Decryption failed');
  return decoder.decode(msg);
}
