import { ProtocolError } from '../utils/classes/protocol-error';

export function parseHex(raw: string): Uint8Array {
  const clean = raw.replace(/\s+/g, '');
  if (clean.length === 0 || clean.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(clean)) {
    throw new ProtocolError('Invalid hexadecimal payload (must be even-length hex digits)');
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function formatHex(buf: Uint8Array, spaced = true): string {
  const parts = Array.from(buf, (b) => b.toString(16).padStart(2, '0'));
  return spaced ? parts.join(' ') : parts.join('');
}
