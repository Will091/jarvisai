import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Mic,
  Volume2,
  Copy,
  Check,
  Trash2,
  Bot,
  User,
  Terminal,
  Radio,
  ArrowDown
} from 'lucide-react';
import { TranscriptMessage, SystemMode, ThemePreset } from '../types';

interface ChatTerminalViewProps {
  messages: TranscriptMessage[];
  systemMode: SystemMode;
  isMuted: boolean;
  onSendMessage: (text: string) => void;
  onToggleVoiceMode: () => void;
  onReplayAudio: (text: string) => void;
  onClearChat: () => void;
  theme: ThemePreset;
  activeSpeechText?: string;
}

export const ChatTerminalView: React.FC<ChatTerminalViewProps> = ({
  messages,
  systemMode,
  isMuted,
  onSendMessage,
  onToggleVoiceMode,
  onReplayAudio,
  onClearChat,
  theme,
}) => {
  const [inputText, setInputText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isProcessing = systemMode === 'PROCESSING';

  // Auto-scroll to bottom on new messages
  const scrollToBottom = (smooth = true) => {
    messagesEndRef.current?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
  };

  useEffect(() => {
    scrollToBottom(true);
  }, [messages, isProcessing]);

  // Track scroll position for "scroll to bottom" helper button
  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
    setShowScrollBottom(!isNearBottom);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || isProcessing) return;
    onSendMessage(inputText.trim());
    setInputText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const themeStyles = {
    amber: {
      primaryText: 'text-[#ffb77f]',
      aiBubble: 'bg-[#141313] border-[#ff8a00]/30 shadow-[0_0_25px_rgba(255,138,0,0.06)]',
      userBubble: 'bg-[#1c1b1b] border-[#a58c7b]/30',
      sendBtn: 'bg-[#ff8a00] text-black hover:bg-[#ffdcc4] shadow-[0_0_15px_rgba(255,138,0,0.3)]',
    },
    cyan: {
      primaryText: 'text-[#80d8ff]',
      aiBubble: 'bg-[#141313] border-[#00e5ff]/30 shadow-[0_0_25px_rgba(0,229,255,0.06)]',
      userBubble: 'bg-[#1c1b1b] border-[#80d8ff]/20',
      sendBtn: 'bg-[#00e5ff] text-black hover:bg-[#80d8ff] shadow-[0_0_15px_rgba(0,229,255,0.3)]',
    },
    emerald: {
      primaryText: 'text-[#b9f6ca]',
      aiBubble: 'bg-[#141313] border-[#00e676]/30 shadow-[0_0_25px_rgba(0,230,118,0.06)]',
      userBubble: 'bg-[#1c1b1b] border-[#b9f6ca]/20',
      sendBtn: 'bg-[#00e676] text-black hover:bg-[#b9f6ca] shadow-[0_0_15px_rgba(0,230,118,0.3)]',
    },
  }[theme];

  return (
    <div className="w-full max-w-3xl mx-auto h-[calc(100vh-140px)] sm:h-[calc(100vh-160px)] flex flex-col gap-3 px-2 sm:px-4 py-2 animate-in fade-in zoom-in-95 duration-200">
      {/* Sleek Chat Header */}
      <div className="flex items-center justify-between px-3 sm:px-4 py-2.5 bg-[#141313]/90 border border-[#ff8a00]/20 rounded-xl backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#ff8a00]/15 border border-[#ff8a00]/40 flex items-center justify-center text-[#ffb77f]">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-space text-sm sm:text-base font-bold text-[#ffb77f] tracking-wide">
              F.R.I.D.A.Y. INTERFACE
            </h2>
            <p className="font-mono-label text-[10px] text-[#ddc1ae]/60">
              FEMALE DIGITAL ASSISTANT • DUAL VOICE &amp; TEXT
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={onToggleVoiceMode}
            className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#1c1b1b] border border-[#ff8a00]/30 hover:border-[#ff8a00] text-[#ffb77f] font-mono-label text-xs flex items-center gap-1.5 transition-all hover:bg-[#ff8a00]/10 active:scale-95"
            title="Switch to Fullscreen Voice HUD"
          >
            <Radio className="w-3.5 h-3.5 text-[#ff8a00]" />
            <span className="hidden sm:inline">VOICE_HUD</span>
          </button>

          <button
            onClick={onClearChat}
            disabled={messages.length === 0}
            className="p-1.5 sm:p-2 rounded-lg bg-[#1c1b1b] border border-[#a58c7b]/20 hover:border-rose-500/50 text-[#ddc1ae]/70 hover:text-rose-300 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            title="Clear Chat History"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto pr-1 flex flex-col gap-3.5 sm:gap-4 p-3 sm:p-4 bg-[#0e0e0e]/80 border border-[#ff8a00]/15 rounded-2xl relative backdrop-blur-sm"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 gap-3 my-auto">
            <div className="w-14 h-14 rounded-2xl bg-[#141313] border border-[#ff8a00]/30 flex items-center justify-center text-[#ffb77f]">
              <Terminal className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-space text-base font-bold text-[#ffb77f]">
                F.R.I.D.A.Y. ONLINE
              </h3>
              <p className="font-body text-xs text-[#ddc1ae]/70 max-w-sm mt-1">
                Type an inquiry or speak via microphone to interact with F.R.I.D.A.Y.
              </p>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col gap-1 max-w-[92%] sm:max-w-[85%] ${
                msg.role === 'user' ? 'self-end items-end' : 'self-start items-start'
              }`}
            >
              {/* Sender & Timestamp */}
              <div className="flex items-center gap-1.5 px-1 text-[10px] sm:text-[11px] font-mono-label text-[#ddc1ae]/50">
                <span className="flex items-center gap-1 font-bold text-[#ffb77f]/90">
                  {msg.role === 'user' ? (
                    <>
                      <User className="w-3 h-3" />
                      YOU
                    </>
                  ) : (
                    <>
                      <Bot className="w-3 h-3 text-[#ff8a00]" />
                      F.R.I.D.A.Y.
                    </>
                  )}
                </span>
                <span>•</span>
                <span>{msg.timestamp}</span>
              </div>

              {/* Message Bubble */}
              <div
                className={`p-3 sm:p-4 rounded-2xl border text-sm sm:text-base leading-relaxed break-words relative group ${
                  msg.role === 'user'
                    ? `${themeStyles.userBubble} text-[#e5e2e1] rounded-tr-sm`
                    : `${themeStyles.aiBubble} text-[#ffdcc4] rounded-tl-sm`
                }`}
              >
                <div className="whitespace-pre-wrap font-body selection:bg-[#ff8a00]/40">
                  {msg.text}
                </div>

                {/* Hover Actions */}
                <div className="mt-2 pt-1.5 border-t border-[#ff8a00]/10 flex items-center justify-end gap-2 text-xs font-mono-label">
                  {msg.role === 'ai' && (
                    <button
                      onClick={() => onReplayAudio(msg.text)}
                      className="p-1 rounded hover:bg-[#ff8a00]/20 text-[#ffb77f] transition-all flex items-center gap-1 text-[11px]"
                      title="Vocalize this response"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>SPEAK</span>
                    </button>
                  )}

                  <button
                    onClick={() => handleCopy(msg.id, msg.text)}
                    className="p-1 rounded hover:bg-[#ff8a00]/20 text-[#ddc1ae]/70 hover:text-[#ffb77f] transition-all flex items-center gap-1 text-[11px]"
                    title="Copy text"
                  >
                    {copiedId === msg.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400 text-[10px]">COPIED</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>COPY</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))
        )}

        {/* Processing Indicator */}
        {isProcessing && (
          <div className="flex flex-col gap-1 max-w-[85%] self-start items-start animate-in fade-in duration-200">
            <div className="p-3 sm:p-3.5 rounded-2xl rounded-tl-sm bg-[#141313] border border-[#ff8a00]/40 flex items-center gap-2 text-sm text-[#ffb77f]">
              <span className="w-2 h-2 rounded-full bg-[#ff8a00] animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 rounded-full bg-[#ff8a00] animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 rounded-full bg-[#ff8a00] animate-bounce" style={{ animationDelay: '300ms' }} />
              <span className="font-mono text-xs ml-2 opacity-70">Synthesizing response...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Floating Scroll to Bottom Button */}
      {showScrollBottom && (
        <button
          onClick={() => scrollToBottom(true)}
          className="self-center -mt-10 mb-2 z-30 px-3 py-1 rounded-full bg-[#1c1b1b]/95 border border-[#ff8a00]/40 text-[#ffb77f] font-mono-label text-xs flex items-center gap-1 shadow-lg hover:bg-[#ff8a00]/20 transition-all"
        >
          <ArrowDown className="w-3.5 h-3.5" />
          <span>LATEST</span>
        </button>
      )}

      {/* Chat Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-2 bg-[#141313] border border-[#ff8a00]/30 rounded-2xl p-2 sm:p-2.5 backdrop-blur-md relative focus-within:border-[#ff8a00] focus-within:shadow-[0_0_20px_rgba(255,138,0,0.15)] transition-all"
      >
        <span className="text-[#ff8a00]/70 font-mono text-sm pl-2 pb-2 select-none">&gt;</span>

        <textarea
          ref={textareaRef}
          value={inputText}
          onChange={(e) => {
            setInputText(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
          }}
          onKeyDown={handleKeyDown}
          placeholder="Message F.R.I.D.A.Y. (Shift+Enter for newline)..."
          rows={1}
          className="flex-1 bg-transparent border-none text-[#e5e2e1] font-body text-sm sm:text-base focus:outline-none placeholder:text-[#a58c7b]/50 resize-none py-1.5 max-h-32 selection:bg-[#ff8a00]/40"
        />

        <button
          type="button"
          onClick={onToggleVoiceMode}
          className={`p-2 rounded-xl border transition-all ${
            !isMuted
              ? 'bg-[#ff8a00]/20 border-[#ff8a00] text-[#ffb77f] animate-pulse'
              : 'bg-[#1c1b1b] border-[#ff8a00]/20 text-[#a58c7b]/70 hover:text-[#ffb77f] hover:border-[#ff8a00]/50'
          }`}
          title={isMuted ? "Speak voice message" : "Microphone active - click to switch to HUD"}
        >
          <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <button
          type="submit"
          disabled={!inputText.trim() || isProcessing}
          className={`p-2 sm:px-4 sm:py-2 rounded-xl font-mono-label text-xs font-bold flex items-center justify-center gap-1.5 transition-all duration-200 active:scale-95 ${
            themeStyles.sendBtn
          } disabled:opacity-30 disabled:cursor-not-allowed disabled:shadow-none`}
          title="Send command"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">SEND</span>
        </button>
      </form>
    </div>
  );
};
