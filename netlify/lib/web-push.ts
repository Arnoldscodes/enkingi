import {
  createCipheriv,
  createECDH,
  createPrivateKey,
  hkdfSync,
  randomBytes,
  sign,
} from "node:crypto";

/** Minimal Web Push sender: RFC 8291 message encryption and RFC 8292 (VAPID) sign-in. */
export interface Device {
  endpoint: string;
  p256dh: string;
  auth: string;
}

const b64 = (value: string | Buffer) => Buffer.from(value as string).toString("base64url");
const unb64 = (value: string) => Buffer.from(value, "base64url");
const hkdf = (salt: Buffer, key: Buffer, info: Buffer, length: number) =>
  Buffer.from(hkdfSync("sha256", key, salt, info, length));

export function encrypt(device: Device, message: string): Buffer {
  const theirKey = unb64(device.p256dh);
  const ecdh = createECDH("prime256v1");
  const ourKey = ecdh.generateKeys();
  const shared = ecdh.computeSecret(theirKey);
  const info = Buffer.concat([Buffer.from("WebPush: info\0"), theirKey, ourKey]);
  const ikm = hkdf(unb64(device.auth), shared, info, 32);
  const salt = randomBytes(16);
  const key = hkdf(salt, ikm, Buffer.from("Content-Encoding: aes128gcm\0"), 16);
  const nonce = hkdf(salt, ikm, Buffer.from("Content-Encoding: nonce\0"), 12);
  const cipher = createCipheriv("aes-128-gcm", key, nonce);
  const body = Buffer.concat([
    cipher.update(message, "utf8"),
    cipher.update(Buffer.from([2])),
    cipher.final(),
  ]);
  const recordSize = Buffer.alloc(4);
  recordSize.writeUInt32BE(4096);
  return Buffer.concat([
    salt,
    recordSize,
    Buffer.from([ourKey.length]),
    ourKey,
    body,
    cipher.getAuthTag(),
  ]);
}

export function vapidHeader(
  endpoint: string,
  publicKey: string,
  privateKey: string,
  subject: string,
): string {
  const point = unb64(publicKey);
  const key = createPrivateKey({
    format: "jwk",
    key: {
      kty: "EC",
      crv: "P-256",
      d: privateKey,
      x: b64(point.subarray(1, 33)),
      y: b64(point.subarray(33)),
    },
  });
  const claims = {
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: subject,
  };
  const unsigned = `${b64(JSON.stringify({ typ: "JWT", alg: "ES256" }))}.${b64(JSON.stringify(claims))}`;
  const signature = sign("sha256", Buffer.from(unsigned), { key, dsaEncoding: "ieee-p1363" });
  return `vapid t=${unsigned}.${b64(signature)}, k=${publicKey}`;
}

/** "gone" means the person removed the app or blocked notifications, so the device can be forgotten. */
export async function sendPush(
  device: Device,
  message: string,
  keys: { publicKey: string; privateKey: string; subject: string },
): Promise<"sent" | "gone" | "failed"> {
  try {
    const response = await fetch(device.endpoint, {
      method: "POST",
      headers: {
        authorization: vapidHeader(device.endpoint, keys.publicKey, keys.privateKey, keys.subject),
        "content-encoding": "aes128gcm",
        "content-type": "application/octet-stream",
        ttl: "86400",
        urgency: "high",
      },
      body: new Uint8Array(encrypt(device, message)),
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok) return "sent";
    if (response.status === 404 || response.status === 410) return "gone";
    console.error(
      "Push service refused a message:",
      response.status,
      (await response.text()).slice(0, 200),
    );
    return "failed";
  } catch (error) {
    console.error("Push service could not be reached", error);
    return "failed";
  }
}
