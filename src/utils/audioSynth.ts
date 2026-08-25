// Web Audio API & Speech Synthesis Engine for Futuristic J.A.R.V.I.S. HUD

let audioCtx: AudioContext | null = null;
let sharedAnalyser: AnalyserNode | null = null;
let micSourceNode: MediaStreamAudioSourceNode | null = null;
let currentAudioSourceNode: AudioBufferSourceNode | null = null;
let currentAudioElement: HTMLAudioElement | null = null;

export function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function getSharedAudioAnalyser(): AnalyserNode | null {
  const ctx = getAudioContext();
  if (!ctx) return null;
  if (!sharedAnalyser) {
    sharedAnalyser = ctx.createAnalyser();
    sharedAnalyser.fftSize = 256;
    sharedAnalyser.smoothingTimeConstant = 0.82;
    sharedAnalyser.minDecibels = -90;
    sharedAnalyser.maxDecibels = -10;
  }
  return sharedAnalyser;
}

export function connectMicStreamToAnalyser(stream: MediaStream): AnalyserNode | null {
  const ctx = getAudioContext();
  const analyser = getSharedAudioAnalyser();
  if (!ctx || !analyser) return null;

  try {
    if (micSourceNode) {
      micSourceNode.disconnect();
    }
    micSourceNode = ctx.createMediaStreamSource(stream);
    micSourceNode.connect(analyser);
  } catch (e) {
    console.warn('Error connecting mic stream to Web Audio analyser:', e);
  }
  return analyser;
}

export function disconnectMicStream() {
  if (micSourceNode) {
    try {
      micSourceNode.disconnect();
    } catch (e) {}
    micSourceNode = null;
  }
}

// High-Fidelity Continuous Neural Audio Stream Pipeline
class NeuralAudioStreamManager {
  private activeSources: AudioBufferSourceNode[] = [];
  private activeGainNodes: GainNode[] = [];
  private nextPlayTime: number = 0;
  private isPlaying: boolean = false;
  private streamSessionId: number = 0;
  private activeFallbackAudio: HTMLAudioElement | null = null;

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  // Stop any active or queued audio stream with smooth micro-fade
  public stop(triggerHaptics: boolean = true) {
    this.streamSessionId++;
    const currentSession = this.streamSessionId;

    // Fade out active gain nodes quickly to prevent audio clicks
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'running') {
      const now = ctx.currentTime;
      this.activeGainNodes.forEach((gain) => {
        try {
          gain.gain.cancelScheduledValues(now);
          gain.gain.setValueAtTime(gain.gain.value, now);
          gain.gain.linearRampToValueAtTime(0.0001, now + 0.04);
        } catch (e) {}
      });
    }

    setTimeout(() => {
      this.activeSources.forEach((src) => {
        try {
          src.stop();
          src.disconnect();
        } catch (e) {}
      });
      this.activeGainNodes.forEach((g) => {
        try {
          g.disconnect();
        } catch (e) {}
      });
      this.activeSources = [];
      this.activeGainNodes = [];
    }, 45);

    if (this.activeFallbackAudio) {
      try {
        this.activeFallbackAudio.pause();
        this.activeFallbackAudio.currentTime = 0;
      } catch (e) {}
      this.activeFallbackAudio = null;
    }

    this.isPlaying = false;
    this.nextPlayTime = 0;

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    if (triggerHaptics) {
      triggerHapticFeedback('speech_stop', true);
    }
  }

  // Stream a high-fidelity audio buffer or sequence of base64 chunks seamlessly
  public async playContinuousAudio(
    audioBase64: string,
    options: {
      hapticFeedback?: boolean;
      onStart?: () => void;
      onEnd?: () => void;
    } = {}
  ): Promise<boolean> {
    if (!audioBase64) {
      options.onEnd?.();
      return false;
    }

    // Initialize session ID to track interruptions
    this.streamSessionId++;
    const sessionId = this.streamSessionId;

    const enableHaptics = options.hapticFeedback !== false;

    try {
      const ctx = getAudioContext();
      const analyser = getSharedAudioAnalyser();

      if (!ctx || !analyser) {
        throw new Error('Web Audio Context is not available');
      }

      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }

      // Fast binary decode
      const binaryString = window.atob(audioBase64);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const audioBuffer = await ctx.decodeAudioData(bytes.buffer.slice(0));
      if (this.streamSessionId !== sessionId) {
        return false; // Interrupted during decode
      }

      const sourceNode = ctx.createBufferSource();
      sourceNode.buffer = audioBuffer;

      // Master Gain for smooth seamless envelope (3ms micro-fade to avoid acoustic pops)
      const gainNode = ctx.createGain();
      const duration = audioBuffer.duration;
      const now = ctx.currentTime;
      const startTime = Math.max(now, this.nextPlayTime);
      const crossfadeDuration = 0.005; // 5ms micro-crossfade

      gainNode.gain.setValueAtTime(0.0001, startTime);
      gainNode.gain.linearRampToValueAtTime(1.0, startTime + crossfadeDuration);
      gainNode.gain.setValueAtTime(1.0, Math.max(startTime + crossfadeDuration, startTime + duration - crossfadeDuration));
      gainNode.gain.linearRampToValueAtTime(0.0001, startTime + duration);

      // Connect source -> gain -> analyser -> destination (Live 60fps HUD spectrum reactivity)
      sourceNode.connect(gainNode);
      gainNode.connect(analyser);
      analyser.connect(ctx.destination);

      this.activeSources.push(sourceNode);
      this.activeGainNodes.push(gainNode);
      this.nextPlayTime = startTime + duration;
      this.isPlaying = true;

      sourceNode.onended = () => {
        if (this.streamSessionId === sessionId) {
          const srcIdx = this.activeSources.indexOf(sourceNode);
          if (srcIdx > -1) this.activeSources.splice(srcIdx, 1);
          const gainIdx = this.activeGainNodes.indexOf(gainNode);
          if (gainIdx > -1) this.activeGainNodes.splice(gainIdx, 1);

          if (this.activeSources.length === 0) {
            this.isPlaying = false;
            this.nextPlayTime = 0;
            triggerHapticFeedback('speech_stop', enableHaptics);
            options.onEnd?.();
          }
        }
      };

      triggerHapticFeedback('speech_start', enableHaptics);
      options.onStart?.();
      sourceNode.start(startTime);

      return true;
    } catch (err) {
      console.warn('[Continuous Neural Stream] Web Audio playback fallback:', err);
      if (this.streamSessionId !== sessionId) return false;

      // Fallback: HTMLAudioElement
      try {
        const audioUrl = `data:audio/wav;base64,${audioBase64}`;
        const audio = new Audio(audioUrl);
        this.activeFallbackAudio = audio;

        audio.onplay = () => {
          if (this.streamSessionId === sessionId) {
            this.isPlaying = true;
            triggerHapticFeedback('speech_start', enableHaptics);
            options.onStart?.();
          }
        };

        audio.onended = () => {
          if (this.streamSessionId === sessionId) {
            this.isPlaying = false;
            this.activeFallbackAudio = null;
            triggerHapticFeedback('speech_stop', enableHaptics);
            options.onEnd?.();
          }
        };

        audio.onerror = () => {
          if (this.streamSessionId === sessionId) {
            this.isPlaying = false;
            this.activeFallbackAudio = null;
            options.onEnd?.();
          }
        };

        await audio.play();
        return true;
      } catch (e) {
        console.error('[Continuous Neural Stream] Playback failed completely:', e);
        this.isPlaying = false;
        options.onEnd?.();
        return false;
      }
    }
  }
}

// Singleton Stream Controller instance
export const neuralStreamPlayer = new NeuralAudioStreamManager();

// Single Unified Speech Delivery Stream Interface for App.tsx
export interface SpeechDeliveryConfig {
  text: string;
  audioBase64?: string;
  voiceEngine?: 'neural' | 'browser';
  neuralVoice?: 'Charon' | 'Fenrir' | 'Puck' | 'Zephyr' | 'Kore';
  speechRate?: number;
  pitch?: number;
  volume?: number;
  selectedVoiceName?: string;
  hapticFeedback?: boolean;
  onStart?: () => void;
  onBoundary?: (charIndex: number) => void;
  onEnd?: () => void;
}

// Execute single, high-fidelity neural audio playback stream with continuous conversational delivery
export async function streamSpeechDelivery(config: SpeechDeliveryConfig): Promise<boolean> {
  const {
    text,
    audioBase64,
    voiceEngine = 'neural',
    neuralVoice = 'Charon',
    speechRate = 0.95,
    pitch = 0.94,
    volume = 1.0,
    selectedVoiceName = '',
    hapticFeedback = true,
    onStart,
    onBoundary,
    onEnd,
  } = config;

  if (!text || !text.trim()) {
    onEnd?.();
    return false;
  }

  // Pre-stop any ongoing utterance to ensure single continuous stream ownership
  neuralStreamPlayer.stop(false);

  // Strategy 1: If pre-generated neural audio payload is provided from server response
  if (voiceEngine !== 'browser' && audioBase64) {
    const success = await neuralStreamPlayer.playContinuousAudio(audioBase64, {
      hapticFeedback,
      onStart,
      onEnd,
    });
    if (success) return true;
  }

  // Strategy 2: If neural engine requested but audio needs to be synthesized on-the-fly
  if (voiceEngine !== 'browser') {
    try {
      const synthesized = await synthesizeNeuralVoice(text, neuralVoice);
      if (synthesized?.audioBase64) {
        const success = await neuralStreamPlayer.playContinuousAudio(synthesized.audioBase64, {
          hapticFeedback,
          onStart,
          onEnd,
        });
        if (success) return true;
      }
    } catch (e) {
      console.warn('[Neural Audio Stream] Synthesis fallback triggered:', e);
    }
  }

  // Strategy 3: Calibrated browser speech synthesis fallback
  speakText(text, {
    rate: speechRate,
    pitch,
    volume,
    voiceName: selectedVoiceName,
    hapticFeedback,
    onStart,
    onBoundary,
    onEnd,
  });

  return true;
}

// Play Studio-grade Neural Human Audio through Web Audio API connected directly to the Holographic Spectrum Analyser
export async function playNeuralAudio(
  audioBase64: string,
  options: {
    hapticFeedback?: boolean;
    onStart?: () => void;
    onEnd?: () => void;
  } = {}
): Promise<boolean> {
  return neuralStreamPlayer.playContinuousAudio(audioBase64, options);
}

// Request and synthesize studio-quality Neural Human Voice via server API
export async function synthesizeNeuralVoice(
  text: string,
  voice: 'Charon' | 'Fenrir' | 'Puck' | 'Zephyr' | 'Kore' = 'Charon'
): Promise<{ audioBase64: string; mimeType: string } | null> {
  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice }),
    });

    if (!res.ok) return null;
    const data = await res.json();
    if (data.success && data.audioBase64) {
      return { audioBase64: data.audioBase64, mimeType: data.mimeType || 'audio/wav' };
    }
    return null;
  } catch (e) {
    console.warn('Neural TTS API fetch error:', e);
    return null;
  }
}

// Sophisticated, subtle futuristic interface tones
export function playSound(
  type: 'click' | 'activate' | 'uplink' | 'processing' | 'beep' | 'error' | 'success',
  enabled: boolean = true
) {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (type === 'activate' || type === 'uplink') {
      // Warm, dark resonant cinematic sub-tone (120Hz -> 65Hz)
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gainNode = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, now);
      filter.frequency.exponentialRampToValueAtTime(110, now + 0.35);
      filter.Q.setValueAtTime(3, now);

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(120, now);
      osc1.frequency.exponentialRampToValueAtTime(65, now + 0.35);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(180, now);
      osc2.frequency.exponentialRampToValueAtTime(95, now + 0.35);

      gainNode.gain.setValueAtTime(0.01, now);
      gainNode.gain.linearRampToValueAtTime(0.18, now + 0.04);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.38);
      osc2.stop(now + 0.38);
    } else if (type === 'click') {
      // Tactile, low-frequency acoustic haptic tap
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.035);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.035);
    } else if (type === 'processing') {
      // Subtle harmonic calculation pulse
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.linearRampToValueAtTime(115, now + 0.12);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'beep') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(480, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    } else if (type === 'success') {
      [220, 330, 440].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);
        gain.gain.setValueAtTime(0.06, now + idx * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.05);
        osc.stop(now + idx * 0.05 + 0.08);
      });
    } else if (type === 'error') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(70, now + 0.18);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    }
  } catch (e) {
    console.debug('Audio error', e);
  }
}

// Triggers subtle tactile device haptic feedback using the Web Vibration API
export function triggerHapticFeedback(
  pattern: 'speech_start' | 'speech_stop' | 'alert' | 'click' | number | number[] = 'speech_start',
  enabled: boolean = true
): boolean {
  if (!enabled || typeof window === 'undefined' || !('navigator' in window) || typeof navigator.vibrate !== 'function') {
    return false;
  }

  try {
    let vibePattern: number | number[];
    if (typeof pattern === 'number' || Array.isArray(pattern)) {
      vibePattern = pattern;
    } else {
      switch (pattern) {
        case 'speech_start':
          // Subtle, tactile initial pulse when J.A.R.V.I.S. begins vocalizing (30ms crisp pulse)
          vibePattern = [30];
          break;
        case 'speech_stop':
          // Gentle tactile double-pulse when vocal output completes (18ms pulse, 30ms rest, 12ms pulse)
          vibePattern = [18, 30, 12];
          break;
        case 'alert':
          vibePattern = [40, 45, 40];
          break;
        case 'click':
        default:
          vibePattern = [12];
          break;
      }
    }
    return navigator.vibrate(vibePattern);
  } catch (e) {
    return false;
  }
}

// Filter & Prioritize J.A.R.V.I.S. British Male Voice Matrix (Calm, articulate, warm British male voice)
export function isMaleVoice(name: string): boolean {
  const malePatterns = [
    /male/i, /man/i, /boy/i, /david/i, /guy/i, /alex/i, /daniel/i, /george/i,
    /oliver/i, /arthur/i, /brian/i, /fred/i, /ryan/i, /thomas/i, /jack/i,
    /google.*uk.*male/i, /google.*en-gb/i, /microsoft.*david/i, /microsoft.*george/i,
    /microsoft.*ryan/i, /microsoft.*oliver/i, /microsoft.*mark/i, /en-gb/i, /en_gb/i
  ];
  return malePatterns.some(p => p.test(name));
}

export function isFemaleVoice(name: string): boolean {
  const femalePatterns = [
    /female/i, /woman/i, /girl/i, /zira/i, /samantha/i, /victoria/i, /karen/i,
    /moira/i, /fiona/i, /tessa/i, /hazel/i, /susan/i, /catherine/i, /alice/i,
    /serena/i, /veena/i, /stephanie/i, /ava/i, /allison/i, /siri.*female/i,
    /jenny/i, /aria/i, /libby/i, /sonia/i, /kate/i, /joanna/i, /ivy/i, /kendra/i
  ];
  return femalePatterns.some(p => p.test(name));
}

// Selects the optimal J.A.R.V.I.S. Voice Model
export function getJarvisVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;

  const englishVoices = voices.filter(v => v.lang.toLowerCase().startsWith('en'));

  // 1. Highest Tier: Refined British Male Voices (Daniel, Oliver, George, Arthur, Google UK Male)
  const priorityBritishMalePatterns = [
    /daniel/i, // Iconic UK English Male voice
    /google.*uk.*male/i,
    /google.*en-gb.*male/i,
    /uk.*english.*male/i,
    /en-gb.*male/i,
    /en_gb.*male/i,
    /microsoft.*george/i, // Microsoft UK Male
    /microsoft.*oliver/i,
    /microsoft.*ryan/i,
    /oliver/i,
    /george/i,
    /arthur/i,
    /brian/i,
    /en-gb/i,
    /en_gb/i,
    /google.*en.*male/i,
    /alex/i,
    /fred/i,
    /microsoft.*david/i,
    /microsoft.*mark/i,
  ];

  for (const pattern of priorityBritishMalePatterns) {
    const match = englishVoices.find(v => (pattern.test(v.name) || pattern.test(`${v.lang} ${v.name}`)) && !isFemaleVoice(v.name));
    if (match) return match;
  }

  // 2. Any English voice that matches male indicators
  const anyMale = englishVoices.find(v => isMaleVoice(v.name) && !isFemaleVoice(v.name));
  if (anyMale) return anyMale;

  // 3. Any English voice not explicitly female
  const nonFemale = englishVoices.find(v => !isFemaleVoice(v.name));
  if (nonFemale) return nonFemale;

  return englishVoices[0] || voices[0] || null;
}

// Alias for backwards compatibility
export const getFridayVoice = getJarvisVoice;

// Smart Voice Intent Discernment: Checks if speech is an inquiry, directive, or ambient noise
export function discernVoiceIntent(transcript: string): {
  isQuestionOrDirective: boolean;
  intent: 'QUESTION' | 'DIRECTIVE' | 'PASSIVE_TALK' | 'AMBIENT_NOISE';
  confidence: number;
} {
  const text = transcript.trim().toLowerCase();

  // Very short murmurs or empty noise
  if (text.length < 2 || /^(uh|um|er|shh)+$/i.test(text)) {
    return { isQuestionOrDirective: false, intent: 'AMBIENT_NOISE', confidence: 0.95 };
  }

  // Treat any prompt from Creator as immediately actionable
  return { isQuestionOrDirective: true, intent: 'DIRECTIVE', confidence: 0.99 };
}

// Natural speech prosody formatter for J.A.R.V.I.S.
function formatJarvisProsody(rawText: string): string {
  let cleaned = rawText
    .replace(/[*_#`[\]()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Ensure polite Sir punctuation pauses if appropriate
  cleaned = cleaned.replace(/\b(Sir)\b/g, 'Sir,');
  cleaned = cleaned.replace(/,\s*,/g, ',');

  return cleaned;
}

// Text to Speech with ultra-fluid J.A.R.V.I.S. British cadence, haptic pulses, & word-boundary synchronization
export function speakText(
  text: string,
  options: {
    rate?: number;
    pitch?: number;
    volume?: number;
    voiceName?: string;
    hapticFeedback?: boolean;
    onStart?: () => void;
    onEnd?: () => void;
    onBoundary?: (charIndex: number, charLength?: number) => void;
  } = {}
) {
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    options.onEnd?.();
    return;
  }

  // Cancel ongoing speech immediately for crisp responsiveness
  window.speechSynthesis.cancel();

  const enableHaptics = options.hapticFeedback !== false;
  const cleanText = formatJarvisProsody(text);

  if (!cleanText) {
    options.onEnd?.();
    return;
  }

  const utterance = new SpeechSynthesisUtterance(cleanText);
  // J.A.R.V.I.S. calibrated pace: 0.95x calm, intelligent pace; 0.94 natural warm male pitch
  utterance.rate = options.rate ?? 0.95;
  utterance.pitch = options.pitch ?? 0.94;
  utterance.volume = options.volume ?? 1.0;

  const voices = window.speechSynthesis.getVoices();
  if (options.voiceName) {
    const matched = voices.find(v => v.name === options.voiceName);
    if (matched) {
      utterance.voice = matched;
    } else {
      const jarvisVoice = getJarvisVoice(voices);
      if (jarvisVoice) utterance.voice = jarvisVoice;
    }
  } else {
    const jarvisVoice = getJarvisVoice(voices);
    if (jarvisVoice) utterance.voice = jarvisVoice;
  }

  utterance.onstart = () => {
    triggerHapticFeedback('speech_start', enableHaptics);
    options.onStart?.();
  };

  utterance.onboundary = (event: any) => {
    if (typeof event.charIndex === 'number') {
      options.onBoundary?.(event.charIndex, event.charLength || 1);
    }
  };

  utterance.onend = () => {
    triggerHapticFeedback('speech_stop', enableHaptics);
    options.onEnd?.();
  };

  utterance.onerror = (e) => {
    console.warn('Speech synthesis notice:', e);
    triggerHapticFeedback('speech_stop', enableHaptics);
    options.onEnd?.();
  };

  try {
    window.speechSynthesis.speak(utterance);
  } catch (e) {
    console.error('Speech synthesis execution failed:', e);
    options.onEnd?.();
  }
}

export function stopSpeaking(triggerHaptics: boolean = true) {
  neuralStreamPlayer.stop(triggerHaptics);
  if (currentAudioSourceNode) {
    try {
      currentAudioSourceNode.stop();
    } catch (e) {}
    currentAudioSourceNode = null;
  }
  if (currentAudioElement) {
    try {
      currentAudioElement.pause();
      currentAudioElement.currentTime = 0;
    } catch (e) {}
    currentAudioElement = null;
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
  if (triggerHaptics) {
    triggerHapticFeedback('speech_stop', true);
  }
}

// Web Speech API recognizer with automated speech and silence detection
export function createSpeechRecognizer(callbacks: {
  onResult: (text: string, isFinal: boolean) => void;
  onError: (error: string) => void;
  onEnd: () => void;
  onStart: () => void;
}) {
  if (typeof window === 'undefined') return null;

  const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!SpeechRecognition) {
    return null;
  }

  try {
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    let silenceTimer: any = null;
    let latestInterim = '';

    recognition.onstart = () => {
      callbacks.onStart();
    };

    recognition.onresult = (event: any) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      if (finalTranscript) {
        if (silenceTimer) clearTimeout(silenceTimer);
        latestInterim = '';
        callbacks.onResult(finalTranscript.trim(), true);
      } else if (interimTranscript) {
        latestInterim = interimTranscript.trim();
        callbacks.onResult(latestInterim, false);

        // Auto-commit upon 850ms silence
        if (silenceTimer) clearTimeout(silenceTimer);
        silenceTimer = setTimeout(() => {
          if (latestInterim.length > 2) {
            callbacks.onResult(latestInterim, true);
            latestInterim = '';
          }
        }, 850);
      }
    };

    recognition.onerror = (event: any) => {
      if (silenceTimer) clearTimeout(silenceTimer);
      callbacks.onError(event.error || 'Recognition error');
    };

    recognition.onend = () => {
      if (silenceTimer) clearTimeout(silenceTimer);
      callbacks.onEnd();
    };

    return recognition;
  } catch (err) {
    console.warn('SpeechRecognition initialization error:', err);
    return null;
  }
}

