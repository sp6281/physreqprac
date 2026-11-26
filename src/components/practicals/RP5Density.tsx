import React, { useState } from 'react';
import { ArrowDownToLine, PlusCircle, RotateCcw, Scale } from 'lucide-react';
import { ApparatusProps } from '../../types/lab';
import { applyLabNoise } from '../../utils/labMath';

type DensityMode = 'regular' | 'irregular' | 'liquid';

interface RegularSample {
  id: string;
  name: string;
  density: number; // g/cm3
  dims: [number, number, number]; // l, w, h in cm
  fill: string;
  stroke: string;
}

interface IrregularSample {
  id: string;
  name: string;
  density: number;
  volume: number; // cm3
  fill: string;
}

interface LiquidSample {
  id: string;
  name: string;
  density: number;
  fill: string;
}

const REGULAR_SAMPLES: RegularSample[] = [
  { id: 'aluminium', name: 'Aluminium Cube', density: 2.70, dims: [3.0, 3.0, 3.0], fill: '#cbd5e1', stroke: '#64748b' },
  { id: 'brass', name: 'Brass Cuboid', density: 8.50, dims: [4.0, 2.5, 2.0], fill: '#d4af37', stroke: '#854d0e' },
  { id: 'steel', name: 'Steel Block', density: 7.85, dims: [3.5, 2.0, 2.0], fill: '#94a3b8', stroke: '#334155' },
  { id: 'pine', name: 'Pine Wood Block', density: 0.54, dims: [5.0, 4.0, 2.5], fill: '#f3d5a5', stroke: '#b45309' },
];

const IRREGULAR_SAMPLES: IrregularSample[] = [
  { id: 'granite', name: 'Granite Pebble', density: 2.68, volume: 28.0, fill: '#78716c' },
  { id: 'bolt', name: 'Brass Hex Bolt', density: 8.45, volume: 18.5, fill: '#ca8a04' },
  { id: 'ceramic', name: 'Ceramic Stopper', density: 2.35, volume: 34.0, fill: '#e2e8f0' },
];

const LIQUID_SAMPLES: LiquidSample[] = [
  { id: 'water', name: 'Distilled Water', density: 1.00, fill: '#38bdf8' },
  { id: 'brine', name: 'Concentrated Brine', density: 1.19, fill: '#0ea5e9' },
  { id: 'ethanol', name: 'Ethanol', density: 0.79, fill: '#bae6fd' },
];

const EMPTY_CYLINDER_MASS = 42.5; // g

export const RP5Density: React.FC<ApparatusProps> = ({
  realisticNoise,
  onRecordData,
}) => {
  const [mode, setMode] = useState<DensityMode>('regular');

  // Mode A: Regular solid
  const [regId, setRegId] = useState<string>('aluminium');
  const [onBalance, setOnBalance] = useState<boolean>(false);
  const [measuredDims, setMeasuredDims] = useState<boolean>(false);
  const [balanceZeroOffset, setBalanceZeroOffset] = useState<number>(0.4); // starts slightly un-tared to teach taring!

  // Mode B: Irregular solid
  const [irregId, setIrregId] = useState<string>('granite');
  const [irregWeighed, setIrregWeighed] = useState<boolean>(false);
  const [immersed, setImmersed] = useState<boolean>(false);

  // Mode C: Liquid
  const [liqId, setLiqId] = useState<string>('water');
  const [cylinderTared, setCylinderTared] = useState<boolean>(false);
  const [liquidVol, setLiquidVol] = useState<number>(50);
  const [poured, setPoured] = useState<boolean>(false);

  const reg = REGULAR_SAMPLES.find((s) => s.id === regId) ?? REGULAR_SAMPLES[0];
  const irreg = IRREGULAR_SAMPLES.find((s) => s.id === irregId) ?? IRREGULAR_SAMPLES[0];
  const liq = LIQUID_SAMPLES.find((s) => s.id === liqId) ?? LIQUID_SAMPLES[0];

  // Exact physics values
  const regVol = reg.dims[0] * reg.dims[1] * reg.dims[2];
  const regMass = regVol * reg.density;

  const irregMass = irreg.volume * irreg.density;
  const liqMass = liquidVol * liq.density;

  // Balance readings
  const balanceReading = (() => {
    if (mode === 'regular') {
      const base = onBalance ? regMass : 0;
      return applyLabNoise(base + balanceZeroOffset, 0.12, realisticNoise);
    }
    if (mode === 'irregular') {
      const base = irregWeighed && !immersed ? irregMass : 0;
      return applyLabNoise(base + balanceZeroOffset, 0.12, realisticNoise);
    }
    // Liquid mode: cylinder sits on balance
    const raw = (cylinderTared ? 0 : EMPTY_CYLINDER_MASS) + (poured ? liqMass : 0);
    return applyLabNoise(raw + balanceZeroOffset, 0.12, realisticNoise);
  })();

  const displayedIrregVol = immersed
    ? applyLabNoise(irreg.volume, 0.4, realisticNoise)
    : 0;

  const handleTare = () => {
    setBalanceZeroOffset(0);
    if (mode === 'liquid' && !poured) {
      setCylinderTared(true);
    }
  };

  const resetCurrentMode = () => {
    setOnBalance(false);
    setMeasuredDims(false);
    setIrregWeighed(false);
    setImmersed(false);
    setPoured(false);
    setCylinderTared(false);
  };

  const canRecord =
    (mode === 'regular' && onBalance && measuredDims) ||
    (mode === 'irregular' && irregWeighed && immersed) ||
    (mode === 'liquid' && poured);

  const handleRecord = () => {
    if (!canRecord) return;
    if (mode === 'regular') {
      const m = Number(applyLabNoise(regMass + balanceZeroOffset, 0.12, realisticNoise).toFixed(1));
      const v = Number(regVol.toFixed(1));
      onRecordData({
        sample: reg.name,
        mode: 'Regular',
        mass: m,
        volume: v,
        density: Number((m / v).toFixed(2)),
      });
    } else if (mode === 'irregular') {
      const m = Number(applyLabNoise(irregMass + balanceZeroOffset, 0.12, realisticNoise).toFixed(1));
      const v = Number(displayedIrregVol.toFixed(1));
      onRecordData({
        sample: irreg.name,
        mode: 'Eureka Can',
        mass: m,
        volume: v,
        density: Number((m / v).toFixed(2)),
      });
    } else {
      const recordedLiqMass = cylinderTared
        ? balanceReading
        : Math.max(0.1, balanceReading - EMPTY_CYLINDER_MASS);
      const m = Number(recordedLiqMass.toFixed(1));
      const v = Number(liquidVol.toFixed(1));
      onRecordData({
        sample: liq.name,
        mode: 'Liquid',
        mass: m,
        volume: v,
        density: Number((m / v).toFixed(2)),
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/60 flex-wrap">
          <span className="text-xs font-medium text-slate-700">
            Density Measurement Bench
          </span>
          <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md">
            {(
              [
                ['regular', 'A: Regular Solid'],
                ['irregular', 'B: Irregular (Eureka)'],
                ['liquid', 'C: Liquid'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setMode(k);
                  resetCurrentMode();
                }}
                className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                  mode === k ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 bg-gradient-to-b from-slate-50/40 to-slate-100/50">
          <svg
            viewBox="0 0 680 310"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Density laboratory bench with digital top-pan balance, ruler, Eureka displacement can, and measuring cylinder"
          >
            {/* Bench surface */}
            <rect x="0" y="268" width="680" height="42" fill="#e2e8f0" />
            <line x1="0" y1="268" x2="680" y2="268" stroke="#cbd5e1" strokeWidth="1.5" />

            {/* Left Apparatus: Digital Top-Pan Balance (Shared across all 3 modes) */}
            <g transform="translate(36, 174)">
              {/* Weighing Pan */}
              <rect x="24" y="0" width="136" height="8" rx="2" fill="#94a3b8" stroke="#475569" />
              <rect x="78" y="8" width="28" height="10" fill="#64748b" />
              {/* Balance Chassis */}
              <path d="M 8 18 L 176 18 L 184 94 L 0 94 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
              {/* LCD Screen */}
              <rect x="20" y="34" width="108" height="36" rx="4" fill="#0f172a" />
              <text x="120" y="58" textAnchor="end" className="fill-emerald-400 font-mono text-[17px] font-semibold">
                {balanceReading.toFixed(1)} g
              </text>
              {/* Tare button on balance */}
              <g
                onClick={handleTare}
                className="cursor-pointer"
                role="button"
                aria-label="Press Tare to zero balance"
              >
                <rect x="136" y="36" width="36" height="32" rx="4" fill="#1d4ed8" />
                <text x="154" y="55" textAnchor="middle" className="fill-white text-[9px] font-semibold">
                  TARE
                </text>
              </g>
              <text x="92" y="84" textAnchor="middle" className="fill-slate-500 text-[9px] font-medium">
                TOP-PAN BALANCE (±0.1 g)
              </text>

              {/* Object sitting on balance pan */}
              {mode === 'regular' && onBalance && (
                <rect
                  x="62"
                  y="-48"
                  width="60"
                  height="48"
                  rx="2"
                  fill={reg.fill}
                  stroke={reg.stroke}
                  strokeWidth="2"
                />
              )}
              {mode === 'irregular' && irregWeighed && !immersed && (
                <path
                  d="M 68 -4 C 60 -24, 74 -44, 96 -42 C 118 -40, 126 -18, 114 -4 Z"
                  fill={irreg.fill}
                  stroke="#334155"
                  strokeWidth="1.5"
                />
              )}
              {mode === 'liquid' && (
                <g transform="translate(68, -118)">
                  {/* Measuring cylinder on top-pan balance */}
                  <rect x="0" y="0" width="48" height="114" rx="2" fill="#ffffff" fillOpacity="0.85" stroke="#475569" strokeWidth="1.5" />
                  <rect x="-6" y="112" width="60" height="6" rx="2" fill="#94a3b8" />
                  {poured && (
                    <rect
                      x="2"
                      y={112 - (liquidVol / 100) * 96}
                      width="44"
                      height={(liquidVol / 100) * 96}
                      fill={liq.fill}
                      fillOpacity="0.6"
                    />
                  )}
                  {[20, 40, 60, 80, 100].map((v) => {
                    const y = 112 - (v / 100) * 96;
                    return (
                      <line key={v} x1="4" y1={y} x2="14" y2={y} stroke="#475569" strokeWidth="1" />
                    );
                  })}
                </g>
              )}
            </g>

            {/* Right Zone: Mode-specific Measurement Station */}
            {mode === 'regular' && (
              <g transform="translate(274, 48)">
                <rect x="0" y="0" width="370" height="214" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
                <text x="16" y="24" className="fill-slate-600 text-[10px] font-semibold">
                  DIMENSIONAL MEASUREMENT (V = l × w × h)
                </text>

                {/* Isometric 3D Block Illustration */}
                <g transform="translate(88, 66)">
                  {/* Front face */}
                  <rect x="0" y="24" width="110" height="72" fill={reg.fill} stroke={reg.stroke} strokeWidth="2" />
                  {/* Top face */}
                  <polygon points="0,24 38,0 148,0 110,24" fill={reg.fill} fillOpacity="0.75" stroke={reg.stroke} strokeWidth="2" />
                  {/* Side face */}
                  <polygon points="110,24 148,0 148,72 110,96" fill={reg.stroke} fillOpacity="0.35" stroke={reg.stroke} strokeWidth="2" />

                  {/* Caliper / Ruler dimension arrows once measured */}
                  {measuredDims ? (
                    <>
                      <line x1="0" y1="112" x2="110" y2="112" stroke="#1d4ed8" strokeWidth="1.5" />
                      <text x="55" y="126" textAnchor="middle" className="fill-blue-700 font-mono text-[11px] font-semibold">
                        l = {reg.dims[0].toFixed(1)} cm
                      </text>
                      <line x1="-14" y1="24" x2="-14" y2="96" stroke="#1d4ed8" strokeWidth="1.5" />
                      <text x="-20" y="64" textAnchor="end" className="fill-blue-700 font-mono text-[11px] font-semibold">
                        h = {reg.dims[2].toFixed(1)} cm
                      </text>
                      <text x="158" y="42" className="fill-blue-700 font-mono text-[11px] font-semibold">
                        w = {reg.dims[1].toFixed(1)} cm
                      </text>
                    </>
                  ) : (
                    <text x="74" y="122" textAnchor="middle" className="fill-slate-400 text-[11px]">
                      Click “Measure Dimensions” below
                    </text>
                  )}
                </g>

                {measuredDims && (
                  <text x="16" y="200" className="fill-slate-700 font-mono text-[11px]">
                    Volume V = {reg.dims[0].toFixed(1)} × {reg.dims[1].toFixed(1)} × {reg.dims[2].toFixed(1)} ={' '}
                    <tspan className="font-semibold fill-slate-900">{regVol.toFixed(1)} cm³</tspan>
                  </text>
                )}
              </g>
            )}

            {mode === 'irregular' && (
              <g transform="translate(264, 42)">
                {/* Eureka Can */}
                <g transform="translate(18, 66)">
                  <rect x="0" y="0" width="116" height="160" rx="3" fill="#e2e8f0" stroke="#475569" strokeWidth="2" />
                  {/* Water filled to spout */}
                  <rect x="2" y="38" width="112" height="120" fill="#38bdf8" fillOpacity="0.45" />
                  {/* Angled Spout */}
                  <path d="M 116 36 L 154 54 L 150 64 L 116 48 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />

                  {/* String & Object */}
                  {immersed ? (
                    <>
                      <line x1="58" y1="-34" x2="58" y2="112" stroke="#475569" strokeWidth="1.5" strokeDasharray="3 2" />
                      <path
                        d="M 38 148 C 30 128, 44 108, 62 110 C 80 112, 88 134, 76 148 Z"
                        fill={irreg.fill}
                        stroke="#1e293b"
                        strokeWidth="1.5"
                      />
                      {/* Dripping displaced water stream */}
                      <path d="M 152 60 Q 174 72, 178 140" fill="none" stroke="#0284c7" strokeWidth="2.5" strokeDasharray="5 3" />
                    </>
                  ) : (
                    <text x="58" y="-12" textAnchor="middle" className="fill-slate-500 text-[10px]">
                      Eureka Can (Full to spout)
                    </text>
                  )}
                </g>

                {/* Measuring Cylinder catching displaced water */}
                <g transform="translate(174, 86)">
                  <rect x="0" y="0" width="46" height="140" rx="2" fill="#ffffff" stroke="#475569" strokeWidth="1.8" />
                  <rect x="-6" y="138" width="58" height="6" rx="2" fill="#94a3b8" />
                  {immersed && (
                    <>
                      <rect
                        x="2"
                        y={138 - (displayedIrregVol / 50) * 120}
                        width="42"
                        height={(displayedIrregVol / 50) * 120}
                        fill="#0ea5e9"
                        fillOpacity="0.55"
                      />
                      {/* Concave Meniscus Curve */}
                      <path
                        d={`M 2 ${138 - (displayedIrregVol / 50) * 120 - 3} Q 23 ${
                          138 - (displayedIrregVol / 50) * 120 + 3
                        }, 44 ${138 - (displayedIrregVol / 50) * 120 - 3}`}
                        fill="none"
                        stroke="#0369a1"
                        strokeWidth="1.6"
                      />
                    </>
                  )}
                  {[10, 20, 30, 40, 50].map((ml) => {
                    const y = 138 - (ml / 50) * 120;
                    return (
                      <g key={ml}>
                        <line x1="2" y1={y} x2="12" y2={y} stroke="#475569" strokeWidth="1" />
                        <text x="15" y={y + 3} className="fill-slate-600 font-mono text-[8px]">
                          {ml}
                        </text>
                      </g>
                    );
                  })}
                </g>

                {/* Zoomed Eye-Level Meniscus Callout */}
                <g transform="translate(248, 52)">
                  <rect x="0" y="0" width="144" height="128" rx="8" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" />
                  <text x="72" y="18" textAnchor="middle" className="fill-slate-500 text-[9px] font-semibold">
                    EYE-LEVEL MENISCUS
                  </text>
                  <rect x="16" y="28" width="112" height="66" rx="4" fill="#f8fafc" stroke="#cbd5e1" />
                  {immersed ? (
                    <>
                      <rect x="17" y="60" width="110" height="33" fill="#38bdf8" fillOpacity="0.45" />
                      <path d="M 17 55 Q 72 67, 127 55" fill="none" stroke="#0369a1" strokeWidth="2.2" />
                      <line x1="16" y1="61" x2="128" y2="61" stroke="#dc2626" strokeWidth="1.2" strokeDasharray="3 2" />
                      <text x="72" y="114" textAnchor="middle" className="fill-blue-700 font-mono text-[13px] font-semibold">
                        V = {displayedIrregVol.toFixed(1)} cm³
                      </text>
                    </>
                  ) : (
                    <text x="72" y="64" textAnchor="middle" className="fill-slate-400 text-[10px]">
                      0.0 cm³ (Not immersed)
                    </text>
                  )}
                </g>
              </g>
            )}

            {mode === 'liquid' && (
              <g transform="translate(274, 48)">
                <rect x="0" y="0" width="370" height="214" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
                <text x="16" y="24" className="fill-slate-600 text-[10px] font-semibold">
                  LIQUID DENSITY PROCEDURE
                </text>
                <g transform="translate(16, 44)" className="text-[11px] fill-slate-700">
                  <text x="0" y="14">1. Empty measuring cylinder sits on the balance (42.5 g).</text>
                  <text x="0" y="38">2. Press TARE to zero the balance (or subtract empty mass).</text>
                  <text x="0" y="62">3. Choose a volume and pour {liq.name} into the cylinder.</text>
                  <text x="0" y="86">4. Read mass (g) and volume (cm³) to find ρ = m / V.</text>
                </g>
                <rect x="16" y="148" width="338" height="48" rx="6" fill="#f8fafc" stroke="#e2e8f0" />
                <text x="28" y="170" className="fill-slate-500 font-mono text-[10px]">
                  Cylinder status: {cylinderTared ? 'TARED (0.0 g)' : 'NOT TARED (42.5 g empty)'}
                </text>
                <text x="28" y="187" className="fill-slate-900 font-mono text-[11px] font-semibold">
                  Poured Volume: {poured ? `${liquidVol.toFixed(1)} cm³` : '0.0 cm³ (Empty)'}
                </text>
              </g>
            )}
          </svg>
        </div>

        {/* Action Strip */}
        <div className="px-4 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTare}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Scale className="w-3.5 h-3.5" />
              Tare / Zero Balance
            </button>

            {mode === 'regular' && (
              <>
                <button
                  type="button"
                  onClick={() => setOnBalance((v) => !v)}
                  className="px-3 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {onBalance ? 'Remove from Balance' : 'Place on Balance'}
                </button>
                <button
                  type="button"
                  onClick={() => setMeasuredDims(true)}
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  Measure Dimensions
                </button>
              </>
            )}

            {mode === 'irregular' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setImmersed(false);
                    setIrregWeighed(true);
                  }}
                  className="px-3 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  1. Weigh Dry Object
                </button>
                <button
                  type="button"
                  onClick={() => setImmersed(true)}
                  disabled={!irregWeighed}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <ArrowDownToLine className="w-3.5 h-3.5" />
                  2. Lower into Eureka Can
                </button>
              </>
            )}

            {mode === 'liquid' && (
              <button
                type="button"
                onClick={() => setPoured((p) => !p)}
                className="px-3 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {poured ? 'Empty Cylinder' : `Pour ${liquidVol} cm³ ${liq.name}`}
              </button>
            )}

            <button
              type="button"
              onClick={resetCurrentMode}
              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs text-slate-600 hover:text-slate-900"
              title="Reset bench"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleRecord}
            disabled={!canRecord}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Record Density
          </button>
        </div>
      </div>

      {/* Sample Selection Controls */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {mode === 'regular' && (
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Select Regular Solid Sample
            </label>
            <select
              value={regId}
              onChange={(e) => {
                setRegId(e.target.value);
                setMeasuredDims(false);
              }}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2"
            >
              {REGULAR_SAMPLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {mode === 'irregular' && (
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Select Irregular Solid Sample
            </label>
            <select
              value={irregId}
              onChange={(e) => {
                setIrregId(e.target.value);
                setIrregWeighed(false);
                setImmersed(false);
              }}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2"
            >
              {IRREGULAR_SAMPLES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {mode === 'liquid' && (
          <>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Select Liquid Sample
              </label>
              <select
                value={liqId}
                onChange={(e) => {
                  setLiqId(e.target.value);
                  setPoured(false);
                }}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2"
              >
                {LIQUID_SAMPLES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700">Volume to Pour</span>
                <span className="font-mono font-semibold text-blue-700">{liquidVol} cm³</span>
              </div>
              <input
                type="range"
                min={20}
                max={90}
                step={10}
                value={liquidVol}
                onChange={(e) => {
                  setLiquidVol(Number(e.target.value));
                  setPoured(false);
                }}
                className="w-full"
              />
            </div>
          </>
        )}

        {mode !== 'liquid' && (
          <div className="text-xs text-slate-600 bg-slate-50 rounded-md p-2.5 border border-slate-100">
            <strong className="text-slate-800">Zero Error Check:</strong> Notice whether the balance reads{' '}
            <span className="font-mono">0.0 g</span> when empty. Always press <strong>Tare / Zero</strong> before taking mass measurements.
          </div>
        )}
      </div>
    </div>
  );
};
