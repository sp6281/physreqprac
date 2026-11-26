import React, { useEffect, useState } from 'react';
import { AlertTriangle, Minus, Plus, PlusCircle, RotateCcw } from 'lucide-react';
import { ApparatusProps } from '../../types/lab';
import { applyLabNoise } from '../../utils/labMath';

interface SpringSpec {
  id: string;
  name: string;
  k: number; // N/m
  elasticLimitN: number;
}

const SPRINGS: SpringSpec[] = [
  { id: 'standard', name: 'Standard Steel (k = 25 N/m)', k: 25, elasticLimitN: 7 },
  { id: 'soft', name: 'Soft Brass (k = 20 N/m)', k: 20, elasticLimitN: 6 },
  { id: 'stiff', name: 'Stiff Steel (k = 40 N/m)', k: 40, elasticLimitN: 9 },
];

const NATURAL_LENGTH_CM = 15.0;

export const RP6HookesLaw: React.FC<ApparatusProps> = ({
  realisticNoise,
  onRecordData,
}) => {
  const [springId, setSpringId] = useState<string>('standard');
  const [massesCount, setMassesCount] = useState<number>(0); // each 100g ≈ 1.0 N
  const [wobble, setWobble] = useState<number>(0);

  const spring = SPRINGS.find((s) => s.id === springId) ?? SPRINGS[0];
  const forceN = massesCount * 1.0;

  // Compute physical extension (m): linear up to elastic limit, nonlinear past limit
  const computeExtensionM = (f: number): number => {
    if (f <= spring.elasticLimitN) {
      return f / spring.k;
    }
    const linearPart = spring.elasticLimitN / spring.k;
    const excess = f - spring.elasticLimitN;
    return linearPart + (excess / spring.k) * (1 + 0.35 * excess);
  };

  const exactExtM = computeExtensionM(forceN);
  const exactLengthCm = NATURAL_LENGTH_CM + exactExtM * 100;
  const displayLengthCm = applyLabNoise(exactLengthCm, 0.12, realisticNoise);
  const displayExtM = Math.max(0, (displayLengthCm - NATURAL_LENGTH_CM) / 100);

  // Brief damped spring bounce when mass changes
  useEffect(() => {
    if (massesCount === 0) return;
    setWobble(1);
    const t = window.setTimeout(() => setWobble(0), 220);
    return () => window.clearTimeout(t);
  }, [massesCount]);

  const handleRecord = () => {
    onRecordData({
      springType: spring.name.split(' (')[0],
      force: Number(forceN.toFixed(1)),
      lengthCm: Number(displayLengthCm.toFixed(1)),
      extensionM: Number(displayExtM.toFixed(3)),
    });
  };

  // Visual scaling on 60 cm ruler (0 cm -> y=34, 60 cm -> y=274 => 4 px/cm)
  const topAnchorY = 34;
  const clampedLengthCm = Math.min(58, exactLengthCm + wobble * 1.2);
  const pointerY = topAnchorY + clampedLengthCm * 4;
  const pastLimit = forceN > spring.elasticLimitN;

  // Generate helical spring SVG path
  const coilCount = 14;
  const springStartY = topAnchorY + 8;
  const springEndY = Math.max(springStartY + 24, pointerY - 12);
  const coilStep = (springEndY - springStartY) / coilCount;
  let springPath = `M 200 ${topAnchorY} L 200 ${springStartY}`;
  for (let i = 0; i < coilCount; i++) {
    const y1 = springStartY + i * coilStep + coilStep * 0.25;
    const y2 = springStartY + i * coilStep + coilStep * 0.75;
    const y3 = springStartY + (i + 1) * coilStep;
    springPath += ` L 214 ${y1} L 186 ${y2} L 200 ${y3}`;
  }
  springPath += ` L 200 ${pointerY}`;

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/60">
          <span className="text-xs font-medium text-slate-700">
            Hooke’s Law Clamp Stand <span className="text-slate-400 mx-1">·</span> {spring.name}
          </span>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            Load: {forceN.toFixed(1)} N ({massesCount * 100} g)
          </span>
        </div>

        <div className="p-4 bg-gradient-to-b from-slate-50/40 to-slate-100/50">
          <svg
            viewBox="0 0 680 330"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Clamp stand with hanging spring, slotted masses, vertical metre ruler, and eye-level magnifier"
          >
            {/* Lab Bench */}
            <rect x="0" y="294" width="680" height="36" fill="#e2e8f0" />
            <line x1="0" y1="294" x2="680" y2="294" stroke="#cbd5e1" strokeWidth="1.5" />

            {/* Retort Clamp Stand & G-Clamp (Left) */}
            <rect x="66" y="282" width="128" height="12" rx="2" fill="#334155" />
            {/* G-clamp securing base */}
            <path d="M 76 282 L 76 312 L 106 312 L 106 298" fill="none" stroke="#1d4ed8" strokeWidth="4" />
            <rect x="92" y="20" width="10" height="264" fill="#64748b" />
            {/* Clamp Arm */}
            <rect x="86" y="26" width="124" height="10" rx="2" fill="#475569" />
            <circle cx="97" cy="31" r="6" fill="#1e293b" />

            {/* Vertical Metre Ruler (Right of Spring) */}
            <g transform="translate(262, 34)">
              <rect x="0" y="0" width="44" height="248" fill="#fef3c7" stroke="#b45309" strokeWidth="1.5" />
              {Array.from({ length: 13 }).map((_, idx) => {
                const cm = idx * 5;
                const y = cm * 4;
                const major = cm % 10 === 0;
                return (
                  <g key={cm}>
                    <line
                      x1="0"
                      y1={y}
                      x2={major ? 18 : 11}
                      y2={y}
                      stroke="#78350f"
                      strokeWidth={major ? 1.2 : 0.8}
                    />
                    {major && (
                      <text x="22" y={y + 3.5} className="fill-amber-950 font-mono text-[9px]">
                        {cm}
                      </text>
                    )}
                  </g>
                );
              })}
              <text x="22" y="242" textAnchor="middle" className="fill-amber-900/75 text-[8px] font-mono">
                cm
              </text>
            </g>

            {/* Unstretched L0 reference dashed line */}
            <line
              x1="175"
              y1={topAnchorY + NATURAL_LENGTH_CM * 4}
              x2="262"
              y2={topAnchorY + NATURAL_LENGTH_CM * 4}
              stroke="#94a3b8"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <text x="170" y={topAnchorY + NATURAL_LENGTH_CM * 4 + 3} textAnchor="end" className="fill-slate-500 font-mono text-[9px]">
              L₀ = 15.0 cm
            </text>

            {/* Helical Spring */}
            <path
              d={springPath}
              fill="none"
              stroke={pastLimit ? '#dc2626' : '#334155'}
              strokeWidth="2.4"
              strokeLinejoin="round"
              style={{ transition: 'all 180ms cubic-bezier(0.16, 1, 0.3, 1)' }}
            />

            {/* Horizontal Pointer Pin pointing to Ruler */}
            <line
              x1="200"
              y1={pointerY}
              x2="260"
              y2={pointerY}
              stroke="#dc2626"
              strokeWidth="2"
              style={{ transition: 'all 180ms cubic-bezier(0.16, 1, 0.3, 1)' }}
            />
            <polygon
              points={`261,${pointerY} 253,${pointerY - 4} 253,${pointerY + 4}`}
              fill="#dc2626"
            />

            {/* Slotted 100 g Masses Stack */}
            <g transform={`translate(200, ${pointerY})`} style={{ transition: 'all 180ms cubic-bezier(0.16, 1, 0.3, 1)' }}>
              {/* Hanger hook */}
              <circle cx="0" cy="4" r="3.5" fill="none" stroke="#475569" strokeWidth="1.5" />
              {Array.from({ length: massesCount }).map((_, idx) => (
                <rect
                  key={idx}
                  x="-15"
                  y={8 + idx * 6.5}
                  width="30"
                  height="5.5"
                  rx="1"
                  fill={idx % 2 === 0 ? '#94a3b8' : '#cbd5e1'}
                  stroke="#475569"
                  strokeWidth="0.9"
                />
              ))}
            </g>

            {/* Right Panel: Parallax-Free Eye-Level Magnifier + Readouts */}
            <g transform="translate(362, 34)">
              <rect x="0" y="0" width="286" height="236" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
              <text x="16" y="22" className="fill-slate-600 text-[10px] font-semibold">
                EYE-LEVEL RULER MAGNIFIER (NO PARALLAX)
              </text>

              {/* Magnifier Viewport */}
              <g transform="translate(16, 34)">
                <rect x="0" y="0" width="254" height="92" rx="6" fill="#fffbeb" stroke="#d97706" strokeWidth="1.5" />
                {/* Magnified tick window centered around displayLengthCm */}
                {[-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2].map((delta) => {
                  const tickVal = Math.round((displayLengthCm + delta) * 2) / 2;
                  const offsetCm = tickVal - displayLengthCm;
                  const y = 46 + offsetCm * 20;
                  if (y < 6 || y > 86) return null;
                  const isWhole = Math.abs(tickVal - Math.round(tickVal)) < 0.01;
                  return (
                    <g key={tickVal}>
                      <line
                        x1="150"
                        y1={y}
                        x2={isWhole ? 190 : 172}
                        y2={y}
                        stroke="#78350f"
                        strokeWidth={isWhole ? 1.5 : 1}
                      />
                      {isWhole && (
                        <text x="198" y={y + 4} className="fill-amber-950 font-mono text-[11px]">
                          {tickVal.toFixed(0)} cm
                        </text>
                      )}
                    </g>
                  );
                })}
                {/* Red pointer needle fixed at centre of eye-level magnifier */}
                <line x1="20" y1="46" x2="148" y2="46" stroke="#dc2626" strokeWidth="2.5" />
                <polygon points="150,46 138,41 138,51" fill="#dc2626" />
                <text x="20" y="34" className="fill-rose-700 font-mono text-[11px] font-semibold">
                  L = {displayLengthCm.toFixed(1)} cm
                </text>
              </g>

              {/* Digital Summary Readouts */}
              <g transform="translate(16, 140)">
                <rect x="0" y="0" width="122" height="78" rx="5" fill="#0f172a" />
                <text x="10" y="18" className="fill-slate-400 text-[9px] font-mono">FORCE (F = mg)</text>
                <text x="112" y="48" textAnchor="end" className="fill-amber-300 font-mono text-[20px] font-semibold">
                  {forceN.toFixed(1)} N
                </text>
                <text x="10" y="68" className="fill-slate-400 text-[9px] font-mono">
                  {massesCount} × 100 g masses
                </text>

                <rect x="132" y="0" width="122" height="78" rx="5" fill="#0f172a" />
                <text x="142" y="18" className="fill-slate-400 text-[9px] font-mono">EXTENSION (L − L₀)</text>
                <text x="244" y="48" textAnchor="end" className="fill-emerald-400 font-mono text-[20px] font-semibold">
                  {displayExtM.toFixed(3)} m
                </text>
                <text x="142" y="68" className="fill-slate-400 text-[9px] font-mono">
                  {(displayExtM * 100).toFixed(1)} cm stretched
                </text>
              </g>
            </g>
          </svg>
        </div>

        {/* Action Strip */}
        <div className="px-4 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMassesCount((c) => Math.max(0, c - 1))}
              disabled={massesCount <= 0}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Minus className="w-3.5 h-3.5" />
              Remove 100 g
            </button>
            <button
              type="button"
              onClick={() => setMassesCount((c) => Math.min(10, c + 1))}
              disabled={massesCount >= 10}
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add 100 g (+1.0 N)
            </button>
            <button
              type="button"
              onClick={() => setMassesCount(0)}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Unload
            </button>
          </div>

          <button
            type="button"
            onClick={handleRecord}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Record Reading
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Select Spring Specimen
          </label>
          <select
            value={springId}
            onChange={(e) => {
              setSpringId(e.target.value);
              setMassesCount(0);
            }}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2 text-slate-800"
          >
            {SPRINGS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-600 bg-slate-50 rounded-md p-2.5 border border-slate-100">
          <strong className="text-slate-800">Gradient Analysis:</strong> Record readings from 0 N up to {spring.elasticLimitN} N. In the linear Hookean region, the gradient of Force vs Extension gives the spring constant <span className="font-mono">k</span>.
        </div>
      </div>

      {pastLimit && (
        <div className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-md px-3 py-2 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>
            <strong>Limit of Proportionality Exceeded (&gt; {spring.elasticLimitN} N):</strong> Force is no longer directly proportional to extension. Exclude points past the limit when computing spring constant <span className="font-mono">k</span>.
          </span>
        </div>
      )}
    </div>
  );
};
