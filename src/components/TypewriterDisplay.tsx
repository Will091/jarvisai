import React, { useEffect, useState, useRef } from 'react';
import { Volume2, Sparkles, Bot, User } from 'lucide-react';
import { SystemMode, ThemePreset } from '../types';

interface TypewriterDisplayProps {
  text: string;
  systemMode: SystemMode;
  theme: ThemePreset;
  onReplayAudio?: () => void;
  isAudioPlaying?: boolean;
  speechRate?: number;
  spokenCharIndex?: number;
}

export const TypewriterDisplay: React.FC<TypewriterDisplayProps> = ({
  text,
  systemMode,
  theme,
  onReplayAudio,
  isAudioPlaying,
  speechRate = 1.12,
  spokenCharIndex,
}) => {
  const [displayedText, setDisplayedText] = useState('');
  const timerRef = useRef<any>(null);

  useEffect(() => {
    if (!text) {
      setDisplayedText('');
      return;
    }

    // If user is speaking in real-time listening mode, update directly
    if (systemMode === 'LISTENING') {
      setDisplayedText(text);
      return;
    }

    // If speech boundary is active during vocalization, match exact word/char position in real-time
    if (isAudioPlaying && typeof spokenCharIndex === 'number' && spokenCharIndex > 0) {
      // Find next space boundary or show up to charIndex + word length for natural lockstep flow
      const nextSpace = text.indexOf(' ', spokenCharIndex);
      const targetEnd = nextSpace !== -1 ? Math.min(text.length, nextSpace + 1) : Math.min(text.length, spokenCharIndex + 8);
      setDisplayedText(text.slice(0, targetEnd));
      return;
    }

    // High-speed synchronized typewriter stream calibrated for fluent speech (~30-36 chars/sec)
    const baseIntervalMs = Math.max(16, Math.round(28 / Math.max(0.8, speechRate)));
    let currentIndex = 0;
    setDisplayedText('');

    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      currentIndex += 2; // Rapid fluent streaming matching F.R.I.D.A.Y. tempo
      if (currentIndex <= text.length) {
        setDisplayedText(text.slice(0, currentIndex));
      } else {
        setDisplayedText(text);
        clearInterval(timerRef.current);
      }
    }, baseIntervalMs);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [text, systemMode, speechRate, spokenCharIndex, isAudioPlaying]);

  const themeStyles = {
    amber: {
      text: 'text-[#ffdcc4]',
      badge: 'bg-[#ff8a00]/15 text-[#ffb77f] border-[#ff8a00]/30',
      caret: 'text-[#ff8a00]',
      container: 'border-[#ff8a00]/25 bg-[#0e0e0e]/85 shadow-[0_0_30px_rgba(255,138,0,0.08)]',
    },
    cyan: {
      text: 'text-[#e0f7fa]',
      badge: 'bg-[#00e5ff]/15 text-[#80d8ff] border-[#00e5ff]/30',
      caret: 'text-[#00e5ff]',
      container: 'border-[#00e5ff]/25 bg-[#0e0e0e]/85 shadow-[0_0_30px_rgba(0,229,255,0.08)]',
    },
    emerald: {
      text: 'text-[#e8f5e9]',
      badge: 'bg-[#00e676]/15 text-[#b9f6ca] border-[#00e676]/30',
      caret: 'text-[#00e676]',
      container: 'border-[#00e676]/25 bg-[#0e0e0e]/85 shadow-[0_0_30px_rgba(0,230,118,0.08)]',
    },
  }[theme];

  const isUserSpeaking = systemMode === 'LISTENING';

  return (
    <div id="transcript-display-container" className="w-full max-w-2xl text-center min-h-[105px] flex flex-col items-center justify-center px-3 relative">
      <div className={`w-full max-w-2xl p-4 sm:p-5 rounded-2xl border ${themeStyles.container} backdrop-blur-md transition-all duration-300 relative group`}>
        {/* Source Badge: Updated to FRIDAY per user request */}
        <div className="flex items-center justify-center gap-2 mb-2">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-mono-label font-bold border uppercase tracking-wider ${themeStyles.badge}`}>
            {isUserSpeaking ? (
              <>
                <User className="w-3 h-3 text-[#ff8a00]" />
                <span>FRIDAY</span>
              </>
            ) : (
              <>
                <Bot className="w-3 h-3 text-[#ff8a00]" />
                <span>FRIDAY_NEURAL_SYNTH</span>
              </>
            )}
          </span>
          {isAudioPlaying && (
            <span className="text-[10px] font-mono-label text-emerald-400 animate-pulse flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
              <span>VOCALIZING</span>
            </span>
          )}
        </div>

        {/* Subtitle / Text Content */}
        <p className={`font-space text-base sm:text-lg md:text-xl font-medium tracking-wide ${themeStyles.text} leading-relaxed select-text`}>
          <span className="opacity-60 mr-1 text-sm font-mono-label select-none">&ldquo;</span>
          {displayedText || (
            <span className="opacity-40 italic font-normal text-sm sm:text-base">
              {systemMode === 'LISTENING'
                ? 'FRIDAY listening... ask any question or speak your command.'
                : 'Boss, all systems are active and standing by. Speak or type below.'}
            </span>
          )}
          <span className="opacity-60 ml-1 text-sm font-mono-label select-none">&rdquo;</span>
          <span className={`inline-block ml-1 animate-pulse font-mono ${themeStyles.caret}`}>|</span>
        </p>

        {/* Vocal Replay Button */}
        {onReplayAudio && displayedText && systemMode !== 'LISTENING' && (
          <div className="mt-3 flex justify-center">
            <button
              onClick={onReplayAudio}
              id="btn-replay-speech"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1c1b1b] border border-[#ff8a00]/30 hover:border-[#ff8a00] text-xs font-mono-label text-[#ffb77f] transition-all hover:scale-105 active:scale-95 shadow-sm"
              title="Vocalize this response"
            >
              <Volume2 className={`w-3.5 h-3.5 ${isAudioPlaying ? 'animate-bounce text-[#ff8a00]' : ''}`} />
              <span>{isAudioPlaying ? 'SPEAKING...' : 'REPLAY VOCAL'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
