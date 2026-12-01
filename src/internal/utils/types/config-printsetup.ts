export enum DirectionByte {
  OneWay = 0x0a,
  Bidi = 0x0b,
}

export enum SoftByte {
  Close = 0x0b,
  Open = 0x0a,
  Mid = 0x09,
  High = 0x08,
}

export enum SpeedByte {
  Speed1 = 0x05,
  Speed2 = 0x07,
}

export type DirectionMode = 'One-way' | 'Bidi.';
export type SoftMode = 'Close' | 'Open' | 'Mid' | 'High';
export type SpeedMode = 'Speed1' | 'Speed2';

export const VALID_DIRECTIONS: readonly DirectionMode[] = ['One-way', 'Bidi.'];
export const VALID_SOFTS: readonly SoftMode[] = ['Close', 'Open', 'Mid', 'High'];
export const VALID_SPEEDS: readonly SpeedMode[] = ['Speed1', 'Speed2'];
