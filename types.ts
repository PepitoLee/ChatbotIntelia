export enum SessionStatus {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  ERROR = 'error'
}

export interface AudioVisualizerProps {
  status: SessionStatus;
  volume: number; // 0 to 1
  isSpeaking: boolean; // Is the AI speaking?
}

// PCM Helper types
export interface PCMChunk {
  data: string; // Base64
  mimeType: string;
}