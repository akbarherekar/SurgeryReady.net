// COPIED from src/App.jsx:968-1003 (access-code helpers, minus code
// generation — only the patient app generates codes).
// Source of truth is the patient app — keep in sync.

// Crockford-style alphabet: no 0/O, 1/I/L, or U. 12 chars ≈ 58.9 bits of entropy.
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
const CODE_LENGTH = 12;

export function normalizeCode(input) {
  let s = (input || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (s.startsWith("SR")) s = s.slice(2);
  return s;
}

export function isValidCodeFormat(input) {
  const s = normalizeCode(input);
  return s.length === CODE_LENGTH && [...s].every(c => CODE_ALPHABET.includes(c));
}

export async function hashCode(code) {
  // Plaintext code never leaves the browser — only this hash is sent to the
  // server. crypto.subtle requires a secure context (https or localhost).
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalizeCode(code)));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}
