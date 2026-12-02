import { DirectionByte, SoftByte, SpeedByte } from '../utils/types/config-printsetup';

export function decodeDirection(val: number): string {
  switch (val) {
    case DirectionByte.OneWay:
      return 'One-way';
    case DirectionByte.Bidi:
      return 'Bidi.';
    default:
      return `0x${val.toString(16).padStart(2, '0')}`;
  }
}

export function decodeSoft(val: number): string {
  switch (val) {
    case SoftByte.Close:
      return 'Close';
    case SoftByte.Open:
      return 'Open';
    case SoftByte.Mid:
      return 'Mid';
    case SoftByte.High:
      return 'High';
    default:
      return `0x${val.toString(16).padStart(2, '0')}`;
  }
}

export function decodeSpeed(val: number): string {
  switch (val) {
    case SpeedByte.Speed1:
      return 'Speed1';
    case SpeedByte.Speed2:
      return 'Speed2';
    default:
      return `0x${val.toString(16).padStart(2, '0')}`;
  }
}
