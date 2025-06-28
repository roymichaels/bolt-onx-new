import nacl from 'tweetnacl';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toUint8Array(data: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(data, 'base64'));
  }
  const binary = atob(data);
  const arr = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    arr[i] = binary.charCodeAt(i);
  }
  return arr;
}

function toBase64(arr: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(arr).toString('base64');
  }
  let binary = '';
  arr.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

async function encryptWebCrypto(
  recipientPublicKey: Uint8Array,
  plaintext: string,
): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('WebCrypto not available');
  }

  const recipientKey = await crypto.subtle.importKey(
    'raw',
    recipientPublicKey,
    { name: 'X25519' },
    false,
    [],
  );

  const ephemeralKeyPair = await crypto.subtle.generateKey(
    { name: 'X25519' },
    true,
    ['deriveBits'],
  );

  const shared = await crypto.subtle.deriveBits(
    { name: 'X25519', public: recipientKey },
    ephemeralKeyPair.privateKey,
    256,
  );

  const aesKey = await crypto.subtle.importKey(
    'raw',
    new Uint8Array(shared),
    'AES-GCM',
    false,
    ['encrypt'],
  );

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    encoder.encode(plaintext),
  );

  const ephPub = new Uint8Array(
    await crypto.subtle.exportKey('raw', ephemeralKeyPair.publicKey),
  );

  const out = new Uint8Array(ephPub.length + iv.length + cipher.byteLength);
  out.set(ephPub, 0);
  out.set(iv, ephPub.length);
  out.set(new Uint8Array(cipher), ephPub.length + iv.length);
  return toBase64(out);
}

async function decryptWebCrypto(
  privateKey: Uint8Array,
  data: string,
): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('WebCrypto not available');
  }
  const bytes = toUint8Array(data);
  const pubLen = 32; // X25519
  const ivLen = 12;
  const ephPub = bytes.slice(0, pubLen);
  const iv = bytes.slice(pubLen, pubLen + ivLen);
  const cipher = bytes.slice(pubLen + ivLen);

  const myPriv = await crypto.subtle.importKey(
    'raw',
    privateKey,
    { name: 'X25519' },
    false,
    ['deriveBits'],
  );
  const theirPub = await crypto.subtle.importKey(
    'raw',
    ephPub,
    { name: 'X25519' },
    false,
    [],
  );
  const shared = await crypto.subtle.deriveBits(
    { name: 'X25519', public: theirPub },
    myPriv,
    256,
  );
  const aesKey = await crypto.subtle.importKey(
    'raw',
    new Uint8Array(shared),
    'AES-GCM',
    false,
    ['decrypt'],
  );

  const plainBuf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    cipher,
  );
  return decoder.decode(plainBuf);
}

export async function encrypt(
  recipientPublicKey: Uint8Array,
  plaintext: string,
): Promise<string> {
  if (nacl?.box) {
    const nonce = nacl.randomBytes(nacl.box.nonceLength);
    const eph = nacl.box.keyPair();
    const msg = encoder.encode(plaintext);
    const box = nacl.box(msg, nonce, recipientPublicKey, eph.secretKey);
    const out = new Uint8Array(
      eph.publicKey.length + nonce.length + box.length,
    );
    out.set(eph.publicKey, 0);
    out.set(nonce, eph.publicKey.length);
    out.set(box, eph.publicKey.length + nonce.length);
    return toBase64(out);
  }
  return encryptWebCrypto(recipientPublicKey, plaintext);
}

export async function decrypt(
  privateKey: Uint8Array,
  payload: string,
): Promise<string> {
  if (nacl?.box) {
    const data = toUint8Array(payload);
    const ephPub = data.slice(0, nacl.box.publicKeyLength);
    const nonce = data.slice(
      nacl.box.publicKeyLength,
      nacl.box.publicKeyLength + nacl.box.nonceLength,
    );
    const box = data.slice(nacl.box.publicKeyLength + nacl.box.nonceLength);
    const msg = nacl.box.open(box, nonce, ephPub, privateKey);
    if (!msg) throw new Error('Decryption failed');
    return decoder.decode(msg);
  }
  return decryptWebCrypto(privateKey, payload);
}
