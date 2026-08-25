import React, { useState } from 'react';
import { FileText, Download, Trash2, Volume2, User, Bot, Clock, Search } from 'lucide-react';
import { TranscriptMessage, ThemePreset } from '../types';

interface ProtocolLogsViewProps {
  messages: TranscriptMessage[];
  onReplayMessage: (text: string) => void;
  onClearLogs: () => void;
  theme: ThemePreset;
}

export const ProtocolLogsView: React.FC<ProtocolLogsViewProps> = ({
  messages,
  onReplayMessage,
  onClearLogs,
  theme,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = messages.filter((m) =>
    m.text.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleExport = () => {
    const textData = messages
      .map(
        (m) =>
          `[${m.timestamp}] [${m.role.toUpperCase()}] (Latency: ${
            m.telemetrySnapshot?.latency ?? 12
          }ms)\n${m.text}\n`
      )
      .join('\n---\n\n');
    const blob = new Blob([textData], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AETHER_PROTOCOL_LOG_${new Date().toISOString().slice(0, 10)}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-4 flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ff8a00]/20 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#ff8a00]" />
            <h2 className="font-space text-xl md:text-2xl font-bold tracking-tight text-[#ffb77f]">
              ACOUSTIC PROTOCOL &amp; TRANSCRIPT ARCHIVE
            </h2>
          </div>
          <p className="font-mono-label text-xs text-[#ddc1ae]/70 mt-1 uppercase">
            IMMUTABLE VOCAL LOGS • TELEMETRY ATTACHED
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            disabled={messages.length === 0}
            className="px-3 py-1.5 rounded-lg bg-[#1c1b1b] border border-[#ff8a00]/30 hover:border-[#ff8a00] text-[#ffb77f] font-mono-label text-xs flex items-center gap-1.5 transition-all hover:bg-[#ff8a00]/10 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95"
            title="Download protocol text file"
          >
            <Download className="w-3.5 h-3.5" />
            <span>EXPORT_LOGS</span>
          </button>
          <button
            onClick={onClearLogs}
            disabled={messages.length === 0}
            className="px-3 py-1.5 rounded-lg bg-rose-950/20 border border-rose-500/30 hover:border-rose-500 text-rose-300 font-mono-label text-xs flex items-center gap-1.5 transition-all hover:bg-rose-950/40 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95"
            title="Purge session log buffer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>CLEAR</span>
          </button>
        </div>
      </div>

      {/* Search Filter */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#a58c7b]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Filter protocols by keyword..."
          className="w-full pl-10 pr-4 py-2 bg-[#141313] border border-[#ff8a00]/20 focus:border-[#ff8a00] rounded-xl text-sm font-mono text-[#e5e2e1] focus:outline-none placeholder:text-[#a58c7b]/50"
        />
      </div>

      {/* Messages Feed */}
      <div className="flex flex-col gap-3 max-h-[60vh] overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-[#ff8a00]/20 rounded-2xl bg-[#141313]/50">
            <p className="font-mono-label text-sm text-[#ddc1ae]/60">
              NO PROTOCOL ENTRIES RECORDED IN CURRENT SESSION
            </p>
            <p className="font-body text-xs text-[#a58c7b]/50 mt-1">
              Speak or execute a tactical query from the HUD view to record uplinks.
            </p>
          </div>
        ) : (
          filtered.map((msg) => (
            <div
              key={msg.id}
              className={`p-4 rounded-xl border transition-all ${
                msg.role === 'user'
                  ? 'bg-[#1c1b1b]/80 border-[#a58c7b]/20 ml-4 sm:ml-12'
                  : 'bg-[#141313] border-[#ff8a00]/30 mr-4 sm:mr-12 shadow-[0_0_20px_rgba(255,138,0,0.05)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#ff8a00]/10 pb-2 mb-2">
                <div className="flex items-center gap-2">
                  {msg.role === 'user' ? (
                    <div className="w-6 h-6 rounded-md bg-[#2a2a2a] flex items-center justify-center text-[#ddc1ae]">
                      <User className="w-3.5 h-3.5" />
                    </div>
                  ) : (
                    <div className="w-6 h-6 rounded-md bg-[#ff8a00]/20 flex items-center justify-center text-[#ff8a00]">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                  )}
                  <span className="font-mono-label text-xs font-bold text-[#ffb77f]">
                    {msg.role === 'user' ? 'OPERATOR_VOCAL_INPUT' : 'J.A.R.V.I.S. SYNTHESIS'}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-[11px] font-mono-label text-[#ddc1ae]/50">
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{msg.timestamp}</span>
                  </div>
                  {msg.telemetrySnapshot && (
                    <span className="text-[#ff8a00]/80">
                      {msg.telemetrySnapshot.latency}ms • {msg.telemetrySnapshot.encryption}
                    </span>
                  )}
                </div>
              </div>

              <p className="font-body text-sm md:text-base text-[#e5e2e1] leading-relaxed">
                {msg.text}
              </p>

              {msg.role === 'ai' && (
                <div className="mt-3 flex justify-end">
                  <button
                    onClick={() => onReplayMessage(msg.text)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#1c1b1b] border border-[#ff8a00]/20 hover:border-[#ff8a00]/60 text-xs font-mono-label text-[#ffb77f] transition-all hover:bg-[#ff8a00]/10 active:scale-95"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#ff8a00]" />
                    <span>SYNTHESIZE_AUDIO</span>
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
