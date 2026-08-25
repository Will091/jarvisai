import React from 'react';
import { Terminal, Shield, Zap, Radio, Sparkles } from 'lucide-react';
import { ThemePreset } from '../types';

interface QuickCommandPaletteProps {
  onSelectCommand: (command: string) => void;
  theme: ThemePreset;
}

export const QuickCommandPalette: React.FC<QuickCommandPaletteProps> = ({
  onSelectCommand,
  theme,
}) => {
  const commands = [
    { label: 'SYSTEM_DIAGNOSTIC', text: 'Initiate system diagnostic and calibration sequence' },
    { label: 'STATUS_REPORT', text: 'Provide comprehensive status report on neural cores and telemetry uplink' },
    { label: 'SECURITY_ALPHA', text: 'Verify AES-256 cipher encryption and secure handshake parameters' },
    { label: 'THERMAL_SWEEP', text: 'Perform core thermal scan and quantum buffer frequency sweep' },
  ];

  return (
    <div className="w-full max-w-2xl px-4 flex flex-wrap items-center justify-center gap-2 select-none opacity-80 hover:opacity-100 transition-opacity">
      <span className="font-mono-label text-[10px] text-[#a58c7b]/60 uppercase tracking-widest mr-1">
        QUICK_DIRECTIVES:
      </span>
      {commands.map((cmd, idx) => (
        <button
          key={idx}
          onClick={() => onSelectCommand(cmd.text)}
          className="px-2.5 py-1 rounded-md bg-[#141313]/90 hover:bg-[#ff8a00]/15 border border-[#ff8a00]/25 hover:border-[#ff8a00]/70 font-mono-label text-[11px] text-[#ffb77f] hover:text-[#ffdcc4] transition-all hover:scale-105 active:scale-95 shadow-sm"
        >
          {cmd.label}
        </button>
      ))}
    </div>
  );
};
