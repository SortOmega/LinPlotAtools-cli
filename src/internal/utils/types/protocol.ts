export interface DecodedSaveFrame {
  [key: string]: unknown;
  direction           : string;
  soft                : string;
  speed               : string;
  customizableValues  : number[];
  rawHex              : string;
}

export interface ConnectionSettings {
  plotterIp   : string;
  plotterPort : number;
  clientIp?   : string;
  clientPort? : number;
}

export interface HardwareComponent {
  id          : string;
  name        : string;
  properties? : Readonly<Record<string, string | number | boolean>>;
}

export interface ProtocolDriver {
  readCommands     : readonly string[];
  probeDelayMs     : number;
  baseSaveFrameHex : string;
  summarizeResponses(responses: Uint8Array[]): Record<string, unknown>;
  decodeSaveFrame(frame: Uint8Array): Record<string, unknown>;
  buildSaveFrame(baseFrame: Uint8Array, patch: PatchOptions): Uint8Array;
}

export interface HardwareProfile {
  board        : HardwareComponent;
  head         : HardwareComponent;
  protocolName : string;
  protocol     : ProtocolDriver;
}

export type PatchOptions = Readonly<Record<string, string>>;

export interface ByteDiff {
  offset    : number;
  hexOffset : string;
  before    : number;
  after     : number;
}

export interface ReadResult {
  board   : string;
  head    : string;
  target  : string;
  summary : Record<string, unknown>;
}

export interface SetOptions {
  board         : string;
  head          : string;
  connection    : ConnectionSettings;
  baseFrameHex? : string;
  patch         : PatchOptions;
  apply         : boolean;
}

export interface SetResult {
  board          : string;
  head           : string;
  mode           : 'DRY_RUN' | 'LIVE_SEND';
  target         : string;
  decodedBefore  : Record<string, unknown>;
  decodedAfter   : Record<string, unknown>;
  byteChanges    : ByteDiff[];
  payloadHex     : string;
  responseHex    : string | null;
  responseLength : number;
}
