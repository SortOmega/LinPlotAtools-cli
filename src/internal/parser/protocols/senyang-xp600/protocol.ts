export const SAVE_FRAME_LEN = 64;

export const SAVE_OFFSETS = {
  customizable : [0x20, 0x24, 0x25, 0x26, 0x27] as const,
  soft         : 0x30,
  direction    : 0x38,
  speed        : 0x39,
} as const;
