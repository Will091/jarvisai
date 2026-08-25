import React, { useState, useEffect } from 'react';
import { Activity, Cpu, Shield, Zap, Radio, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { SubsystemStatus, TelemetryData, ThemePreset } from '../types';

interface TelemetryViewProps {
  telemetry: TelemetryData;
  theme: ThemePreset;
  onRunDiagnostics: () => void;
}

export const TelemetryView: React.FC<TelemetryViewProps> = ({
  telemetry,
  theme,
  onRunDiagnostics,
}) => {
  const [subsystems, setSubsystems] = useState<SubsystemStatus[]>([
    {
      name: 'NEURAL_SYNTHESIS_CORE',
      status: 'NOMINAL',
      metricKey: 'LOAD',
      metricValue: telemetry.cpuLoad || '34.2%',
      secondary: '2.4 GHz Clock • Matrix Dim 4096',
      healthPercent: 98,
    },
    {
      name: 'ACOUSTIC_FREQUENCY_ARRAY',
      status: 'ONLINE',
      metricKey: 'SENSITIVITY',
      metricValue: '98.4%',
      secondary: 'SNR: +48.2 dB • Dual Beamforming',
      healthPercent: 99,
    },
    {
      name: 'QUANTUM_BUFFER_BUS',
      status: 'OPTIMAL',
      metricKey: 'THROUGHPUT',
      metricValue: '128.4 GB/s',
      secondary: `Latency: ${telemetry.latency}ms • Frame Jitter < 0.1ms`,
      healthPercent: 100,
    },
    {
      name: 'CIPHER_SUBSYSTEM_AES256',
      status: 'LOCKED',
      metricKey: 'INTEGRITY',
      metricValue: '100%',
      secondary: `${telemetry.encryption} • Ephemeral Session Keys: 4`,
      healthPercent: 100,
    },
    {
      name: 'OPTICAL_TELEMETRY_ENGINE',
      status: 'ONLINE',
      metricKey: 'RENDER_RATE',
      metricValue: '60.0 FPS',
      secondary: 'Hardware Acceleration Active',
      healthPercent: 97,
    },
    {
      name: 'SUB-VOCAL_DETECTION_GRID',
      status: 'NOMINAL',
      metricKey: 'HARMONICS',
      metricValue: telemetry.frequency || '432.0 Hz',
      secondary: 'Noise Floor: -74 dBV • Auto Gain Enabled',
      healthPercent: 96,
    },
  ]);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    onRunDiagnostics();
    setTimeout(() => {
      setIsRefreshing(false);
    }, 800);
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-4 flex flex-col gap-6 animate-in fade-in zoom-in-95 duration-300">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ff8a00]/20 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ff8a00] animate-ping" />
            <h2 className="font-space text-xl md:text-2xl font-bold tracking-tight text-[#ffb77f]">
              AETHER CORE TELEMETRY MATRIX
            </h2>
          </div>
          <p className="font-mono-label text-xs text-[#ddc1ae]/70 mt-1 uppercase">
            LIVE SUBSYSTEM STATUS • VECTOR TELEMETRY ARCHITECTURE
          </p>
        </div>

        <button
          onClick={handleRefresh}
          className="self-start sm:self-auto px-3.5 py-2 rounded-lg bg-[#1c1b1b] border border-[#ff8a00]/30 hover:border-[#ff8a00] text-[#ffb77f] font-mono-label text-xs flex items-center gap-2 transition-all hover:bg-[#ff8a00]/10 active:scale-95"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>RUN_DIAGNOSTIC_SWEEP</span>
        </button>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-[#141313] border border-[#ff8a00]/20 rounded-xl p-3 flex flex-col gap-1 relative overflow-hidden">
          <div className="flex items-center justify-between text-[#ddc1ae]/60 font-mono-label text-[11px]">
            <span>UPLINK_LATENCY</span>
            <Activity className="w-3.5 h-3.5 text-[#ff8a00]" />
          </div>
          <div className="font-space text-2xl font-bold text-[#ffb77f]">
            {telemetry.latency}<span className="text-sm font-mono text-[#ddc1ae]/70 ml-1">ms</span>
          </div>
          <div className="text-[10px] font-mono-label text-emerald-400">OPTIMAL RANGE (&lt;20ms)</div>
        </div>

        <div className="bg-[#141313] border border-[#ff8a00]/20 rounded-xl p-3 flex flex-col gap-1 relative overflow-hidden">
          <div className="flex items-center justify-between text-[#ddc1ae]/60 font-mono-label text-[11px]">
            <span>CORE_TEMPERATURE</span>
            <Zap className="w-3.5 h-3.5 text-[#ff8a00]" />
          </div>
          <div className="font-space text-2xl font-bold text-[#ffb77f]">
            {telemetry.coreTemp}
          </div>
          <div className="text-[10px] font-mono-label text-emerald-400">THERMAL HEADROOM 100%</div>
        </div>

        <div className="bg-[#141313] border border-[#ff8a00]/20 rounded-xl p-3 flex flex-col gap-1 relative overflow-hidden">
          <div className="flex items-center justify-between text-[#ddc1ae]/60 font-mono-label text-[11px]">
            <span>CIPHER_ENCRYPTION</span>
            <Shield className="w-3.5 h-3.5 text-[#ff8a00]" />
          </div>
          <div className="font-space text-2xl font-bold text-[#ffb77f]">
            {telemetry.encryption}
          </div>
          <div className="text-[10px] font-mono-label text-emerald-400">HARDENED TUNNEL</div>
        </div>

        <div className="bg-[#141313] border border-[#ff8a00]/20 rounded-xl p-3 flex flex-col gap-1 relative overflow-hidden">
          <div className="flex items-center justify-between text-[#ddc1ae]/60 font-mono-label text-[11px]">
            <span>NEURAL_LOAD</span>
            <Cpu className="w-3.5 h-3.5 text-[#ff8a00]" />
          </div>
          <div className="font-space text-2xl font-bold text-[#ffb77f]">
            {telemetry.cpuLoad}
          </div>
          <div className="text-[10px] font-mono-label text-emerald-400">BALANCED THREADS</div>
        </div>
      </div>

      {/* Subsystem Matrix Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {subsystems.map((sub, idx) => (
          <div
            key={idx}
            className="bg-[#141313]/90 border border-[#ff8a00]/15 hover:border-[#ff8a00]/40 rounded-xl p-4 flex flex-col gap-2.5 transition-all group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff8a00]" />
                <span className="font-mono-label text-xs font-semibold tracking-wider text-[#ffdcc4]">
                  {sub.name}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono-label font-bold bg-emerald-950/40 text-emerald-300 border border-emerald-500/30">
                {sub.status}
              </span>
            </div>

            <div className="flex items-baseline justify-between pt-1 border-t border-[#ff8a00]/10">
              <span className="text-xs font-mono-label text-[#a58c7b]/70">{sub.metricKey}:</span>
              <span className="font-space text-base font-bold text-[#ffb77f]">{sub.metricValue}</span>
            </div>

            {/* Health Bar */}
            <div className="w-full bg-[#0e0e0e] rounded-full h-1.5 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#ff8a00] to-[#ffb77f]"
                style={{ width: `${sub.healthPercent}%` }}
              />
            </div>

            <div className="text-[11px] font-mono-label text-[#ddc1ae]/60">
              {sub.secondary}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
