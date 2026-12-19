export const DEFAULT_PLOTTER_HOST = '196.12.0.25';
export const DEFAULT_PLOTTER_PORT = 4000;
export const DEFAULT_WEB_HOST = '127.0.0.1';
export const DEFAULT_WEB_PORT = 8080;

export const SAVE_FRAME_LEN = 64;
export const ACK_FRAME_LEN = 16;

export const SAVE_OFFSETS = {
  customizable: [0x20, 0x24, 0x25, 0x26, 0x27] as const,
  soft: 0x30,
  direction: 0x38,
  speed: 0x39,
} as const;
