export type SystemMode = 'LISTENING' | 'PROCESSING' | 'TRANSMITTING' | 'STANDBY' | 'DIAGNOSTIC' | 'CALIBRATING';

export type HudTab = 'hud' | 'chat' | 'telemetry' | 'protocols' | 'tuning';

export type ThemePreset = 'amber' | 'cyan' | 'emerald';

export interface TelemetryData {
  latency: number; // in ms
  coreTemp: string; // e.g. "OPTIMAL", "41.2°C"
  encryption: string; // e.g. "AES-256"
  uplink: string; // e.g. "VOICE_UPLINK_STABLE"
  cpuLoad: string; // e.g. "34.2%"
  neuralSync: number; // 0-100%
  frequency: string; // e.g. "432.0 Hz"
  signalStrength: number; // e.g. -42 dB
  activeNodes: number;
}

export interface TranscriptMessage {
  id: string;
  role: 'user' | 'system' | 'ai';
  text: string;
  timestamp: string;
  status?: 'delivered' | 'processing' | 'synthesized';
  telemetrySnapshot?: {
    latency: number;
    encryption: string;
  };
}

export interface SubsystemStatus {
  name: string;
  status: 'NOMINAL' | 'ONLINE' | 'OPTIMAL' | 'LOCKED' | 'WARNING';
  metricKey: string;
  metricValue: string;
  secondary: string;
  healthPercent: number;
}

export interface AudioSettings {
  speechRate: number; // 0.75 to 1.4 (default 0.95 for calm articulate J.A.R.V.I.S.)
  pitch: number; // 0.75 to 1.25 (default 0.94)
  volume: number; // 0 to 1
  selectedVoiceName: string;
  neuralVoice: 'Charon' | 'Fenrir' | 'Puck' | 'Zephyr' | 'Kore';
  voiceEngine: 'neural' | 'browser';
  soundEffects: boolean;
  hapticFeedback: boolean; // Vibration API haptic pulses on speech start/stop
  autoSpeak: boolean;
  scanlines: boolean; // Toggle CRT scanline overlay effect
  theme: ThemePreset;
}
