import React, { useState } from 'react';
import { Mic, MicOff, X, FileText, Send, Sliders, Activity, Terminal } from 'lucide-react';
import { HudTab, SystemMode, ThemePreset } from '../types';

interface HudControlDockProps {
  isMuted: boolean;
  systemMode: SystemMode;
  currentTab: HudTab;
  onToggleMute: () => void;
  onEndSession: () => void;
  onSelectTab: (tab: HudTab) => void;
  onSendTextMessage: (text: string) => void;
  theme: ThemePreset;
}

export const HudControlDock: React.FC<HudControlDockProps> = ({
  isMuted,
  systemMode,
  currentTab,
  onToggleMute,
  onEndSession,
  onSelectTab,
  onSendTextMessage,
  theme,
}) => {
  const [inputText, setInputText] = useState('');
  const [showInputBar, setShowInputBar] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendTextMessage(inputText.trim());
    setInputText('');
  };

  const themeColors = {
    amber: {
      border: 'border-[#ff8a00]/30 hover:border-[#ff8a00]/80',
      activeBorder: 'border-[#ff8a00]',
      text: 'text-[#ffb77f]',
      activeBg: 'bg-[#ff8a00]/20',
      sendBtn: 'bg-[#ff8a00] text-black hover:bg-[#ffb77f]',
    },
    cyan: {
      border: 'border-[#00e5ff]/30 hover:border-[#00e5ff]/80',
      activeBorder: 'border-[#00e5ff]',
      text: 'text-[#80d8ff]',
      activeBg: 'bg-[#00e5ff]/20',
      sendBtn: 'bg-[#00e5ff] text-black hover:bg-[#80d8ff]',
    },
    emerald: {
      border: 'border-[#00e676]/30 hover:border-[#00e676]/80',
      activeBorder: 'border-[#00e676]',
      text: 'text-[#b9f6ca]',
      activeBg: 'bg-[#00e676]/20',
      sendBtn: 'bg-[#00e676] text-black hover:bg-[#b9f6ca]',
    },
  }[theme];

  return (
    <footer className="w-full pb-6 px-4 md:px-8 flex flex-col items-center gap-3 z-20">
      {/* Optional Tactical Text Command Input Bar */}
      {showInputBar && (
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-lg flex items-center gap-2 bg-[#0e0e0e]/90 border border-[#ff8a00]/30 rounded-lg p-1.5 backdrop-blur-md transition-all duration-300 animate-in fade-in slide-in-from-bottom-2"
        >
          <span className="text-[#ff8a00]/60 pl-2 font-mono text-sm">&gt;</span>
          <input
            type="text"
            id="tactical-command-input"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type tactical command or query..."
            className="flex-1 bg-transparent border-none text-[#e5e2e1] font-mono text-sm focus:outline-none placeholder:text-[#a58c7b]/50 px-2"
            autoFocus
          />
          <button
            type="submit"
            id="btn-submit-command"
            disabled={!inputText.trim() || systemMode === 'PROCESSING'}
            className={`px-3 py-1.5 rounded text-xs font-mono font-bold transition-all ${themeColors.sendBtn} disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      )}

      {/* Main HUD Controls Container (Exact shape & button layout from reference image) */}
      <div className="flex items-center justify-between gap-4 md:gap-6 w-full max-w-sm sm:max-w-md bg-[#141313]/70 border border-[#ff8a00]/20 p-3 sm:p-4 rounded-2xl backdrop-blur-md shadow-[0_4px_30px_rgba(0,0,0,0.8)]">
        {/* Left Action: Mute / Unmute Mic Toggle */}
        <button
          id="btn-toggle-mute"
          onClick={onToggleMute}
          className={`w-12 h-12 rounded-xl border flex items-center justify-center transition-all duration-300 active:scale-95 ${
            isMuted
              ? 'border-rose-500/50 bg-rose-950/30 text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.2)]'
              : `${themeColors.border} ${themeColors.text} bg-[#1c1b1b]/50 hover:bg-[#ff8a00]/10`
          }`}
          title={isMuted ? "Unmute Microphone Uplink" : "Mute Microphone Uplink"}
        >
          {isMuted ? (
            <MicOff className="w-5 h-5" />
          ) : (
            <Mic className="w-5 h-5" />
          )}
        </button>

        {/* Center Action: End Session / Reset Primary Action Button */}
        <button
          id="btn-end-session"
          onClick={onEndSession}
          className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#93000a]/25 border border-[#ffb4ab]/40 flex items-center justify-center text-[#ffb4ab] hover:bg-[#93000a]/40 hover:shadow-[0_0_25px_rgba(255,180,171,0.35)] transition-all duration-300 active:scale-90 group"
          title="Reset Voice Uplink / Interrupt AI"
        >
          <X className="w-7 h-7 sm:w-8 sm:h-8 group-hover:rotate-90 group-hover:scale-110 transition-transform duration-300" />
        </button>

        {/* Right Action: Open Transcripts / Protocol Logs */}
        <button
          id="btn-open-protocols"
          onClick={() => onSelectTab(currentTab === 'protocols' ? 'hud' : 'protocols')}
          className={`w-12 h-12 rounded-xl border flex items-center justify-center transition-all duration-300 active:scale-95 ${
            currentTab === 'protocols'
              ? `${themeColors.activeBorder} ${themeColors.activeBg} ${themeColors.text} shadow-[0_0_15px_rgba(255,138,0,0.25)]`
              : `${themeColors.border} ${themeColors.text} bg-[#1c1b1b]/50 hover:bg-[#ff8a00]/10`
          }`}
          title="View Transcript & Protocol Logs"
        >
          <FileText className="w-5 h-5" />
        </button>
      </div>

      {/* Auxiliary Mode Switchers */}
      <div className="flex items-center gap-1.5 sm:gap-2 mt-1 flex-wrap justify-center">
        <button
          id="tab-hud-mode"
          onClick={() => onSelectTab('hud')}
          className={`px-3 py-1 rounded-lg text-xs font-mono-label transition-all ${
            currentTab === 'hud'
              ? 'bg-[#ff8a00]/20 text-[#ffb77f] border border-[#ff8a00]/50 shadow-[0_0_10px_rgba(255,138,0,0.2)]'
              : 'text-[#a58c7b]/70 hover:text-[#e5e2e1] border border-transparent hover:bg-[#1c1b1b]'
          }`}
        >
          VOICE_HUD
        </button>

        <button
          id="tab-chat-mode"
          onClick={() => onSelectTab('chat')}
          className={`px-3 py-1 rounded-lg text-xs font-mono-label flex items-center gap-1.5 transition-all ${
            currentTab === 'chat'
              ? 'bg-[#ff8a00]/20 text-[#ffb77f] border border-[#ff8a00]/50 shadow-[0_0_10px_rgba(255,138,0,0.2)]'
              : 'text-[#a58c7b]/70 hover:text-[#e5e2e1] border border-transparent hover:bg-[#1c1b1b]'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>NORMAL_CHAT</span>
        </button>

        <button
          id="tab-telemetry-mode"
          onClick={() => onSelectTab('telemetry')}
          className={`px-3 py-1 rounded-lg text-xs font-mono-label flex items-center gap-1.5 transition-all ${
            currentTab === 'telemetry'
              ? 'bg-[#ff8a00]/20 text-[#ffb77f] border border-[#ff8a00]/50 shadow-[0_0_10px_rgba(255,138,0,0.2)]'
              : 'text-[#a58c7b]/70 hover:text-[#e5e2e1] border border-transparent hover:bg-[#1c1b1b]'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>TELEMETRY</span>
        </button>

        <button
          id="tab-tuning-mode"
          onClick={() => onSelectTab('tuning')}
          className={`px-3 py-1 rounded-lg text-xs font-mono-label flex items-center gap-1.5 transition-all ${
            currentTab === 'tuning'
              ? 'bg-[#ff8a00]/20 text-[#ffb77f] border border-[#ff8a00]/50 shadow-[0_0_10px_rgba(255,138,0,0.2)]'
              : 'text-[#a58c7b]/70 hover:text-[#e5e2e1] border border-transparent hover:bg-[#1c1b1b]'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>SETTINGS</span>
        </button>
      </div>
    </footer>
  );
};
