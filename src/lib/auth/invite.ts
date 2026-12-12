import "server-only";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  scrypt,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

const SCRYPT_PREFIX = "scrypt";
const SCRYPT_KEY_LENGTH = 64;
const SHA256_HEX_REGEX = /^[a-f0-9]{64}$/i;
const CIPHER_PREFIX = "aes256gcm";
const CIPHER_IV_BYTES = 12;
const CIPHER_TAG_BYTES = 16;

export function normalizeInviteCode(raw: string): string {
  return raw.trim();
}

export function maskInviteCode(rawCode: string): string {
  const code = normalizeInviteCode(rawCode);
  if (code.length <= 4) {
    return "••••";
  }
  const parts = code.split("-").filter(Boolean);
  if (
    parts.length >= 3 &&
    (parts[0]?.length ?? 0) >= 2 &&
    (parts[parts.length - 1]?.length ?? 0) >= 2
  ) {
    return `${parts[0]}-••••-${parts[parts.length - 1]}`;
  }
  if (code.length >= 8) {
    return `${code.slice(0, 3)}••••${code.slice(-3)}`;
  }
  return `${code.slice(0, 2)}••••${code.slice(-1)}`;
}

function deriveInviteCipherKey(secretKeyMaterial: string): Buffer {
  return createHash("sha256")
    .update(`it-ojt:invite-code:v1:${secretKeyMaterial}`, "utf8")
    .digest();
}

export function encryptInviteCode(
  rawCode: string,
  secretKeyMaterial: string,
): string {
  const normalized = normalizeInviteCode(rawCode);
  const key = deriveInviteCipherKey(secretKeyMaterial);
  const iv = randomBytes(CIPHER_IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(normalized, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${CIPHER_PREFIX}$${iv.toString("hex")}$${tag.toString("hex")}$${encrypted.toString("hex")}`;
}

export function decryptInviteCode(
  payload: string | null | undefined,
  secretKeyMaterial: string,
): string | null {
  if (!payload) return null;
  const parts = payload.trim().split("$");
  if (parts.length !== 4 || parts[0] !== CIPHER_PREFIX) {
    return null;
  }
  const [, ivHex, tagHex, cipherHex] = parts;
  if (!ivHex || !tagHex || !cipherHex) {
    return null;
  }
  try {
    const iv = Buffer.from(ivHex, "hex");
    const tag = Buffer.from(tagHex, "hex");
    const ciphertext = Buffer.from(cipherHex, "hex");
    if (iv.length !== CIPHER_IV_BYTES || tag.length !== CIPHER_TAG_BYTES) {
      return null;
    }
    const key = deriveInviteCipherKey(secretKeyMaterial);
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");
    const normalized = normalizeInviteCode(plain);
    return normalized.length > 0 ? normalized : null;
  } catch {
    return null;
  }
}

export function hashInviteCode(rawCode: string): string {
  const normalized = normalizeInviteCode(rawCode);
  const saltHex = randomBytes(16).toString("hex");
  const derivedHex = scryptSync(
    normalized,
    saltHex,
    SCRYPT_KEY_LENGTH,
  ).toString("hex");
  return `${SCRYPT_PREFIX}$${saltHex}$${derivedHex}`;
}

export async function hashInviteCodeAsync(rawCode: string): Promise<string> {
  const normalized = normalizeInviteCode(rawCode);
  const saltHex = randomBytes(16).toString("hex");
  const derivedBuf = (await scryptAsync(
    normalized,
    saltHex,
    SCRYPT_KEY_LENGTH,
  )) as Buffer;
  return `${SCRYPT_PREFIX}$${saltHex}$${derivedBuf.toString("hex")}`;
}

function sha256Buffer(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

export function verifyPlaintextSecret(
  candidate: string,
  expected: string,
): boolean {
  const normalizedCandidate = normalizeInviteCode(candidate);
  const normalizedExpected = normalizeInviteCode(expected);
  if (!normalizedCandidate || !normalizedExpected) {
    return false;
  }
  return timingSafeEqual(
    sha256Buffer(normalizedCandidate),
    sha256Buffer(normalizedExpected),
  );
}

export function verifyInviteCode(
  rawCandidate: string,
  storedHash: string,
): boolean {
  const candidate = normalizeInviteCode(rawCandidate);
  const hash = storedHash.trim();
  if (!candidate || !hash) {
    return false;
  }

  if (hash.startsWith(`${SCRYPT_PREFIX}$`)) {
    const parts = hash.split("$");
    if (parts.length !== 3) {
      return false;
    }
    const [, saltHex, expectedHex] = parts;
    if (!saltHex || !expectedHex || expectedHex.length % 2 !== 0) {
      return false;
    }
    const expectedBuf = Buffer.from(expectedHex, "hex");
    if (expectedBuf.length !== SCRYPT_KEY_LENGTH) {
      return false;
    }
    const derivedBuf = scryptSync(candidate, saltHex, SCRYPT_KEY_LENGTH);
    return timingSafeEqual(derivedBuf, expectedBuf);
  }

  if (SHA256_HEX_REGEX.test(hash)) {
    const expectedBuf = Buffer.from(hash, "hex");
    const candidateBuf = sha256Buffer(candidate);
    return timingSafeEqual(candidateBuf, expectedBuf);
  }

  return false;
}

export async function verifyInviteCodeAsync(
  rawCandidate: string,
  storedHash: string,
): Promise<boolean> {
  const candidate = normalizeInviteCode(rawCandidate);
  const hash = storedHash.trim();
  if (!candidate || !hash) {
    return false;
  }

  if (hash.startsWith(`${SCRYPT_PREFIX}$`)) {
    const parts = hash.split("$");
    if (parts.length !== 3) {
      return false;
    }
    const [, saltHex, expectedHex] = parts;
    if (!saltHex || !expectedHex || expectedHex.length % 2 !== 0) {
      return false;
    }
    const expectedBuf = Buffer.from(expectedHex, "hex");
    if (expectedBuf.length !== SCRYPT_KEY_LENGTH) {
      return false;
    }
    const derivedBuf = (await scryptAsync(
      candidate,
      saltHex,
      SCRYPT_KEY_LENGTH,
    )) as Buffer;
    return timingSafeEqual(derivedBuf, expectedBuf);
  }

  if (SHA256_HEX_REGEX.test(hash)) {
    const expectedBuf = Buffer.from(hash, "hex");
    const candidateBuf = sha256Buffer(candidate);
    return timingSafeEqual(candidateBuf, expectedBuf);
  }

  return false;
}
