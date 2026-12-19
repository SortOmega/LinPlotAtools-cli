import type { ByteDiff } from '../utils/types/protocol';

export function diffFrames(before: Uint8Array, after: Uint8Array): ByteDiff[] {
  const len = Math.min(before.length, after.length);
  const changes: ByteDiff[] = [];
  for (let i = 0; i < len; i++) {
    if (before[i] !== after[i]) {
      changes.push({
        offset    : i,
        hexOffset : `0x${i.toString(16).padStart(2, '0')}`,
        before    : before[i]!,
        after     : after[i]!,
      });
    }
  }
  return changes;
}
