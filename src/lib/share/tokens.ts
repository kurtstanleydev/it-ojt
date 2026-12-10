import "server-only";
import { createHash, randomBytes } from "node:crypto";

export interface GeneratedShareToken {
  plaintextToken: string;
  tokenHash: string;
}

export function hashShareToken(plaintextToken: string): string {
  return createHash("sha256")
    .update(plaintextToken.trim(), "utf8")
    .digest("hex");
}

export function generateShareToken(): GeneratedShareToken {
  // 24 random bytes -> 32 URL-safe base64url characters (192 bits of entropy)
  const plaintextToken = randomBytes(24).toString("base64url");
  return {
    plaintextToken,
    tokenHash: hashShareToken(plaintextToken),
  };
}
