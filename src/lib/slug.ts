import crypto from "crypto";

const ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";

export function generateReportSlug(length = 8): string {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ALPHABET[(bytes[i] ?? 0) % ALPHABET.length];
  }
  return out;
}
