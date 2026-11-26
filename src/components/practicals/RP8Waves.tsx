import React, { useEffect, useState } from 'react';
import { Pause, Play, PlusCircle, Ruler } from 'lucide-react';
import { ApparatusProps } from '../../types/lab';
import { applyLabNoise } from '../../utils/labMath';

type WaveMode = 'ripple' | 'string';

const DEPTHS = [
  { id: 'shallow', label: 'Shallow (1.0 cm)', speed: 0.24 }, // m/s
  { id: 'medium', label: 'Medium (2.5 cm)', speed: 0.36 },
  { id: 'deep', label: 'Deep (4.0 cm)', speed: 0.48 },
];

const STRING_LENGTH_M = 1.2; // 1.20 m between vibration generator and bridge

export const RP8Waves: React.FC<ApparatusProps> = ({
  realisticNoise,
  onRecordData,
}) => {
  const [mode, setMode] = useState<WaveMode>('ripple');

  // Mode A: Ripple Tank
  const [depthId, setDepthId] = useState<string>('medium');
  const [rippleFreq, setRippleFreq] = useState<number>(10); // Hz
  const [frozen, setFrozen] = useState<boolean>(false);
  const [showRuler, setShowRuler] = useState<boolean>(true);
  const [phase, setPhase] = useState<number>(0);

  // Mode B: Standing Waves on a String
  const [tensionMassG, setTensionMassG] = useState<number>(200); // 100g, 200g, 400g
  const [stringFreq, setStringFreq] = useState<number>(30); // Hz

  const depth = DEPTHS.find((d) => d.id === depthId) ?? DEPTHS[1];

  // Ripple wave physics
  const rippleLambdaM = depth.speed / rippleFreq; // metres
  const rippleLambdaCm = rippleLambdaM * 100;

  // String wave physics: v = sqrt(T / mu), let mu = 0.00218 kg/m -> at 200g (1.96N), v = 30.0 m/s
  // Fundamental f1 = v / (2L) = 30 / 2.4 = 12.5 Hz (harmonics at 12.5, 25, 37.5, 50, 62.5 Hz)
  const tensionN = (tensionMassG / 1000) * 9.8;
  const mu = 0.0021778;
  const stringSpeed = Math.sqrt(tensionN / mu);
  const fundamentalF = stringSpeed / (2 * STRING_LENGTH_M);
  const harmonicFloat = stringFreq / fundamentalF;
  const nearestHarmonic = Math.max(1, Math.round(harmonicFloat));
  const resonanceError = Math.abs(harmonicFloat - nearestHarmonic);
  const isResonant = resonanceError < 0.08;
  const resonanceAmp = isResonant ? 1 - resonanceError / 0.1 : 0.16;
  const standingLambdaM = (2 * STRING_LENGTH_M) / nearestHarmonic;

  // Smooth wave phase animation
  useEffect(() => {
    if (frozen && mode === 'ripple') return;
    let frameId = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setPhase((p) => (p + dt * 5.2) % (Math.PI * 200));
      frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [frozen, mode]);

  const handleRecord = () => {
    if (mode === 'ripple') {
      const measLambda = applyLabNoise(rippleLambdaM, 0.0012, realisticNoise);
      const calcV = rippleFreq * measLambda;
      onRecordData({
        medium: `Ripple (${depth.label.split(' ')[0]})`,
        frequency: Number(rippleFreq.toFixed(1)),
        wavelength: Number(measLambda.toFixed(3)),
        speed: Number(calcV.toFixed(2)),
      });
    } else {
      const measLambda = applyLabNoise(standingLambdaM, 0.008, realisticNoise);
      const calcV = stringFreq * measLambda;
      onRecordData({
        medium: `String (${tensionMassG}g)`,
        frequency: Number(stringFreq.toFixed(1)),
        wavelength: Number(measLambda.toFixed(3)),
        speed: Number(calcV.toFixed(2)),
      });
    }
  };

  // Ripple Tank visual scaling: tank represents 30 cm wide (x=50 to x=630 => 19.33 px/cm)
  const pxPerCm = 19.33;
  const lambdaPx = rippleLambdaCm * pxPerCm;
  const rippleOffsetPx = ((phase * 14) % lambdaPx);
  const fiveWaveCm = rippleLambdaCm * 5;

  // String standing wave SVG path (x=80 to x=560 => 480 px = 1.20 m)
  const stringPath = (() => {
    const pts: string[] = [];
    const samples = 96;
    const osc = Math.sin(phase * 3.5);
    for (let i = 0; i <= samples; i++) {
      const frac = i / samples;
      const x = 80 + frac * 480;
      const envelope = Math.sin(harmonicFloat * Math.PI * frac);
      // At resonance, sharp large standing wave; off-resonance, messy low-amplitude jitter
      const y =
        150 -
        (isResonant
          ? envelope * 52 * resonanceAmp * osc
          : (Math.sin(harmonicFloat * Math.PI * frac + phase * 2) * 8));
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  })();

  const stringMirrorPath = (() => {
    if (!isResonant) return '';
    const pts: string[] = [];
    const samples = 96;
    for (let i = 0; i <= samples; i++) {
      const frac = i / samples;
      const x = 80 + frac * 480;
      const env = Math.sin(nearestHarmonic * Math.PI * frac) * 52 * resonanceAmp;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${(150 + env).toFixed(1)}`);
    }
    return pts.join(' ');
  })();

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/60 flex-wrap">
          <span className="text-xs font-medium text-slate-700">
            {mode === 'ripple'
              ? `Ripple Tank Stroboscope View · f = ${rippleFreq} Hz`
              : `Vibrating String Standing Wave · f = ${stringFreq.toFixed(1)} Hz`}
          </span>
          <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md">
            <button
              type="button"
              onClick={() => setMode('ripple')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                mode === 'ripple' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Part A: Ripple Tank
            </button>
            <button
              type="button"
              onClick={() => setMode('string')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                mode === 'string' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Part B: Waves on a String
            </button>
          </div>
        </div>

        <div className="p-4 bg-slate-900">
          {mode === 'ripple' ? (
            <svg
              viewBox="0 0 680 300"
              className="w-full h-auto select-none"
              role="img"
              aria-label="Top-down ripple tank shadow projection showing parallel water wavefronts and centimetre ruler"
            >
              {/* Tank projection screen */}
              <rect x="40" y="24" width="600" height="224" rx="6" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="1.5" />

              {/* Vibrating Dipper Bar (Left edge) */}
              <rect x="44" y="28" width="12" height="216" rx="2" fill="#e2e8f0" />
              <text
                x="24"
                y="136"
                textAnchor="middle"
                transform="rotate(-90 24 136)"
                className="fill-slate-300 text-[9px] font-mono"
              >
                DIPPER BAR ({rippleFreq} Hz)
              </text>

              {/* Clip wavefronts inside tank */}
              <defs>
                <clipPath id="ripple-tank-clip">
                  <rect x="56" y="26" width="582" height="220" />
                </clipPath>
              </defs>

              <g clipPath="url(#ripple-tank-clip)">
                {/* Parallel bright wave crests */}
                {Array.from({ length: Math.ceil(640 / Math.max(8, lambdaPx)) + 2 }).map((_, i) => {
                  const x = 56 + i * lambdaPx + rippleOffsetPx - lambdaPx;
                  return (
                    <g key={i}>
                      <rect
                        x={x - lambdaPx * 0.22}
                        y="26"
                        width={lambdaPx * 0.44}
                        height="220"
                        fill="#38bdf8"
                        fillOpacity="0.28"
                      />
                      <line
                        x1={x}
                        y1="26"
                        x2={x}
                        y2="246"
                        stroke="#bae6fd"
                        strokeWidth="2.5"
                        strokeOpacity="0.88"
                      />
                    </g>
                  );
                })}

                {/* 5-wavelength measurement span bracket when ruler is shown */}
                {showRuler && fiveWaveCm <= 29 && (
                  <g transform="translate(80, 68)">
                    <line x1="0" y1="0" x2={lambdaPx * 5} y2="0" stroke="#fbbf24" strokeWidth="2" />
                    <line x1="0" y1="-8" x2="0" y2="8" stroke="#fbbf24" strokeWidth="2" />
                    <line x1={lambdaPx * 5} y1="-8" x2={lambdaPx * 5} y2="8" stroke="#fbbf24" strokeWidth="2" />
                    <rect
                      x={Math.max(0, lambdaPx * 2.5 - 64)}
                      y="-26"
                      width="128"
                      height="19"
                      rx="3"
                      fill="#0f172a"
                      fillOpacity="0.9"
                    />
                    <text
                      x={Math.max(64, lambdaPx * 2.5)}
                      y="-13"
                      textAnchor="middle"
                      className="fill-amber-300 font-mono text-[10px] font-semibold"
                    >
                      5λ = {fiveWaveCm.toFixed(1)} cm
                    </text>
                  </g>
                )}
              </g>

              {/* Transparent Centimetre Ruler Overlay */}
              {showRuler && (
                <g transform="translate(56, 200)">
                  <rect x="0" y="0" width="580" height="34" fill="#fef3c7" fillOpacity="0.92" stroke="#b45309" />
                  {Array.from({ length: 31 }).map((_, cm) => {
                    const x = cm * pxPerCm;
                    const major = cm % 5 === 0;
                    return (
                      <g key={cm}>
                        <line
                          x1={x}
                          y1="0"
                          x2={x}
                          y2={major ? 14 : 8}
                          stroke="#78350f"
                          strokeWidth={major ? 1.2 : 0.8}
                        />
                        {major && (
                          <text x={x} y="27" textAnchor="middle" className="fill-amber-950 font-mono text-[9px]">
                            {cm}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </g>
              )}

              {/* Bottom Status Strip */}
              <text x="44" y="276" className="fill-slate-300 font-mono text-[11px]">
                f = {rippleFreq.toFixed(1)} Hz  ·  Single λ = {rippleLambdaCm.toFixed(2)} cm ({rippleLambdaM.toFixed(3)} m)  ·  v = fλ = {depth.speed.toFixed(2)} m/s
              </text>
              <text x="636" y="276" textAnchor="end" className="fill-amber-300 font-mono text-[11px]">
                {frozen ? 'STROBE FROZEN' : 'LIVE WAVES'}
              </text>
            </svg>
          ) : (
            <svg
              viewBox="0 0 680 300"
              className="w-full h-auto select-none"
              role="img"
              aria-label="Standing waves on a stretched string driven by a vibration generator over a pulley with hanging masses"
            >
              {/* Lab Surface */}
              <rect x="24" y="216" width="570" height="12" fill="#334155" />

              {/* Vibration Generator (Left) */}
              <rect x="34" y="142" width="46" height="74" rx="4" fill="#475569" stroke="#94a3b8" strokeWidth="1.5" />
              <text x="57" y="182" textAnchor="middle" className="fill-white text-[8px] font-mono">
                VIB
              </text>
              <circle cx="80" cy="150" r="4" fill="#38bdf8" />

              {/* Wooden Bridge (Right) */}
              <polygon points="560,150 550,216 570,216" fill="#d97706" />

              {/* Bench Pulley & Hanging Tension Mass */}
              <circle cx="604" cy="156" r="12" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.5" />
              <line x1="560" y1="150" x2="604" y2="144" stroke="#e2e8f0" strokeWidth="1.8" />
              <line x1="616" y1="156" x2="616" y2="232" stroke="#e2e8f0" strokeWidth="1.8" />
              <rect x="600" y="232" width="32" height="34" rx="2" fill="#f59e0b" stroke="#fef3c7" />
              <text x="616" y="253" textAnchor="middle" className="fill-slate-950 font-mono text-[9px] font-bold">
                {tensionMassG}g
              </text>

              {/* Metre Ruler scale along string (L = 1.20 m) */}
              <line x1="80" y1="238" x2="560" y2="238" stroke="#94a3b8" strokeWidth="1.5" />
              {[0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2].map((m) => {
                const x = 80 + (m / STRING_LENGTH_M) * 480;
                return (
                  <g key={m}>
                    <line x1={x} y1="233" x2={x} y2="243" stroke="#94a3b8" strokeWidth="1" />
                    <text x={x} y="256" textAnchor="middle" className="fill-slate-400 font-mono text-[9px]">
                      {m.toFixed(1)}m
                    </text>
                  </g>
                );
              })}

              {/* Equilibrium centre line */}
              <line x1="80" y1="150" x2="560" y2="150" stroke="#475569" strokeWidth="1" strokeDasharray="4 4" />

              {/* Standing Wave Envelope Ghost */}
              {isResonant && (
                <path d={stringMirrorPath} fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeOpacity="0.35" strokeDasharray="4 3" />
              )}

              {/* Active Oscillating String */}
              <path
                d={stringPath}
                fill="none"
                stroke={isResonant ? '#38bdf8' : '#cbd5e1'}
                strokeWidth={isResonant ? '3' : '2'}
              />

              {/* Node markers when crisp harmonic is found */}
              {isResonant &&
                Array.from({ length: nearestHarmonic + 1 }).map((_, idx) => {
                  const nx = 80 + (idx / nearestHarmonic) * 480;
                  return <circle key={idx} cx={nx} cy={150} r="4" fill="#fbbf24" />;
                })}

              {/* Status Header inside viewport */}
              <text x="40" y="34" className="fill-slate-200 font-mono text-[12px]">
                Signal Generator: <tspan className="fill-amber-300 font-semibold">{stringFreq.toFixed(1)} Hz</tspan>
                {'   '}·{'   '}
                {isResonant
                  ? `RESONANCE! ${nearestHarmonic} ${nearestHarmonic === 1 ? 'half-wave loop' : 'half-wave loops'} (λ = ${standingLambdaM.toFixed(2)} m)`
                  : 'Off-resonance — tune frequency to form crisp standing nodes'}
              </text>
              <text x="40" y="54" className="fill-slate-400 font-mono text-[10px]">
                Hint: Harmonics occur near multiples of {fundamentalF.toFixed(1)} Hz ({fundamentalF.toFixed(1)}, {(fundamentalF * 2).toFixed(1)}, {(fundamentalF * 3).toFixed(1)}, {(fundamentalF * 4).toFixed(1)} Hz)
              </text>
            </svg>
          )}
        </div>

        {/* Action Strip */}
        <div className="px-4 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'ripple' ? (
              <>
                <button
                  type="button"
                  onClick={() => setFrozen((f) => !f)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    frozen ? 'bg-amber-600 text-white hover:bg-amber-700' : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {frozen ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  {frozen ? 'Resume Waves' : 'Freeze Frame (Strobe)'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowRuler((r) => !r)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  {showRuler ? 'Hide Ruler' : 'Show Ruler'}
                </button>
              </>
            ) : (
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setStringFreq(Number((fundamentalF * n).toFixed(1)))}
                    className="px-2.5 py-1.5 text-xs font-mono text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                  >
                    Snap n={n}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleRecord}
            disabled={mode === 'string' && !isResonant}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Record Measurement
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {mode === 'ripple' ? (
          <>
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label className="font-medium text-slate-700">Dipper Vibration Frequency (f)</label>
                <span className="font-mono font-semibold text-blue-700">{rippleFreq} Hz</span>
              </div>
              <input
                type="range"
                min={5}
                max={24}
                step={1}
                value={rippleFreq}
                onChange={(e) => setRippleFreq(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Water Depth (Control Variable)
              </label>
              <select
                value={depthId}
                onChange={(e) => setDepthId(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2"
              >
                {DEPTHS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          </>
        ) : (
          <>
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <label className="font-medium text-slate-700">Signal Generator Frequency</label>
                <span className="font-mono font-semibold text-blue-700">{stringFreq.toFixed(1)} Hz</span>
              </div>
              <input
                type="range"
                min={8}
                max={80}
                step={0.5}
                value={stringFreq}
                onChange={(e) => setStringFreq(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Hanging Tension Mass
              </label>
              <select
                value={tensionMassG}
                onChange={(e) => setTensionMassG(Number(e.target.value))}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2"
              >
                <option value={100}>100 g (0.98 N tension)</option>
                <option value={200}>200 g (1.96 N tension)</option>
                <option value={400}>400 g (3.92 N tension)</option>
              </select>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
