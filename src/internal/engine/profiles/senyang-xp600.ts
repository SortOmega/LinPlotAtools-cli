import type { HardwareProfile } from '../../utils/types/protocol';
import { senyangXp600Protocol } from '../../parser/protocols/senyang-xp600';

export const senyangXp600Profile = {
  board        : {
    id   : 'senyang',
    name : 'SenYang',
  },
  head         : {
    id   : 'xp600',
    name : 'XP600',
  },
  protocolName : 'driver_SYA_v4.4',
  protocol     : senyangXp600Protocol,
} satisfies HardwareProfile;
