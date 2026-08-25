import React from 'react';
import { Mic, MicOff, Radio, Cpu, Sparkles } from 'lucide-react';
import { SystemMode, ThemePreset } from '../types';

interface HudOrbCoreProps {
  systemMode: SystemMode;
  isMuted: boolean;
  audioLevel: number; // 0 to 1
  onClick: () => void;
  theme: ThemePreset;
}

export const HudOrbCore: React.FC<HudOrbCoreProps> = ({
  systemMode,
  isMuted,
  audioLevel,
  onClick,
  theme,
}) => {
  const isListening = systemMode === 'LISTENING' && !isMuted;
  const isProcessing = systemMode === 'PROCESSING';
  const isTransmitting = systemMode === 'TRANSMITTING';

  // Dynamic scale based on active state and audio level
  const dynamicScale = isListening ? 1 + audioLevel * 0.18 : isTransmitting ? 1 + Math.sin(Date.now() / 200) * 0.05 : 1;
  const ringScale = isListening ? 1 + audioLevel * 0.35 : 1;

  // Theme color definitions
  const themeStyles = {
    amber: {
      borderMain: 'border-[#ff8a00]/40',
      borderDim: 'border-[#ffb77f]/20',
      borderBright: 'border-[#ff8a00]',
      glow: 'rgba(255, 138, 0, 0.25)',
      primaryText: 'text-[#ffb77f]',
      iconColor: '#ffb77f',
      bgGradient: 'from-[#ff8a00]/15 to-transparent',
      shadow: 'shadow-[0_0_50px_rgba(255,138,0,0.2)]',
    },
    cyan: {
      borderMain: 'border-[#00e5ff]/40',
      borderDim: 'border-[#80d8ff]/20',
      borderBright: 'border-[#00e5ff]',
      glow: 'rgba(0, 229, 255, 0.25)',
      primaryText: 'text-[#80d8ff]',
      iconColor: '#80d8ff',
      bgGradient: 'from-[#00e5ff]/15 to-transparent',
      shadow: 'shadow-[0_0_50px_rgba(0,229,255,0.2)]',
    },
    emerald: {
      borderMain: 'border-[#00e676]/40',
      borderDim: 'border-[#b9f6ca]/20',
      borderBright: 'border-[#00e676]',
      glow: 'rgba(0, 230, 118, 0.25)',
      primaryText: 'text-[#b9f6ca]',
      iconColor: '#b9f6ca',
      bgGradient: 'from-[#00e676]/15 to-transparent',
      shadow: 'shadow-[0_0_50px_rgba(0,230,118,0.2)]',
    },
  }[theme];

  return (
    <div
      id="aether-core-container"
      className="relative w-64 h-64 sm:w-80 sm:h-80 md:w-96 md:h-96 flex items-center justify-center cursor-pointer select-none group"
      onClick={onClick}
      title={isMuted ? "Click to enable uplink" : "Click to toggle listening state"}
    >
      {/* Outer Pulse Resonance Rings */}
      <div
        className={`absolute inset-0 rounded-2xl md:rounded-3xl border ${themeStyles.borderDim} transition-all duration-700 pointer-events-none ${
          isListening || isTransmitting ? 'core-pulse' : 'opacity-40'
        }`}
        style={{
          transform: `scale(${ringScale})`,
        }}
      />

      {/* Outer Geometric Frame (Rounded Square rotated slightly or steady) */}
      <div className={`absolute inset-3 sm:inset-4 rounded-2xl md:rounded-3xl border ${themeStyles.borderDim} pointer-events-none opacity-60`} />

      {/* 45-degree Diamond Geometric Wireframe from reference image */}
      <div
        className={`absolute inset-4 sm:inset-6 rounded-2xl md:rounded-3xl border ${themeStyles.borderMain} rotate-45 pointer-events-none transition-transform duration-1000 ${
          isProcessing ? 'animate-spin-slow' : isListening ? 'scale-105' : 'group-hover:rotate-[48deg]'
        }`}
      />

      {/* Secondary Concentric Hexagonal/Diamond Ring */}
      <div
        className={`absolute inset-8 sm:inset-10 rounded-xl md:rounded-2xl border ${themeStyles.borderDim} rotate-12 pointer-events-none transition-transform duration-700 ${
          isTransmitting ? 'animate-spin-reverse' : 'opacity-40'
        }`}
      />

      {/* Corner Geometric Tick Marks */}
      <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-[#ff8a00]/70" />
      <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-[#ff8a00]/70" />
      <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-[#ff8a00]/70" />
      <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-[#ff8a00]/70" />

      {/* Central Core Housing (Rounded Card exactly like in reference) */}
      <div
        className={`w-32 h-32 sm:w-40 sm:h-40 md:w-48 md:h-48 rounded-2xl bg-[#141313]/90 border ${
          isListening ? themeStyles.borderBright : themeStyles.borderMain
        } flex flex-col items-center justify-center ${themeStyles.shadow} relative overflow-hidden transition-all duration-300 group-hover:scale-105 active:scale-95`}
        style={{
          transform: `scale(${dynamicScale})`,
        }}
      >
        {/* Subtle Ambient Radial Glow */}
        <div
          className={`absolute inset-0 bg-gradient-to-br ${themeStyles.bgGradient} ${
            isListening ? 'animate-pulse opacity-90' : 'opacity-40'
          }`}
        />

        {/* Dynamic Scanline Sweep across Core */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#ff8a00]/10 to-transparent translate-y-[-100%] group-hover:translate-y-[100%] transition-transform duration-1000 pointer-events-none" />

        {/* Central Icon */}
        <div className="relative z-10 flex flex-col items-center justify-center gap-1.5">
          {isMuted ? (
            <MicOff className="w-10 h-10 md:w-14 md:h-14 text-rose-400/80 transition-transform duration-300" />
          ) : isProcessing ? (
            <Cpu className={`w-10 h-10 md:w-14 md:h-14 ${themeStyles.primaryText} animate-pulse`} />
          ) : isTransmitting ? (
            <Radio className={`w-10 h-10 md:w-14 md:h-14 ${themeStyles.primaryText} animate-bounce`} />
          ) : (
            <Mic
              className={`w-10 h-10 md:w-14 md:h-14 ${themeStyles.primaryText} transition-all duration-300 ${
                isListening ? 'drop-shadow-[0_0_15px_rgba(255,183,127,0.8)] scale-110' : 'opacity-85'
              }`}
            />
          )}

          {/* Micro HUD Status below icon */}
          <span className="font-mono-label text-[10px] md:text-[11px] text-[#ddc1ae]/70 tracking-widest uppercase">
            {isMuted ? 'MUTED' : isProcessing ? 'SYNTHESIZING' : isTransmitting ? 'TRANSMITTING' : 'CORE_ACTIVE'}
          </span>
        </div>

        {/* Orbital Ring Dots */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1">
          <span className={`w-1.5 h-1.5 rounded-full ${isListening ? 'bg-[#ff8a00] animate-ping' : 'bg-[#ff8a00]/40'}`} />
          <span className="w-1 h-1 rounded-full bg-[#ff8a00]/30" />
          <span className="w-1 h-1 rounded-full bg-[#ff8a00]/30" />
        </div>
      </div>
    </div>
  );
};
