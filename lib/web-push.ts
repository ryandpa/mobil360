import crypto from "node:crypto";

type WebPushKeys = {
  p256dh: string;
  auth: string;
};

export type WebPushSubscription = {
  endpoint: string;
  keys: WebPushKeys;
};

type VapidEnv = {
  publicKey: Buffer;
  privateKey: Buffer;
  subject: string;
};

function base64UrlToBuffer(input: string): Buffer {
  const pad = "=".repeat((4 - (input.length % 4)) % 4);
  const base64 = (input + pad).replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(base64, "base64");
}

function bufferToBase64Url(buf: Buffer): string {
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function getVapidEnv(): VapidEnv | null {
  const publicKeyRaw = process.env.VAPID_PUBLIC_KEY;
  const privateKeyRaw = process.env.VAPID_PRIVATE_KEY;
  if (!publicKeyRaw || !privateKeyRaw) return null;
  const subject = process.env.VAPID_SUBJECT || "mailto:support@mobilhub.id";
  return {
    publicKey: base64UrlToBuffer(publicKeyRaw),
    privateKey: base64UrlToBuffer(privateKeyRaw),
    subject
  };
}

function buildVapidJwk(vapidPublicKey: Buffer, vapidPrivateKey: Buffer) {
  // VAPID public key should be the uncompressed P-256 point (65 bytes starting with 0x04).
  const pk = vapidPublicKey.length === 65 && vapidPublicKey[0] === 0x04 ? vapidPublicKey : null;
  if (!pk) throw new Error("Invalid VAPID public key (expected uncompressed P-256 point)");
  const x = pk.subarray(1, 33);
  const y = pk.subarray(33, 65);
  if (vapidPrivateKey.length !== 32) throw new Error("Invalid VAPID private key (expected 32 bytes)");

  return {
    kty: "EC",
    crv: "P-256",
    x: bufferToBase64Url(x),
    y: bufferToBase64Url(y),
    d: bufferToBase64Url(vapidPrivateKey)
  } as const;
}

function signJwtEs256(payload: Record<string, unknown>, jwk: ReturnType<typeof buildVapidJwk>) {
  const header = { typ: "JWT", alg: "ES256" };
  const headerB64 = bufferToBase64Url(Buffer.from(JSON.stringify(header)));
  const payloadB64 = bufferToBase64Url(Buffer.from(JSON.stringify(payload)));
  const data = Buffer.from(`${headerB64}.${payloadB64}`);

  const keyObject = crypto.createPrivateKey({ key: jwk, format: "jwk" });
  const signature = crypto.sign(undefined, data, { key: keyObject, dsaEncoding: "ieee-p1363" });
  const sigB64 = bufferToBase64Url(signature);
  return `${headerB64}.${payloadB64}.${sigB64}`;
}

function hkdf(ikm: Buffer, salt: Buffer, info: Buffer, length: number) {
  return Buffer.from(crypto.hkdfSync("sha256", ikm, salt, info, length));
}

function uint16be(n: number) {
  const b = Buffer.alloc(2);
  b.writeUInt16BE(n, 0);
  return b;
}

function buildContext(clientPublicKey: Buffer, serverPublicKey: Buffer) {
  return Buffer.concat([
    Buffer.from("P-256\0", "utf8"),
    uint16be(clientPublicKey.length),
    clientPublicKey,
    uint16be(serverPublicKey.length),
    serverPublicKey
  ]);
}

function encryptAes128Gcm(subscription: WebPushSubscription, payloadText: string, vapidPublicKey: Buffer) {
  const clientPublicKey = base64UrlToBuffer(subscription.keys.p256dh);
  const authSecret = base64UrlToBuffer(subscription.keys.auth);

  const ecdh = crypto.createECDH("prime256v1");
  ecdh.generateKeys();
  const serverPublicKey = ecdh.getPublicKey(undefined, "uncompressed");
  const sharedSecret = ecdh.computeSecret(clientPublicKey);

  const prk = hkdf(sharedSecret, authSecret, Buffer.from("Content-Encoding: auth\0", "utf8"), 32);
  const salt = crypto.randomBytes(16);
  const context = buildContext(clientPublicKey, serverPublicKey);

  const cekInfo = Buffer.concat([Buffer.from("Content-Encoding: aes128gcm\0", "utf8"), context]);
  const nonceInfo = Buffer.concat([Buffer.from("Content-Encoding: nonce\0", "utf8"), context]);

  const cek = hkdf(prk, salt, cekInfo, 16);
  const nonce = hkdf(prk, salt, nonceInfo, 12);

  const padLen = Buffer.alloc(2); // 0 padding length
  const plaintext = Buffer.concat([padLen, Buffer.from(payloadText, "utf8")]);
  const cipher = crypto.createCipheriv("aes-128-gcm", cek, nonce);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  const body = Buffer.concat([ciphertext, tag]);

  const cryptoKeyHeader = [
    `dh=${bufferToBase64Url(serverPublicKey)}`,
    `p256ecdsa=${bufferToBase64Url(vapidPublicKey)}`
  ].join(";");

  return {
    body,
    saltB64: bufferToBase64Url(salt),
    cryptoKeyHeader
  };
}

export async function sendWebPush(
  subscription: WebPushSubscription,
  payload: { title: string; body: string; url: string },
  opts?: { ttlSeconds?: number }
) {
  const vapid = getVapidEnv();
  if (!vapid) return { ok: false as const, status: 0, error: "Missing VAPID keys" };

  const aud = new URL(subscription.endpoint).origin;
  const jwt = signJwtEs256(
    {
      aud,
      exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
      sub: vapid.subject
    },
    buildVapidJwk(vapid.publicKey, vapid.privateKey)
  );

  const encrypted = encryptAes128Gcm(subscription, JSON.stringify(payload), vapid.publicKey);

  const res = await fetch(subscription.endpoint, {
    method: "POST",
    headers: {
      TTL: String(opts?.ttlSeconds ?? 60),
      "Content-Type": "application/octet-stream",
      "Content-Encoding": "aes128gcm",
      Encryption: `salt=${encrypted.saltB64}`,
      "Crypto-Key": encrypted.cryptoKeyHeader,
      Authorization: `vapid t=${jwt}, k=${bufferToBase64Url(vapid.publicKey)}`
    },
    body: encrypted.body
  });

  if (res.ok) return { ok: true as const, status: res.status };
  const text = await res.text().catch(() => "");
  return { ok: false as const, status: res.status, error: text || res.statusText };
}
