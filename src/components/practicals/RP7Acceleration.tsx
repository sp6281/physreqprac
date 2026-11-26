import React, { useEffect, useRef, useState } from 'react';
import { ArrowRightLeft, Play, PlusCircle, RotateCcw } from 'lucide-react';
import { ApparatusProps } from '../../types/lab';
import { applyLabNoise } from '../../utils/labMath';

type AccelMode = 'force' | 'mass';

const GRAVITY = 9.8; // N/kg
const BASE_TROLLEY_MASS = 0.5; // kg
const TRACK_LEN_M = 1.0; // 1.0 m travel
const GATE1_M = 0.25;
const GATE2_M = 0.85;

export const RP7Acceleration: React.FC<ApparatusProps> = ({
  realisticNoise,
  onRecordData,
}) => {
  const [mode, setMode] = useState<AccelMode>('force');
  // Part A: total mass fixed at 1.0 kg (0.5 kg trolley + 0.5 kg split between trolley & hanger)
  const [hangerMassKg, setHangerMassKg] = useState<number>(0.1);
  // Part B: hanger mass fixed at 0.2 kg (1.96 N), extra mass added to trolley
  const [extraTrolleyMassKg, setExtraTrolleyMassKg] = useState<number>(0.0);

  const [running, setRunning] = useState<boolean>(false);
  const [finished, setFinished] = useState<boolean>(false);
  const [posM, setPosM] = useState<number>(0);
  const [gateResult, setGateResult] = useState<{
    v1: number;
    v2: number;
    dt: number;
    accel: number;
  } | null>(null);

  const rafRef = useRef<number | null>(null);

  const activeHangerMass = mode === 'force' ? hangerMassKg : 0.2;
  const ridingMass = mode === 'force' ? Number((0.5 - hangerMassKg).toFixed(1)) : extraTrolleyMassKg;
  const totalMassKg = Number((BASE_TROLLEY_MASS + ridingMass + activeHangerMass).toFixed(2));
  const forceN = activeHangerMass * GRAVITY;
  // Tiny residual friction (0.04 N) if realistic noise is on, else friction-compensated
  const netForce = Math.max(0.05, forceN - (realisticNoise ? 0.04 : 0));
  const trueAccel = netForce / totalMassKg;

  const stopAnim = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const resetTrolley = () => {
    stopAnim();
    setRunning(false);
    setFinished(false);
    setPosM(0);
    setGateResult(null);
  };

  const releaseTrolley = () => {
    resetTrolley();
    setRunning(true);
    const startTs = performance.now();
    // Pre-compute measured light gate values for this trial
    const t1 = Math.sqrt((2 * GATE1_M) / trueAccel);
    const t2 = Math.sqrt((2 * GATE2_M) / trueAccel);
    const v1Exact = trueAccel * t1;
    const v2Exact = trueAccel * t2;
    const dtExact = t2 - t1;

    const v1Meas = Math.max(0.05, applyLabNoise(v1Exact, 0.02, realisticNoise));
    const v2Meas = Math.max(v1Meas + 0.05, applyLabNoise(v2Exact, 0.025, realisticNoise));
    const dtMeas = Math.max(0.05, applyLabNoise(dtExact, 0.008, realisticNoise));
    const aMeas = (v2Meas - v1Meas) / dtMeas;

    const tick = (now: number) => {
      const elapsedSec = (now - startTs) / 1000;
      // Visually paced kinematics (1.0x real-time)
      const s = 0.5 * trueAccel * elapsedSec * elapsedSec;
      if (s >= TRACK_LEN_M) {
        setPosM(TRACK_LEN_M);
        setRunning(false);
        setFinished(true);
        setGateResult({
          v1: v1Meas,
          v2: v2Meas,
          dt: dtMeas,
          accel: aMeas,
        });
        rafRef.current = null;
        return;
      }
      setPosM(s);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    return () => stopAnim();
  }, []);

  const handleRecord = () => {
    if (!gateResult) return;
    onRecordData({
      part: mode === 'force' ? 'Const. Mass' : 'Const. Force',
      force: Number(forceN.toFixed(2)),
      totalMass: totalMassKg,
      acceleration: Number(gateResult.accel.toFixed(2)),
    });
  };

  // Visual mapping: 0 m -> x=62, 1.0 m -> x=462 (400 px/m)
  const trolleyX = 62 + posM * 400;
  const gate1X = 62 + GATE1_M * 400 + 36;
  const gate2X = 62 + GATE2_M * 400 + 36;
  const hangerDropY = 178 + Math.min(92, posM * 92);
  const ridingMassCount = Math.round(ridingMass * 10);
  const hangerMassCount = Math.round(activeHangerMass * 10);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/60 flex-wrap">
          <span className="text-xs font-medium text-slate-700">
            Dynamics Runway &amp; Dual Light Gates <span className="text-slate-400 mx-1">·</span>{' '}
            F = {forceN.toFixed(2)} N · m_total = {totalMassKg.toFixed(2)} kg
          </span>
          <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md">
            <button
              type="button"
              onClick={() => {
                setMode('force');
                resetTrolley();
              }}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                mode === 'force' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Part A: Vary Force (Const. Mass)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('mass');
                resetTrolley();
              }}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                mode === 'mass' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Part B: Vary Mass (Const. Force)
            </button>
          </div>
        </div>

        <div className="p-4 bg-gradient-to-b from-slate-50/40 to-slate-100/50">
          <svg
            viewBox="0 0 680 315"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Dynamics trolley on bench connected by string over pulley to hanging masses passing through two light gates"
          >
            {/* Data Logger Digital Display (Top Center) */}
            <g transform="translate(26, 14)">
              <rect x="0" y="0" width="628" height="58" rx="6" fill="#0f172a" />
              <text x="16" y="20" className="fill-slate-400 text-[9px] font-mono">
                DUAL LIGHT GATE DATA LOGGER
              </text>
              <text x="16" y="44" className="fill-sky-300 font-mono text-[13px] font-semibold">
                v₁ = {gateResult ? `${gateResult.v1.toFixed(2)} m/s` : '—'}
              </text>
              <text x="172" y="44" className="fill-sky-300 font-mono text-[13px] font-semibold">
                v₂ = {gateResult ? `${gateResult.v2.toFixed(2)} m/s` : '—'}
              </text>
              <text x="328" y="44" className="fill-amber-300 font-mono text-[13px] font-semibold">
                Δt = {gateResult ? `${gateResult.dt.toFixed(2)} s` : '—'}
              </text>
              <text x="612" y="44" textAnchor="end" className="fill-emerald-400 font-mono text-[16px] font-semibold">
                a = {gateResult ? `${gateResult.accel.toFixed(2)} m/s²` : running ? 'Timing...' : 'Ready'}
              </text>
            </g>

            {/* Bench / Friction-compensated Runway */}
            <rect x="26" y="176" width="548" height="18" rx="2" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
            <rect x="46" y="194" width="16" height="106" fill="#94a3b8" />
            <rect x="536" y="194" width="16" height="106" fill="#94a3b8" />

            {/* Bench Pulley at right edge */}
            <circle cx="586" cy="172" r="14" fill="#475569" stroke="#1e293b" strokeWidth="2" />
            <circle cx="586" cy="172" r="4" fill="#e2e8f0" />
            <rect x="568" y="172" width="18" height="12" fill="#64748b" />

            {/* Light Gate 1 */}
            <g transform={`translate(${gate1X}, 102)`}>
              <rect x="-8" y="0" width="16" height="74" rx="2" fill="#1e293b" fillOpacity="0.16" stroke="#334155" strokeWidth="1.2" />
              <line x1="0" y1="10" x2="0" y2="70" stroke={posM >= GATE1_M ? '#10b981' : '#ef4444'} strokeWidth="1.5" strokeDasharray="3 2" />
              <text x="0" y="-6" textAnchor="middle" className="fill-slate-600 font-mono text-[9px] font-semibold">
                GATE 1
              </text>
            </g>

            {/* Light Gate 2 */}
            <g transform={`translate(${gate2X}, 102)`}>
              <rect x="-8" y="0" width="16" height="74" rx="2" fill="#1e293b" fillOpacity="0.16" stroke="#334155" strokeWidth="1.2" />
              <line x1="0" y1="10" x2="0" y2="70" stroke={posM >= GATE2_M ? '#10b981' : '#ef4444'} strokeWidth="1.5" strokeDasharray="3 2" />
              <text x="0" y="-6" textAnchor="middle" className="fill-slate-600 font-mono text-[9px] font-semibold">
                GATE 2
              </text>
            </g>

            {/* String from Trolley over Pulley down to Mass Hanger */}
            <line x1={trolleyX + 74} y1="158" x2="586" y2="158" stroke="#475569" strokeWidth="1.8" />
            <line x1="600" y1="172" x2="600" y2={hangerDropY} stroke="#475569" strokeWidth="1.8" />

            {/* Dynamics Trolley */}
            <g transform={`translate(${trolleyX}, 136)`}>
              {/* Interrupt Card on top */}
              <rect x="26" y="-22" width="22" height="22" rx="1" fill="#0f172a" />
              {/* Trolley Body */}
              <rect x="0" y="0" width="74" height="28" rx="4" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="1.5" />
              <text x="37" y="18" textAnchor="middle" className="fill-white font-mono text-[9px] font-semibold">
                0.5 kg
              </text>
              {/* Riding Masses stacked on trolley */}
              {Array.from({ length: Math.min(8, ridingMassCount) }).map((_, i) => (
                <rect
                  key={i}
                  x={4 + (i % 4) * 16}
                  y={-7 - Math.floor(i / 4) * 7}
                  width="14"
                  height="6"
                  rx="1"
                  fill="#fbbf24"
                  stroke="#92400e"
                  strokeWidth="0.8"
                />
              ))}
              {/* Wheels */}
              <circle cx="16" cy="32" r="8" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />
              <circle cx="58" cy="32" r="8" fill="#334155" stroke="#0f172a" strokeWidth="1.5" />
            </g>

            {/* Hanging Mass Stack */}
            <g transform={`translate(600, ${hangerDropY})`}>
              <line x1="-14" y1="0" x2="14" y2="0" stroke="#334155" strokeWidth="2" />
              {Array.from({ length: hangerMassCount }).map((_, idx) => (
                <rect
                  key={idx}
                  x="-15"
                  y={2 + idx * 7}
                  width="30"
                  height="6"
                  rx="1"
                  fill="#f59e0b"
                  stroke="#92400e"
                  strokeWidth="0.9"
                />
              ))}
              <text x="22" y="14" className="fill-slate-700 font-mono text-[10px] font-semibold">
                {forceN.toFixed(2)} N
              </text>
            </g>

            {/* Floor & Catch Mat */}
            <rect x="564" y="294" width="74" height="10" rx="2" fill="#94a3b8" />
            <text x="601" y="312" textAnchor="middle" className="fill-slate-500 text-[8px]">
              CATCH PAD
            </text>
          </svg>
        </div>

        {/* Action Strip */}
        <div className="px-4 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={releaseTrolley}
              disabled={running}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              {running ? 'Trolley Running...' : 'Release Trolley'}
            </button>
            <button
              type="button"
              onClick={resetTrolley}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Return to Start
            </button>
          </div>

          <button
            type="button"
            onClick={handleRecord}
            disabled={!finished || !gateResult}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Record Trial
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {mode === 'force' ? (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-slate-700">
                Transfer 0.1 kg Masses (Trolley ↔ Hanger)
              </span>
              <span className="text-xs font-mono font-semibold text-blue-700">
                Total Mass Fixed: 1.00 kg
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setHangerMassKg((m) => Math.max(0.1, Number((m - 0.1).toFixed(1))));
                  resetTrolley();
                }}
                disabled={hangerMassKg <= 0.1}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-md"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                Hanger → Trolley (−0.98 N)
              </button>
              <button
                type="button"
                onClick={() => {
                  setHangerMassKg((m) => Math.min(0.5, Number((m + 0.1).toFixed(1))));
                  resetTrolley();
                }}
                disabled={hangerMassKg >= 0.5}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-md"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                Trolley → Hanger (+0.98 N)
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-700">
                Extra Mass on Trolley (Constant Force = 1.96 N)
              </label>
              <span className="text-xs font-mono font-semibold text-blue-700">
                Total = {totalMassKg.toFixed(2)} kg
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1.2}
              step={0.2}
              value={extraTrolleyMassKg}
              onChange={(e) => {
                setExtraTrolleyMassKg(Number(e.target.value));
                resetTrolley();
              }}
              className="w-full"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-0.5">
              <span>+0.0 kg</span>
              <span>+0.4 kg</span>
              <span>+0.8 kg</span>
              <span>+1.2 kg</span>
            </div>
          </div>
        )}

        <div className="text-xs text-slate-600 bg-slate-50 rounded-md p-2.5 border border-slate-100">
          <strong className="text-slate-800">Key AQA Control Variable:</strong> In Part A, moving slotted masses directly between the trolley and the hanger keeps the <em>total accelerating system mass</em> constant at 1.00 kg.
        </div>
      </div>
    </div>
  );
};
