import React, { useEffect, useRef } from 'react';
import { SystemMode, ThemePreset } from '../types';
import { getSharedAudioAnalyser } from '../utils/audioSynth';

interface AudioVisualizerProps {
  systemMode: SystemMode;
  isMuted: boolean;
  audioLevel: number;
  isAudioPlaying?: boolean;
  currentTranscript?: string;
  spokenCharIndex?: number;
  speechRate?: number;
  theme: ThemePreset;
  onToggleMic?: () => void;
}

interface Particle3D {
  x: number;
  y: number;
  z: number;
  size: number;
  speed: number;
  angle: number;
  radius: number;
  elevation: number;
  alpha: number;
  colorOffset: number;
}

interface ArcFilament {
  startAngle: number;
  endAngle: number;
  radius: number;
  speed: number;
  alpha: number;
  width: number;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  systemMode,
  isMuted,
  audioLevel,
  isAudioPlaying = false,
  speechRate = 0.95,
  theme,
  onToggleMic,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isSpeaking = isAudioPlaying || systemMode === 'TRANSMITTING';

  // Palette calibrated precisely for J.A.R.V.I.S. Cinematic HUD Energy
  const themeColors = {
    amber: {
      primary: '#ff8a00',
      secondary: '#ffb52e',
      highlight: '#ffd36a',
      glow: 'rgba(255, 138, 0, ',
      border: 'border-[#ff8a00]/30',
      badge: 'bg-[#ff8a00]/10 text-[#ffb52e] border-[#ff8a00]/30',
      textAccent: 'text-[#ffb52e]',
      coreGlow: 'rgba(255, 181, 46, 0.95)',
    },
    cyan: {
      primary: '#00e5ff',
      secondary: '#80d8ff',
      highlight: '#e0f7fa',
      glow: 'rgba(0, 229, 255, ',
      border: 'border-[#00e5ff]/30',
      badge: 'bg-[#00e5ff]/10 text-[#80d8ff] border-[#00e5ff]/30',
      textAccent: 'text-[#80d8ff]',
      coreGlow: 'rgba(0, 229, 255, 0.95)',
    },
    emerald: {
      primary: '#00e676',
      secondary: '#b9f6ca',
      highlight: '#e8f5e9',
      glow: 'rgba(0, 230, 118, ',
      border: 'border-[#00e676]/30',
      badge: 'bg-[#00e676]/10 text-[#b9f6ca] border-[#00e676]/30',
      textAccent: 'text-[#b9f6ca]',
      coreGlow: 'rgba(0, 230, 118, 0.95)',
    },
  }[theme];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = 460);
    let height = (canvas.height = 460);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Responsive Canvas Resize Observer
    const resizeCanvas = () => {
      if (containerRef.current && canvas) {
        const rect = containerRef.current.getBoundingClientRect();
        const displayWidth = Math.min(520, Math.max(300, rect.width - 24));
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = displayWidth * dpr;
        canvas.height = displayWidth * dpr;
        canvas.style.width = `${displayWidth}px`;
        canvas.style.height = `${displayWidth}px`;
        ctx.scale(dpr, dpr);
        width = displayWidth;
        height = displayWidth;
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Dynamic particle count based on screen width
    const isMobile = window.innerWidth < 640;
    const isTablet = window.innerWidth < 1024 && !isMobile;
    const particleCount = prefersReducedMotion ? 40 : isMobile ? 80 : isTablet ? 140 : 220;

    // 3D Holographic Particle Field
    const particles: Particle3D[] = Array.from({ length: particleCount }, () => {
      const radius = 30 + Math.random() * 95;
      const angle = Math.random() * Math.PI * 2;
      const elevation = (Math.random() - 0.5) * Math.PI * 0.92;
      return {
        x: 0,
        y: 0,
        z: 0,
        size: 0.8 + Math.random() * 2.4,
        speed: (0.006 + Math.random() * 0.018) * (Math.random() > 0.5 ? 1 : -1),
        angle,
        radius,
        elevation,
        alpha: 0.3 + Math.random() * 0.7,
        colorOffset: Math.random(),
      };
    });

    // Dynamic Plasma Energy Arcs
    const energyArcs: ArcFilament[] = Array.from({ length: 7 }, (_, i) => ({
      startAngle: Math.random() * Math.PI * 2,
      endAngle: Math.random() * Math.PI * 2,
      radius: 0.45 + i * 0.08,
      speed: (0.2 + Math.random() * 0.4) * (i % 2 === 0 ? 1 : -1),
      alpha: 0.4 + Math.random() * 0.5,
      width: 1 + Math.random() * 1.5,
    }));

    // 64 Radial Waveform Spectrum Bars with Peak Decay
    const numRadialBars = 64;
    const radialBarHeights = new Array(numRadialBars).fill(3);
    const radialPeaks = new Array(numRadialBars).fill(3);

    let phase = 0;
    let rotationAngle = 0;
    let innerRingAngle = 0;
    let outerRingAngle = 0;
    let smoothedEnergy = 0.08;
    let lastTime = performance.now();

    // FFT frequency buffer from Web Audio API Analyser
    const freqDataBuffer = new Uint8Array(128);

    const render = (now: number) => {
      const delta = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      // 1. Fetch Real-Time FFT Data from Web Audio Analyser ONLY when speaking
      let overallAmp = 0;
      if (isSpeaking) {
        const analyser = getSharedAudioAnalyser();
        if (analyser) {
          try {
            analyser.getByteFrequencyData(freqDataBuffer);
            let sumTotal = 0;
            for (let i = 0; i < 128; i++) sumTotal += freqDataBuffer[i];
            overallAmp = sumTotal / (128 * 255);
          } catch (e) {}
        }
      }

      // Compute Target Energy State & Reactive High-Frequency Vibration
      let targetEnergy = 0.06;
      const rateMultiplier = Math.max(0.7, Math.min(1.4, speechRate));

      // ONLY move spectrum when J.A.R.V.I.S. wants to talk (isSpeaking), otherwise stay completely still
      let vibrationX = 0;
      let vibrationY = 0;

      if (isSpeaking) {
        // High-energy vibration: acoustic bounce + rapid micro-harmonic oscillation
        const voicePacing = 0.55 + 0.45 * Math.sin(phase * 6.5) * Math.cos(phase * 3.8);
        const acousticBounce = overallAmp > 0.02 ? overallAmp * 2.4 : voicePacing * 0.85;
        targetEnergy = Math.min(1.0, 0.55 + acousticBounce * 0.45 + (Math.random() - 0.5) * 0.12);

        // Sub-pixel to 3px dynamic holographic vibration jitter on speech resonance
        const jitterMagnitude = (0.8 + smoothedEnergy * 2.4) * (prefersReducedMotion ? 0.2 : 1.0);
        vibrationX = (Math.sin(now * 0.045) + Math.cos(now * 0.082)) * jitterMagnitude;
        vibrationY = (Math.cos(now * 0.052) + Math.sin(now * 0.076)) * jitterMagnitude;

        // Phase and rotation increments ONLY occur during speech
        const motionScale = prefersReducedMotion ? 0.3 : 1.0;
        phase += delta * 7.5 * rateMultiplier * motionScale;
        rotationAngle += delta * 1.25 * motionScale;
        innerRingAngle -= delta * 1.8 * motionScale;
        outerRingAngle += delta * 0.9 * motionScale;
      } else {
        // Quiescent, calm, stationary resting state (zero movement before speaking)
        targetEnergy = 0.06;
      }

      // Smooth Easing Interpolation
      smoothedEnergy += (targetEnergy - smoothedEnergy) * Math.min(1, delta * (isSpeaking ? 18 : 6));
      const activeEnergy = Math.max(0.04, Math.min(1.0, smoothedEnergy));

      ctx.clearRect(0, 0, width, height);

      const centerX = width / 2 + vibrationX;
      const centerY = height / 2 + vibrationY;
      const baseRadius = Math.min(width, height) * 0.38;

      // ==========================================
      // AMBIENT BACKGROUND RADIAL ENERGY CORONA
      // ==========================================
      const bgRadial = ctx.createRadialGradient(
        centerX,
        centerY,
        baseRadius * 0.05,
        centerX,
        centerY,
        baseRadius * (1.1 + activeEnergy * 0.3)
      );
      bgRadial.addColorStop(0, `${themeColors.glow}${isSpeaking ? 0.45 : 0.12})`);
      bgRadial.addColorStop(0.5, `${themeColors.glow}${isSpeaking ? 0.18 : 0.03})`);
      bgRadial.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bgRadial;
      ctx.beginPath();
      ctx.arc(centerX, centerY, baseRadius * 1.4, 0, Math.PI * 2);
      ctx.fill();

      // ==========================================
      // LAYER 2: INNER & CONCENTRIC HUD RINGS
      // ==========================================
      const caliperRadius = baseRadius * 1.06;
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(rotationAngle * 0.2);

      const totalSegments = 48;
      for (let i = 0; i < totalSegments; i++) {
        const segAngle = (i / totalSegments) * Math.PI * 2;
        const isMajor = i % 4 === 0;
        const isOctant = i % 6 === 0;
        const tickLength = isOctant ? (isSpeaking ? 14 : 7) : isMajor ? 5 : 2.5;
        const tickAlpha = isOctant ? (isSpeaking ? 0.85 : 0.4) : isMajor ? (isSpeaking ? 0.5 : 0.25) : 0.15;

        ctx.strokeStyle = `${themeColors.glow}${tickAlpha})`;
        ctx.lineWidth = isOctant ? 1.6 : 1;

        ctx.beginPath();
        ctx.moveTo(Math.cos(segAngle) * caliperRadius, Math.sin(segAngle) * caliperRadius);
        ctx.lineTo(
          Math.cos(segAngle) * (caliperRadius + tickLength),
          Math.sin(segAngle) * (caliperRadius + tickLength)
        );
        ctx.stroke();
      }
      ctx.restore();

      // Concentric Dashed Radar Tracks
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(innerRingAngle * 0.4);
      ctx.strokeStyle = `${themeColors.glow}${isSpeaking ? 0.5 : 0.2})`;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius * 0.82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // ==========================================
      // LAYER 5: 360° RADIAL FREQUENCY SPECTRUM BARS
      // ==========================================
      const innerWaveRadius = baseRadius * 0.60;
      const maxWaveHeight = baseRadius * 0.44;

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(rotationAngle * 0.25);

      for (let i = 0; i < numRadialBars; i++) {
        const barAngle = (i / numRadialBars) * Math.PI * 2;
        const normIndex = i / numRadialBars;

        const f1 = Math.exp(-Math.pow((normIndex - 0.25) * 6, 2));
        const f2 = Math.exp(-Math.pow((normIndex - 0.75) * 6, 2));
        const fCenter = Math.sin(normIndex * Math.PI);

        let targetH = 2.5;
        if (isSpeaking) {
          // Dynamic acoustic vibration burst ONLY when speaking
          const harmonicJitter = (Math.sin(phase * 12 + i * 1.5) * 0.45 + Math.cos(now * 0.03 + i)) * (0.5 + activeEnergy);
          const waveVar = Math.sin(phase * 6 + i * 0.6) * 0.5 + Math.cos(phase * 9 - i * 0.9) * 0.4;
          targetH = 6 + (fCenter * 0.5 + f1 * 0.45 + f2 * 0.35) * activeEnergy * maxWaveHeight * (0.80 + 0.35 * waveVar) + harmonicJitter * 6;
        } else {
          // Stationary quiescent baseline before speaking
          targetH = 2.5;
        }

        // Smooth transition
        radialBarHeights[i] += (targetH - radialBarHeights[i]) * (isSpeaking ? 0.55 : 0.15);
        const curH = radialBarHeights[i];

        if (curH >= radialPeaks[i]) {
          radialPeaks[i] = curH;
        } else {
          radialPeaks[i] = Math.max(2.5, radialPeaks[i] - delta * 45);
        }

        const barStartX = Math.cos(barAngle) * innerWaveRadius;
        const barStartY = Math.sin(barAngle) * innerWaveRadius;
        const barEndX = Math.cos(barAngle) * (innerWaveRadius + curH);
        const barEndY = Math.sin(barAngle) * (innerWaveRadius + curH);

        // Gradient for Radial Spike
        const spikeGrad = ctx.createLinearGradient(barStartX, barStartY, barEndX, barEndY);
        spikeGrad.addColorStop(0, `${themeColors.glow}${isSpeaking ? 0.3 : 0.1})`);
        spikeGrad.addColorStop(0.6, themeColors.primary);
        spikeGrad.addColorStop(1, themeColors.highlight);

        ctx.strokeStyle = spikeGrad;
        ctx.lineWidth = Math.max(1.2, (width / 420) * 2);
        ctx.beginPath();
        ctx.moveTo(barStartX, barStartY);
        ctx.lineTo(barEndX, barEndY);
        ctx.stroke();

        // Peak Hold Glowing Node
        const peakX = Math.cos(barAngle) * (innerWaveRadius + radialPeaks[i] + 2);
        const peakY = Math.sin(barAngle) * (innerWaveRadius + radialPeaks[i] + 2);
        ctx.fillStyle = themeColors.highlight;
        ctx.beginPath();
        ctx.arc(peakX, peakY, isSpeaking ? 1.2 : 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // ==========================================
      // LAYER 3: 3D HOLOGRAPHIC PARTICLE SWARM
      // ==========================================
      ctx.save();
      ctx.translate(centerX, centerY);

      const cosRot = Math.cos(rotationAngle);
      const sinRot = Math.sin(rotationAngle);
      const cosInner = Math.cos(innerRingAngle);
      const sinInner = Math.sin(innerRingAngle);

      particles.forEach((p) => {
        if (isSpeaking) {
          p.angle += p.speed * 2.6 * rateMultiplier * (prefersReducedMotion ? 0.3 : 1.0);
        }

        // Spherical coordinates projected to 3D Cartesian space
        const rad = p.radius * (1 + (isSpeaking ? activeEnergy * 0.25 : 0));
        const px = rad * Math.cos(p.angle) * Math.cos(p.elevation);
        const py = rad * Math.sin(p.elevation);
        const pz = rad * Math.sin(p.angle) * Math.cos(p.elevation);

        // 3D Matrix Rotation
        const rotX = px * cosRot - pz * sinRot;
        const rotZ = px * sinRot + pz * cosRot;
        const rotY = py * cosInner - rotZ * sinInner * 0.35;

        // Perspective scale & depth shading
        const scale = 260 / (260 + rotZ);
        p.x = rotX * scale;
        p.y = rotY * scale;
        p.z = rotZ;

        const particleAlpha = Math.max(0.08, Math.min(1.0, p.alpha * (scale * 0.85) * (isSpeaking ? 1.3 : 0.4)));
        const particleSize = Math.max(0.6, p.size * scale * (isSpeaking ? 1.35 : 0.8));

        ctx.fillStyle = p.colorOffset > 0.6 ? themeColors.highlight : themeColors.primary;
        ctx.shadowColor = themeColors.primary;
        ctx.shadowBlur = isSpeaking ? 6 : 1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, particleSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // ==========================================
      // LAYER 4: ENERGY ARCS & PLASMA FILAMENTS
      // ==========================================
      if (isSpeaking) {
        ctx.strokeStyle = `${themeColors.glow}0.5)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const p1 = particles[i * 10];
          const p2 = particles[(i * 10 + 14) % particles.length];
          if (p1 && p2 && p1.z > -15 && p2.z > -15) {
            ctx.moveTo(p1.x, p1.y);
            const midX = (p1.x + p2.x) / 2 + (Math.random() - 0.5) * 14;
            const midY = (p1.y + p2.y) / 2 + (Math.random() - 0.5) * 14;
            ctx.quadraticCurveTo(midX, midY, p2.x, p2.y);
          }
        }
        ctx.stroke();

        // Orbiting glowing plasma arcs
        energyArcs.forEach((arc) => {
          arc.startAngle += arc.speed * delta * 2 * (prefersReducedMotion ? 0.3 : 1.0);
          arc.endAngle = arc.startAngle + Math.PI * 0.45;
          ctx.strokeStyle = `${themeColors.glow}${arc.alpha * 0.9})`;
          ctx.lineWidth = arc.width;
          ctx.beginPath();
          ctx.arc(0, 0, baseRadius * arc.radius, arc.startAngle, arc.endAngle);
          ctx.stroke();
        });
      }

      ctx.restore();

      // ==========================================
      // LAYER 1: RADIANT CENTRAL ENERGY CORE & SHOCKWAVE PULSES
      // ==========================================
      const speechShockwave = isSpeaking ? Math.sin(phase * 8) * 0.15 : 0;
      const coreRadius = (baseRadius * 0.20) * (1 + activeEnergy * 0.42 + speechShockwave);
      const coreGrad = ctx.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        coreRadius * (1.6 + (isSpeaking ? 0.35 : 0))
      );
      coreGrad.addColorStop(0, '#ffffff');
      coreGrad.addColorStop(0.20, themeColors.highlight);
      coreGrad.addColorStop(0.50, themeColors.primary);
      coreGrad.addColorStop(0.85, `${themeColors.glow}${isSpeaking ? 0.6 : 0.2})`);
      coreGrad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.save();
      ctx.shadowColor = themeColors.primary;
      ctx.shadowBlur = isSpeaking ? 36 : 10;

      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, coreRadius * (1.6 + (isSpeaking ? 0.35 : 0)), 0, Math.PI * 2);
      ctx.fill();

      // Emitted Concentric Resonant Shockwaves ONLY when speaking
      if (isSpeaking) {
        for (let w = 1; w <= 3; w++) {
          const wavePhase = (phase * 3 + w * 1.8) % (Math.PI * 2);
          const shockR = coreRadius * (1.2 + (wavePhase / (Math.PI * 2)) * 2.2);
          const shockAlpha = Math.max(0, 0.7 * (1 - wavePhase / (Math.PI * 2)));

          ctx.strokeStyle = `${themeColors.glow}${shockAlpha})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(centerX, centerY, shockR, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Inner Core Brilliant Spark with micro-jitter ONLY when speaking
      const sparkJitter = isSpeaking ? (Math.random() - 0.5) * 2.5 : 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(
        centerX + (isSpeaking ? Math.sin(phase * 4) * 1.5 : 0) + sparkJitter,
        centerY + (isSpeaking ? Math.cos(phase * 4) * 1.5 : 0) + sparkJitter,
        coreRadius * (isSpeaking ? 0.45 : 0.35),
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, [systemMode, isMuted, audioLevel, isSpeaking, speechRate, themeColors]);

  return (
    <div
      ref={containerRef}
      id="jarvis-spectrum-energy-core"
      onClick={onToggleMic}
      className="relative flex items-center justify-center w-full max-w-xl mx-auto py-2 select-none cursor-pointer transition-transform duration-300 active:scale-[0.98]"
      title="J.A.R.V.I.S. Spectrum Energy Core (Click to toggle voice)"
    >
      {/* Pure Floating Holographic Spectrum Energy Power Source */}
      <canvas
        ref={canvasRef}
        className="relative z-10 block mx-auto drop-shadow-[0_0_50px_rgba(255,138,0,0.35)]"
      />
    </div>
  );
};
