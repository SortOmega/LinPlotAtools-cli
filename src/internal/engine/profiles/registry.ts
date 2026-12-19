import { ProtocolError } from '../../utils/errors/protocol-error';
import type { HardwareProfile } from '../../utils/types/protocol';
import { senyangXp600Profile } from './senyang-xp600';

export const HARDWARE_PROFILES: readonly HardwareProfile[] = [senyangXp600Profile];

export function resolveHardwareProfile(boardId: string, headId: string): HardwareProfile {
  const board = boardId.trim().toLowerCase();
  const head = headId.trim().toLowerCase();
  const profile = HARDWARE_PROFILES.find(
    (candidate) => candidate.board.id === board && candidate.head.id === head,
  );

  if (!profile) {
    const supported = HARDWARE_PROFILES.map(
      (candidate) => `${candidate.board.id}/${candidate.head.id}`,
    ).join(', ');
    throw new ProtocolError(
      `Unsupported board/head combination "${board}/${head}". Supported combinations: ${supported}`,
    );
  }

  return profile;
}

export function listHardwareProfiles(): Array<Record<string, unknown>> {
  return HARDWARE_PROFILES.map((profile) => ({
    board    : profile.board,
    head     : profile.head,
    protocol : profile.protocolName,
  }));
}
