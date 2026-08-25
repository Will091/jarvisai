import React, { useEffect, useState } from 'react';
import { Sliders, Volume2, Sparkles, Palette, ShieldCheck, Gauge, Check, Monitor, Eye, Smartphone, Zap } from 'lucide-react';
import { AudioSettings, ThemePreset } from '../types';
import { isMaleVoice, triggerHapticFeedback } from '../utils/audioSynth';

interface SystemTuningModalProps {
  settings: AudioSettings;
  onUpdateSettings: (newSettings: Partial<AudioSettings>) => void;
  onTestVoice: () => void;
  theme: ThemePreset;
}

export const SystemTuningModal: React.FC<SystemTuningModalProps> = ({
  settings,
  onUpdateSettings,
  onTestVoice,
  theme,
}) => {
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      const updateVoices = () => {
        const v = window.speechSynthesis.getVoices();
        // Prioritize English male and British voices (J.A.R.V.I.S. Voice Matrix)
        const maleEnglish = v.filter((item) => item.lang.startsWith('en') && isMaleVoice(item.name));
        setAvailableVoices(maleEnglish.length > 0 ? maleEnglish : v.filter((item) => item.lang.startsWith('en')));
      };
      updateVoices();
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, []);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-4 flex flex-col gap-6 animate-in fade-in zoom-in-95 duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ff8a00]/20 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#ff8a00]" />
            <h2 className="font-space text-xl md:text-2xl font-bold tracking-tight text-[#ffb77f]">
              J.A.R.V.I.S. SYNTHESIZER &amp; HUD CONFIGURATION
            </h2>
          </div>
          <p className="font-mono-label text-xs text-[#ddc1ae]/70 mt-1 uppercase">
            CALIBRATE ACOUSTIC PARAMETERS • THEMATIC SPECTRUM • CRT READABILITY
          </p>
        </div>

        <button
          onClick={onTestVoice}
          className="self-start sm:self-auto px-4 py-2 rounded-lg bg-[#ff8a00] text-black font-mono-label text-xs font-bold flex items-center gap-2 transition-all hover:bg-[#ffdcc4] active:scale-95 shadow-[0_0_20px_rgba(255,138,0,0.3)]"
        >
          <Volume2 className="w-4 h-4" />
          <span>TEST_JARVIS_VOICE</span>
        </button>
      </div>

      {/* Control Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Voice Modulation Card */}
        <div className="bg-[#141313] border border-[#ff8a00]/20 rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2 pb-2 border-b border-[#ff8a00]/10">
            <Gauge className="w-4 h-4 text-[#ff8a00]" />
            <h3 className="font-space text-base font-bold text-[#ffb77f]">
              ACOUSTIC MODULATION (J.A.R.V.I.S. BRITISH CADENCE)
            </h3>
          </div>

          {/* Engine Selector */}
          <div className="flex flex-col gap-1.5">
            <label className="font-mono-label text-xs text-[#ddc1ae]/70 uppercase">
              SPEECH_SYNTHESIS_ENGINE:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ voiceEngine: 'neural' })}
                className={`px-3 py-2 rounded-xl text-xs font-mono border transition-all flex items-center justify-center gap-1.5 ${
                  settings.voiceEngine !== 'browser'
                    ? 'border-[#ff8a00] bg-[#ff8a00]/15 text-[#ffb77f] font-bold shadow-[0_0_12px_rgba(255,138,0,0.2)]'
                    : 'border-[#ff8a00]/20 bg-[#1c1b1b] text-[#ddc1ae]/60 hover:border-[#ff8a00]/40'
                }`}
              >
                <Zap className="w-3.5 h-3.5 text-[#ff8a00]" />
                <span>NEURAL_HUMAN_VOICE</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ voiceEngine: 'browser' })}
                className={`px-3 py-2 rounded-xl text-xs font-mono border transition-all flex items-center justify-center gap-1.5 ${
                  settings.voiceEngine === 'browser'
                    ? 'border-[#ff8a00] bg-[#ff8a00]/15 text-[#ffb77f] font-bold shadow-[0_0_12px_rgba(255,138,0,0.2)]'
                    : 'border-[#ff8a00]/20 bg-[#1c1b1b] text-[#ddc1ae]/60 hover:border-[#ff8a00]/40'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>BROWSER_SYNTH_API</span>
              </button>
            </div>
          </div>

          {/* Neural Voice Preset Selector */}
          {settings.voiceEngine !== 'browser' ? (
            <div className="flex flex-col gap-1.5">
              <label className="font-mono-label text-xs text-[#ddc1ae]/70 uppercase">
                NEURAL_HUMAN_PERSONA (CHATGPT / STUDIO REALISM):
              </label>
              <select
                value={settings.neuralVoice || 'Charon'}
                onChange={(e) => onUpdateSettings({ neuralVoice: e.target.value as any })}
                className="w-full bg-[#1c1b1b] border border-[#ff8a00]/30 rounded-xl px-3 py-2 text-sm font-mono text-[#e5e2e1] focus:outline-none focus:border-[#ff8a00]"
              >
                <option value="Charon">★ Charon — J.A.R.V.I.S. (Calm, Articulate British Male)</option>
                <option value="Fenrir">★ Fenrir — Resonant Authority (Deep, Composed Baritone)</option>
                <option value="Puck">★ Puck — Expressive &amp; Lively (Dynamic Human Rhythm)</option>
                <option value="Zephyr">★ Zephyr — Ultra-Smooth (Modern ChatGPT-like AI)</option>
                <option value="Kore">★ Kore — Natural Melody (Fluid Female Voice)</option>
              </select>
            </div>
          ) : (
            /* Browser Voice Selector */
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="font-mono-label text-xs text-[#ddc1ae]/70 uppercase">
                  CLIENT_VOICE_CORE:
                </label>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSettings({
                      speechRate: 0.95,
                      pitch: 0.94,
                      volume: 1.0,
                      selectedVoiceName: '',
                    });
                  }}
                  className="text-[10px] font-mono-label text-[#ff8a00] hover:underline"
                >
                  RESTORE JARVIS PRESET
                </button>
              </div>
              <select
                value={settings.selectedVoiceName}
                onChange={(e) => onUpdateSettings({ selectedVoiceName: e.target.value })}
                className="w-full bg-[#1c1b1b] border border-[#ff8a00]/30 rounded-xl px-3 py-2 text-sm font-mono text-[#e5e2e1] focus:outline-none focus:border-[#ff8a00]"
              >
                <option value="">J.A.R.V.I.S. Primary Protocol (Refined British Male Matrix)</option>
                {availableVoices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} ({v.lang}) {v.name.toLowerCase().includes('daniel') || v.lang.includes('GB') ? '★ British Male' : '★ Male Voice'}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Speech Rate Slider */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between font-mono-label text-xs">
              <span className="text-[#ddc1ae]/70 uppercase">TRANSMISSION_FLUENCY_RATE:</span>
              <span className="text-[#ffb77f] font-bold">{settings.speechRate.toFixed(2)}x (Calm &amp; Articulate)</span>
            </div>
            <input
              type="range"
              min="0.75"
              max="1.4"
              step="0.02"
              value={settings.speechRate}
              onChange={(e) => onUpdateSettings({ speechRate: parseFloat(e.target.value) })}
              className="w-full accent-[#ff8a00] cursor-pointer"
            />
          </div>

          {/* Pitch Slider */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between font-mono-label text-xs">
              <span className="text-[#ddc1ae]/70 uppercase">SYNTH_PITCH_FREQ:</span>
              <span className="text-[#ffb77f] font-bold">{settings.pitch.toFixed(2)} (Warm Resonant Depth)</span>
            </div>
            <input
              type="range"
              min="0.75"
              max="1.25"
              step="0.02"
              value={settings.pitch}
              onChange={(e) => onUpdateSettings({ pitch: parseFloat(e.target.value) })}
              className="w-full accent-[#ff8a00] cursor-pointer"
            />
          </div>

          {/* Volume Slider */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between font-mono-label text-xs">
              <span className="text-[#ddc1ae]/70 uppercase">AMPLITUDE_LEVEL:</span>
              <span className="text-[#ffb77f] font-bold">{Math.round(settings.volume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.volume}
              onChange={(e) => onUpdateSettings({ volume: parseFloat(e.target.value) })}
              className="w-full accent-[#ff8a00] cursor-pointer"
            />
          </div>
        </div>

        {/* HUD Theme & Features */}
        <div className="bg-[#141313] border border-[#ff8a00]/20 rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center gap-2 pb-2 border-b border-[#ff8a00]/10">
            <Palette className="w-4 h-4 text-[#ff8a00]" />
            <h3 className="font-space text-base font-bold text-[#ffb77f]">
              OPTICAL THEME &amp; SENSORS
            </h3>
          </div>

          {/* Theme Switcher */}
          <div className="flex flex-col gap-2">
            <label className="font-mono-label text-xs text-[#ddc1ae]/70 uppercase">
              HUD_COLOR_MATRIX:
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => onUpdateSettings({ theme: 'amber' })}
                className={`p-3 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  settings.theme === 'amber'
                    ? 'border-[#ff8a00] bg-[#ff8a00]/15 text-[#ffb77f] shadow-[0_0_15px_rgba(255,138,0,0.2)]'
                    : 'border-[#ff8a00]/20 bg-[#1c1b1b] text-[#ddc1ae]/70 hover:border-[#ff8a00]/50'
                }`}
              >
                <div className="w-4 h-4 rounded-full bg-[#ff8a00]" />
                <span className="font-mono-label text-[11px] font-bold">AMBER_OBSIDIAN</span>
              </button>

              <button
                onClick={() => onUpdateSettings({ theme: 'cyan' })}
                className={`p-3 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  settings.theme === 'cyan'
                    ? 'border-[#00e5ff] bg-[#00e5ff]/15 text-[#80d8ff] shadow-[0_0_15px_rgba(0,229,255,0.2)]'
                    : 'border-[#00e5ff]/20 bg-[#1c1b1b] text-[#ddc1ae]/70 hover:border-[#00e5ff]/50'
                }`}
              >
                <div className="w-4 h-4 rounded-full bg-[#00e5ff]" />
                <span className="font-mono-label text-[11px] font-bold">CYBER_CYAN</span>
              </button>

              <button
                onClick={() => onUpdateSettings({ theme: 'emerald' })}
                className={`p-3 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  settings.theme === 'emerald'
                    ? 'border-[#00e676] bg-[#00e676]/15 text-[#b9f6ca] shadow-[0_0_15px_rgba(0,230,118,0.2)]'
                    : 'border-[#00e676]/20 bg-[#1c1b1b] text-[#ddc1ae]/70 hover:border-[#00e676]/50'
                }`}
              >
                <div className="w-4 h-4 rounded-full bg-[#00e676]" />
                <span className="font-mono-label text-[11px] font-bold">EMERALD_VECTOR</span>
              </button>
            </div>
          </div>

          {/* CRT Scanlines Toggle (User Controlled) */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-[#1c1b1b] border border-[#ff8a00]/20">
            <div className="flex-1 pr-3">
              <div className="flex items-center gap-1.5">
                <Monitor className="w-3.5 h-3.5 text-[#ff8a00]" />
                <span className="font-mono-label text-xs font-bold text-[#ffb77f]">
                  CRT_SCANLINE_OVERLAY
                </span>
              </div>
              <div className="text-[11px] font-body text-[#ddc1ae]/70 mt-0.5">
                {settings.scanlines
                  ? 'Retro CRT raster lines enabled. Toggle off for crystal-clear readability.'
                  : 'Disabled for pristine, crisp text readability.'}
              </div>
            </div>
            <button
              onClick={() => onUpdateSettings({ scanlines: !settings.scanlines })}
              className={`w-12 h-6 rounded-full transition-colors relative flex-shrink-0 ${
                settings.scanlines ? 'bg-[#ff8a00]' : 'bg-[#2a2a2a]'
              }`}
              title="Toggle CRT Scanline Overlay"
            >
              <div
                className={`w-5 h-5 rounded-full bg-black absolute top-0.5 transition-transform ${
                  settings.scanlines ? 'right-0.5' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          {/* Sound FX Toggle */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-[#1c1b1b] border border-[#ff8a00]/10">
            <div>
              <div className="font-mono-label text-xs font-bold text-[#ffb77f]">
                HUD_ACOUSTIC_FEEDBACK
              </div>
              <div className="text-[11px] font-body text-[#a58c7b]/70">
                Procedural clicks, activation chirps, and telemetry blips
              </div>
            </div>
            <button
              onClick={() => onUpdateSettings({ soundEffects: !settings.soundEffects })}
              className={`w-12 h-6 rounded-full transition-colors relative flex-shrink-0 ${
                settings.soundEffects ? 'bg-[#ff8a00]' : 'bg-[#2a2a2a]'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-black absolute top-0.5 transition-transform ${
                  settings.soundEffects ? 'right-0.5' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          {/* Vibration API Haptic Feedback Toggle */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-[#1c1b1b] border border-[#ff8a00]/20">
            <div className="flex-1 pr-3">
              <div className="flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-[#ff8a00]" />
                <span className="font-mono-label text-xs font-bold text-[#ffb77f]">
                  VIBRATION_API_HAPTICS
                </span>
              </div>
              <div className="text-[11px] font-body text-[#ddc1ae]/70 mt-0.5">
                Tactile device haptic pulses when F.R.I.D.A.Y. starts and stops speaking
              </div>
            </div>
            <button
              onClick={() => {
                const nextState = !settings.hapticFeedback;
                onUpdateSettings({ hapticFeedback: nextState });
                if (nextState) {
                  triggerHapticFeedback('speech_start', true);
                }
              }}
              className={`w-12 h-6 rounded-full transition-colors relative flex-shrink-0 ${
                settings.hapticFeedback ? 'bg-[#ff8a00]' : 'bg-[#2a2a2a]'
              }`}
              title="Toggle Device Haptic Vibration"
            >
              <div
                className={`w-5 h-5 rounded-full bg-black absolute top-0.5 transition-transform ${
                  settings.hapticFeedback ? 'right-0.5' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          {/* Auto Speak Toggle */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-[#1c1b1b] border border-[#ff8a00]/10">
            <div>
              <div className="font-mono-label text-xs font-bold text-[#ffb77f]">
                AUTO_VOICE_PLAYBACK
              </div>
              <div className="text-[11px] font-body text-[#a58c7b]/70">
                Automatically vocalize incoming AI responses in fluent female voice
              </div>
            </div>
            <button
              onClick={() => onUpdateSettings({ autoSpeak: !settings.autoSpeak })}
              className={`w-12 h-6 rounded-full transition-colors relative flex-shrink-0 ${
                settings.autoSpeak ? 'bg-[#ff8a00]' : 'bg-[#2a2a2a]'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-black absolute top-0.5 transition-transform ${
                  settings.autoSpeak ? 'right-0.5' : 'left-0.5'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
