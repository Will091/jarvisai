import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Mic } from 'lucide-react';
import {
  AudioSettings,
  HudTab,
  SystemMode,
  TelemetryData,
  ThemePreset,
  TranscriptMessage,
} from './types';
import { HudOrbCore } from './components/HudOrbCore';
import { AudioVisualizer } from './components/AudioVisualizer';
import { TypewriterDisplay } from './components/TypewriterDisplay';
import { HudControlDock } from './components/HudControlDock';
import { TelemetryView } from './components/TelemetryView';
import { ProtocolLogsView } from './components/ProtocolLogsView';
import { SystemTuningModal } from './components/SystemTuningModal';
import { QuickCommandPalette } from './components/QuickCommandPalette';
import { ChatTerminalView } from './components/ChatTerminalView';
import {
  createSpeechRecognizer,
  discernVoiceIntent,
  playSound,
  speakText,
  stopSpeaking,
  playNeuralAudio,
  synthesizeNeuralVoice,
  streamSpeechDelivery,
} from './utils/audioSynth';

export default function App() {
  // System states
  const [systemMode, setSystemMode] = useState<SystemMode>('STANDBY');
  const [currentTab, setCurrentTab] = useState<HudTab>('hud');
  const [isMuted, setIsMuted] = useState(false);
  const [currentTranscript, setCurrentTranscript] = useState(
    'Good day, Sir. All holographic and neural subroutines are online. Speak or enter a command below.'
  );
  const [audioLevel, setAudioLevel] = useState(0);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [spokenCharIndex, setSpokenCharIndex] = useState<number>(0);
  const [hudInputText, setHudInputText] = useState('');

  // Telemetry real-time state
  const [telemetry, setTelemetry] = useState<TelemetryData>({
    latency: 10,
    coreTemp: 'OPTIMAL',
    encryption: 'AES-256',
    uplink: 'VOICE_UPLINK_STABLE',
    cpuLoad: '28.4%',
    neuralSync: 99.2,
    frequency: '432.0 Hz',
    signalStrength: -38,
    activeNodes: 128,
  });

  // Settings calibrated for J.A.R.V.I.S. (Calm, deep, articulate British male cadence)
  const [settings, setSettings] = useState<AudioSettings>(() => {
    try {
      const saved = localStorage.getItem('jarvis_settings_config');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {}
    return {
      speechRate: 0.95,
      pitch: 0.94,
      volume: 1.0,
      selectedVoiceName: '',
      neuralVoice: 'Charon',
      voiceEngine: 'neural',
      soundEffects: true,
      hapticFeedback: true,
      autoSpeak: true,
      scanlines: false, // Default off for crystal-clear readability, toggleable in Settings
      theme: 'amber',
    };
  });

  // Save settings
  useEffect(() => {
    try {
      localStorage.setItem('jarvis_settings_config', JSON.stringify(settings));
    } catch (e) {}
  }, [settings]);

  // Transcript protocol messages with LocalStorage persistence for durability
  const [messages, setMessages] = useState<TranscriptMessage[]>(() => {
    try {
      const saved = localStorage.getItem('jarvis_protocol_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {}
    return [
      {
        id: 'init-1',
        role: 'system',
        text: 'J.A.R.V.I.S. Holographic Matrix initialized. Neural vocal synthesizer active.',
        timestamp: new Date().toLocaleTimeString(),
        telemetrySnapshot: { latency: 10, encryption: 'AES-256' },
      },
      {
        id: 'init-2',
        role: 'ai',
        text: 'Standing by, Sir. How may I be of assistance today?',
        timestamp: new Date().toLocaleTimeString(),
        telemetrySnapshot: { latency: 10, encryption: 'AES-256' },
      },
    ];
  });

  // Speech Recognition ref
  const recognizerRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  // Initialize Speech Recognition & Microphone stream with Intent Discernment
  useEffect(() => {
    const recognizer = createSpeechRecognizer({
      onStart: () => {
        setSystemMode('LISTENING');
        playSound('uplink', settings.soundEffects);
      },
      onResult: (text: string, isFinal: boolean) => {
        setCurrentTranscript(text);
        if (isFinal && text.trim().length > 0) {
          const raw = text.trim();
          // Discern if the recognized voice is an actionable question/directive or passive ambient talk
          const intent = discernVoiceIntent(raw);

          if (intent.isQuestionOrDirective) {
            handleUserUtterance(raw);
          } else {
            // Passive talk or ambient noise: stay mute, log subtly and keep listening
            console.log('[F.R.I.D.A.Y. Intent Filter] Ambient audio discerned, staying mute:', raw);
            setSystemMode('LISTENING');
          }
        }
      },
      onError: (err: string) => {
        console.warn('Speech Recog Error:', err);
      },
      onEnd: () => {
        // Auto-restart if not muted and in listening mode
        if (!isMuted && systemMode === 'LISTENING') {
          try {
            recognizerRef.current?.start();
          } catch (e) {}
        }
      },
    });

    recognizerRef.current = recognizer;

    // Start in LISTENING mode by default after welcome sound
    const timer = setTimeout(() => {
      startListening();
    }, 1200);

    return () => {
      clearTimeout(timer);
      try {
        recognizer?.stop();
      } catch (e) {}
      stopMicrophoneStream();
    };
  }, []);

  // Save chat history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('jarvis_protocol_history', JSON.stringify(messages));
    } catch (e) {}
  }, [messages]);

  // Periodic subtle telemetry jitter for HUD realism
  useEffect(() => {
    const interval = setInterval(() => {
      setTelemetry((prev) => ({
        ...prev,
        latency: Math.max(8, Math.min(18, prev.latency + (Math.random() > 0.5 ? 1 : -1))),
        cpuLoad: (30 + Math.random() * 8).toFixed(1) + '%',
      }));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Start Mic Audio Analysis for realistic visualizer bounce
  const startMicrophoneStream = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContextClass();
      audioContextRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updateLevel = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const average = sum / dataArray.length;
        setAudioLevel(Math.min(1, average / 128));
        requestAnimationFrame(updateLevel);
      };
      updateLevel();
    } catch (err) {
      console.warn('Microphone stream access skipped or not granted:', err);
    }
  };

  const stopMicrophoneStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserRef.current = null;
  };

  const startListening = () => {
    if (isMuted) return;
    setSystemMode('LISTENING');
    try {
      recognizerRef.current?.start();
    } catch (e) {}
    startMicrophoneStream();
  };

  const stopListening = () => {
    setSystemMode('STANDBY');
    try {
      recognizerRef.current?.stop();
    } catch (e) {}
    stopMicrophoneStream();
  };

  // Single, high-fidelity continuous speech delivery pipeline
  const deliverSpeech = useCallback(
    (
      text: string,
      audioBase64?: string,
      options: { autoResumeMic?: boolean } = { autoResumeMic: true }
    ) => {
      if (!text) return;
      setIsAudioPlaying(true);
      setSpokenCharIndex(0);

      streamSpeechDelivery({
        text,
        audioBase64,
        voiceEngine: settings.voiceEngine,
        neuralVoice: settings.neuralVoice,
        speechRate: settings.speechRate,
        pitch: settings.pitch,
        volume: settings.volume,
        selectedVoiceName: settings.selectedVoiceName,
        hapticFeedback: settings.hapticFeedback,
        onStart: () => {
          setIsAudioPlaying(true);
          setSystemMode('TRANSMITTING');
        },
        onBoundary: (charIndex) => {
          setSpokenCharIndex(charIndex);
        },
        onEnd: () => {
          setIsAudioPlaying(false);
          setSpokenCharIndex(text.length);
          if (options.autoResumeMic && !isMuted) {
            setSystemMode('LISTENING');
            try {
              recognizerRef.current?.start();
            } catch (e) {}
          } else {
            setSystemMode('STANDBY');
          }
        },
      });
    },
    [settings, isMuted]
  );

  // Handle User Voice / Text Input
  const handleUserUtterance = async (promptText: string) => {
    if (!promptText.trim()) return;

    // Record user message
    const userMsg: TranscriptMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: promptText,
      timestamp: new Date().toLocaleTimeString(),
      telemetrySnapshot: {
        latency: telemetry.latency,
        encryption: telemetry.encryption,
      },
    };

    setMessages((prev) => [...prev, userMsg]);
    setSystemMode('PROCESSING');
    playSound('processing', settings.soundEffects);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptText,
          voice: settings.neuralVoice || 'Charon',
          history: messages.slice(-6).map((m) => ({
            role: m.role === 'user' ? 'user' : 'model',
            content: m.text,
          })),
        }),
      });

      const data = await response.json();
      const replyText = data.reply || data.fallback || 'Directive acknowledged. Telemetry operational.';

      if (data.telemetry) {
        setTelemetry((prev) => ({
          ...prev,
          latency: data.telemetry.latency || prev.latency,
          cpuLoad: data.telemetry.cpuLoad || prev.cpuLoad,
        }));
      }

      const aiMsg: TranscriptMessage = {
        id: `ai-${Date.now()}`,
        role: 'ai',
        text: replyText,
        timestamp: new Date().toLocaleTimeString(),
        telemetrySnapshot: {
          latency: telemetry.latency,
          encryption: telemetry.encryption,
        },
      };

      setMessages((prev) => [...prev, aiMsg]);
      setCurrentTranscript(replyText);

      // Vocalize AI Response with natural speech latency so spectrum activates precisely on voice start
      if (settings.autoSpeak) {
        setTimeout(() => {
          deliverSpeech(replyText, data.audioBase64, { autoResumeMic: true });
        }, 120);
      } else {
        setTimeout(() => {
          if (!isMuted) setSystemMode('LISTENING');
          else setSystemMode('STANDBY');
        }, 1500);
      }
    } catch (err) {
      console.error('Chat error:', err);
      const fallbackText = 'Acoustic handshake verified. Subsystems operating at peak efficiency.';
      setCurrentTranscript(fallbackText);
      setSystemMode('STANDBY');
    }
  };

  // Toggle Mute / Listening
  const handleToggleMute = () => {
    playSound('click', settings.soundEffects);
    if (isMuted) {
      setIsMuted(false);
      startListening();
    } else {
      setIsMuted(true);
      stopSpeaking();
      stopListening();
    }
  };

  // End Session / Interrupt
  const handleEndSession = () => {
    playSound('activate', settings.soundEffects);
    stopSpeaking();
    setIsAudioPlaying(false);
    setCurrentTranscript('Voice uplink reset. Awaiting tactical commands...');
    setSystemMode('STANDBY');
  };

  // Replay current audio message
  const handleReplayCurrentAudio = () => {
    if (!currentTranscript) return;
    playSound('click', settings.soundEffects);
    deliverSpeech(currentTranscript, undefined, { autoResumeMic: false });
  };

  // Test Voice Synthesis
  const handleTestVoice = () => {
    playSound('click', settings.soundEffects);
    const testPhrase = 'Good day, Sir. J.A.R.V.I.S. neural human audio synthesis is active, fluid, and fully synchronized.';
    setCurrentTranscript(testPhrase);
    deliverSpeech(testPhrase, undefined, { autoResumeMic: false });
  };

  // Core Click Action
  const handleCoreClick = () => {
    playSound('click', settings.soundEffects);
    if (isMuted) {
      handleToggleMute();
    } else if (systemMode === 'LISTENING') {
      stopListening();
    } else {
      startListening();
    }
  };

  return (
    <div className={`relative min-h-screen w-full bg-[#030303] text-[#e5e2e1] flex flex-col justify-between overflow-x-hidden hud-grid-bg hud-vignette font-body select-none ${settings.scanlines ? 'crt-scanlines' : ''}`}>
      {/* 4 Corner HUD Brackets */}
      <div className="hud-corner hud-tl" />
      <div className="hud-corner hud-tr" />
      <div className="hud-corner hud-bl" />
      <div className="hud-corner hud-br" />

      {/* Central Screen Body Switcher */}
      <main className="flex-1 flex flex-col items-center justify-center relative z-10 w-full px-4 pt-10 pb-4 max-w-5xl mx-auto">
        {currentTab === 'hud' && (
          <div className="flex flex-col items-center justify-center w-full max-w-3xl gap-5 sm:gap-6 animate-in fade-in zoom-in-95 duration-300">
            {/* Minimalist Status Indicator */}
            <div className="font-mono-label text-xs sm:text-sm text-[#ffb77f] tracking-[0.25em] flex items-center gap-2 uppercase">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  systemMode === 'LISTENING' && !isMuted
                    ? 'bg-[#ff8a00] animate-ping'
                    : systemMode === 'PROCESSING'
                    ? 'bg-amber-300 animate-bounce'
                    : systemMode === 'TRANSMITTING'
                    ? 'bg-emerald-400 animate-pulse'
                    : 'bg-[#ff8a00]/40'
                }`}
              />
              <span>
                {isMuted
                  ? 'VOICE MUTED'
                  : systemMode === 'LISTENING'
                  ? 'LISTENING...'
                  : systemMode === 'PROCESSING'
                  ? 'PROCESSING...'
                  : systemMode === 'TRANSMITTING'
                  ? 'SPEAKING...'
                  : 'STANDBY'}
              </span>
            </div>

            {/* Central Holographic J.A.R.V.I.S. Spectrum Energy Core */}
            <AudioVisualizer
              systemMode={systemMode}
              isMuted={isMuted}
              audioLevel={audioLevel}
              isAudioPlaying={isAudioPlaying}
              speechRate={settings.speechRate}
              theme={settings.theme}
              onToggleMic={handleCoreClick}
            />

            {/* Integrated HUD Text Chat Bar with TRANSMIT embedded directly inside */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!hudInputText.trim() || systemMode === 'PROCESSING') return;
                handleUserUtterance(hudInputText.trim());
                setHudInputText('');
              }}
              className="w-full max-w-xl flex items-center bg-[#141313]/95 border border-[#ff8a00]/30 hover:border-[#ff8a00]/70 focus-within:border-[#ff8a00] focus-within:shadow-[0_0_25px_rgba(255,138,0,0.15)] rounded-2xl p-1.5 backdrop-blur-md transition-all duration-300 shadow-lg"
            >
              <div className="flex items-center flex-1 pl-2.5 pr-1 min-w-0">
                <span className="text-[#ff8a00]/60 font-mono text-sm mr-2 select-none">&gt;</span>
                <input
                  type="text"
                  value={hudInputText}
                  onChange={(e) => setHudInputText(e.target.value)}
                  placeholder="Message J.A.R.V.I.S. (or speak into mic)..."
                  disabled={systemMode === 'PROCESSING'}
                  className="w-full bg-transparent border-none text-[#e5e2e1] font-body text-sm sm:text-base focus:outline-none placeholder:text-[#a58c7b]/50 selection:bg-[#ff8a00]/40 disabled:opacity-50"
                />
              </div>

              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (isMuted) handleToggleMute();
                    else startListening();
                  }}
                  className={`p-2 rounded-xl transition-all ${
                    systemMode === 'LISTENING' && !isMuted
                      ? 'bg-[#ff8a00]/20 text-[#ff8a00] animate-pulse'
                      : 'hover:bg-[#ff8a00]/15 text-[#a58c7b]/70 hover:text-[#ffb77f]'
                  }`}
                  title="Voice command toggle"
                >
                  <Mic className="w-4 h-4" />
                </button>

                <button
                  type="submit"
                  disabled={!hudInputText.trim() || systemMode === 'PROCESSING'}
                  className="px-4 py-2 rounded-xl bg-[#ff8a00] hover:bg-[#ffdcc4] text-black font-mono-label text-xs font-bold transition-all disabled:opacity-30 disabled:cursor-not-allowed active:scale-95 shadow-[0_0_15px_rgba(255,138,0,0.25)] flex items-center gap-1.5"
                  title="Transmit command to F.R.I.D.A.Y."
                >
                  <span>TRANSMIT</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {currentTab === 'chat' && (
          <ChatTerminalView
            messages={messages}
            systemMode={systemMode}
            isMuted={isMuted}
            onSendMessage={(text) => handleUserUtterance(text)}
            onToggleVoiceMode={() => {
              playSound('click', settings.soundEffects);
              setCurrentTab('hud');
              if (isMuted) handleToggleMute();
            }}
            onReplayAudio={(text) => {
              playSound('click', settings.soundEffects);
              setIsAudioPlaying(true);
              speakText(text, {
                rate: settings.speechRate,
                pitch: settings.pitch,
                volume: settings.volume,
                voiceName: settings.selectedVoiceName,
                onEnd: () => setIsAudioPlaying(false),
              });
            }}
            onClearChat={() => {
              playSound('click', settings.soundEffects);
              setMessages([]);
            }}
            theme={settings.theme}
          />
        )}

        {currentTab === 'telemetry' && (
          <TelemetryView
            telemetry={telemetry}
            theme={settings.theme}
            onRunDiagnostics={() => {
              playSound('activate', settings.soundEffects);
              setTelemetry((prev) => ({
                ...prev,
                latency: Math.floor(Math.random() * 6) + 8,
                coreTemp: 'OPTIMAL',
                cpuLoad: (28 + Math.random() * 6).toFixed(1) + '%',
              }));
            }}
          />
        )}

        {currentTab === 'protocols' && (
          <ProtocolLogsView
            messages={messages}
            onReplayMessage={(msgText) => {
              speakText(msgText, {
                rate: settings.speechRate,
                pitch: settings.pitch,
                volume: settings.volume,
                voiceName: settings.selectedVoiceName,
              });
            }}
            onClearLogs={() => setMessages([])}
            theme={settings.theme}
          />
        )}

        {currentTab === 'tuning' && (
          <SystemTuningModal
            settings={settings}
            onUpdateSettings={(newVals) => setSettings((prev) => ({ ...prev, ...newVals }))}
            onTestVoice={handleTestVoice}
            theme={settings.theme}
          />
        )}
      </main>

      {/* Bottom HUD Controls Dock */}
      <HudControlDock
        isMuted={isMuted}
        systemMode={systemMode}
        currentTab={currentTab}
        onToggleMute={handleToggleMute}
        onEndSession={handleEndSession}
        onSelectTab={(tab) => {
          playSound('click', settings.soundEffects);
          setCurrentTab(tab);
        }}
        onSendTextMessage={(text) => handleUserUtterance(text)}
        theme={settings.theme}
      />
    </div>
  );
}
