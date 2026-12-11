import "server-only";
import {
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

export function normalizeInviteCode(raw: string): string {
  return raw.trim();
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
