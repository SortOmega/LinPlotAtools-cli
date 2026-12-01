export interface DecodedSaveFrame {
  direction: string;
  soft: string;
  speed: string;
  alignLinkedValues: number[];
  rawHex: string;
}

export interface ByteDiff {
  offset: number;
  hexOffset: string;
  before: number;
  after: number;
}

export interface StreamSummary {
  length: number;
  hasARcMarker?: boolean;
  dirByteAt7?: string;
  softByteAt72?: string;
  isExpectedAck?: boolean;
  hexPreview: string;
}

export interface InitialPollSummary {
  stream1_765B?: StreamSummary;
  stream2_88B?: StreamSummary;
  stream3_418B?: StreamSummary;
  stream4_16B?: StreamSummary;
}

export interface ReadResult {
  target: string;
  summary: InitialPollSummary;
}

export interface PatchOptions {
  direction?: string;
  soft?: string;
  speed?: string;
  alignValue?: number;
}

export interface SetOptions {
  host?: string;
  port?: number;
  baseFrameHex?: string;
  patch: PatchOptions;
  apply: boolean;
}

export interface SetResult {
  mode: 'DRY_RUN' | 'LIVE_SEND';
  target: string;
  decodedBefore: DecodedSaveFrame;
  decodedAfter: DecodedSaveFrame;
  byteChanges: ByteDiff[];
  payloadHex: string;
  responseHex: string | null;
  responseLength: number;
}
