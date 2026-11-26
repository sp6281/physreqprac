import React, { useState } from 'react';
import { Compass, PlusCircle } from 'lucide-react';
import { ApparatusProps } from '../../types/lab';
import { applyLabNoise } from '../../utils/labMath';

interface OpticalMedium {
  id: string;
  name: string;
  short: string;
  type: 'transparent' | 'mirror' | 'rough';
  n: number;
  fill: string;
  stroke: string;
}

const MEDIA: OpticalMedium[] = [
  { id: 'glass', name: 'Rectangular Glass Block (n = 1.50)', short: 'Glass', type: 'transparent', n: 1.50, fill: 'rgba(186, 230, 253, 0.25)', stroke: '#7dd3fc' },
  { id: 'perspex', name: 'Perspex / Acrylic Block (n = 1.49)', short: 'Perspex', type: 'transparent', n: 1.49, fill: 'rgba(224, 231, 255, 0.25)', stroke: '#a5b4fc' },
  { id: 'water', name: 'Water-Filled Cell (n = 1.33)', short: 'Water', type: 'transparent', n: 1.33, fill: 'rgba(56, 189, 248, 0.22)', stroke: '#38bdf8' },
  { id: 'mirror', name: 'Plane Mirror (Specular Reflection)', short: 'Plane Mirror', type: 'mirror', n: 1.0, fill: '#94a3b8', stroke: '#e2e8f0' },
  { id: 'rough', name: 'Frosted Paper (Diffuse Reflection)', short: 'Rough Surface', type: 'rough', n: 1.0, fill: '#64748b', stroke: '#cbd5e1' },
];

export const RP9Light: React.FC<ApparatusProps> = ({
  realisticNoise,
  onRecordData,
}) => {
  const [mediumId, setMediumId] = useState<string>('glass');
  const [angleI, setAngleI] = useState<number>(40); // degrees from normal
  const [showProtractor, setShowProtractor] = useState<boolean>(true);
  const [showNormal, setShowNormal] = useState<boolean>(true);

  const medium = MEDIA.find((m) => m.id === mediumId) ?? MEDIA[0];

  // Exact Optics Calculations
  const radI = (angleI * Math.PI) / 180;
  const angleReflExact = angleI;
  const sinR = Math.sin(radI) / medium.n;
  const radRefr = medium.type === 'transparent' ? Math.asin(Math.min(1, sinR)) : 0;
  const angleRefrExact = (radRefr * 180) / Math.PI;

  const measI = angleI;
  const measRefl =
    medium.type === 'rough'
      ? NaN
      : Math.max(0, applyLabNoise(angleReflExact, 0.4, realisticNoise));
  const measRefr =
    medium.type === 'transparent'
      ? Math.max(0, applyLabNoise(angleRefrExact, 0.4, realisticNoise))
      : NaN;

  const snellRatio =
    medium.type === 'transparent' && measI > 2 && Number.isFinite(measRefr) && measRefr > 0.5
      ? Math.sin((measI * Math.PI) / 180) / Math.sin((measRefr * Math.PI) / 180)
      : NaN;

  const handleRecord = () => {
    onRecordData({
      medium: medium.short,
      angleI: Number(measI.toFixed(1)),
      angleRefl: Number.isFinite(measRefl) ? Number(measRefl.toFixed(1)) : 'Diffuse',
      angleRefr: Number.isFinite(measRefr) ? Number(measRefr.toFixed(1)) : '—',
      ratio: Number.isFinite(snellRatio) ? Number(snellRatio.toFixed(2)) : '—',
    });
  };

  // Optical bench coordinates: Incidence point P = (340, 145)
  const px = 340;
  const py = 145;
  const blockH = 92;
  const rayLen = 140;

  // Incident ray starts top-left of normal
  const incStartX = px - rayLen * Math.sin(radI);
  const incStartY = py - rayLen * Math.cos(radI);

  // Reflected ray goes top-right of normal
  const reflEndX = px + rayLen * Math.sin(radI);
  const reflEndY = py - rayLen * Math.cos(radI);

  // Refracted ray inside block (y = py to py + blockH)
  const exitX = px + blockH * Math.tan(radRefr);
  const exitY = py + blockH;

  // Emergent ray leaving bottom of rectangular block (parallel to incident ray)
  const emergEndX = exitX + 95 * Math.sin(radI);
  const emergEndY = exitY + 95 * Math.cos(radI);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/60">
          <span className="text-xs font-medium text-slate-700">
            Dark-Room Optical Ray Table <span className="text-slate-400 mx-1">·</span> {medium.name}
          </span>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            i = {measI.toFixed(1)}°
            {Number.isFinite(measRefr) ? ` · r_refr = ${measRefr.toFixed(1)}°` : ''}
          </span>
        </div>

        <div className="p-4 bg-[#0B1120]">
          <svg
            viewBox="0 0 680 325"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Optical ray table showing ray box, normal line, 360 degree protractor, block, incident, reflected, and refracted light rays"
          >
            {/* Subtle dark optical bench grid */}
            <defs>
              <pattern id="optical-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.7" />
              </pattern>
            </defs>
            <rect x="0" y="0" width="680" height="325" fill="url(#optical-grid)" />

            {/* 360° Protractor Overlay centered on incidence point (px, py) */}
            {showProtractor && (
              <g transform={`translate(${px}, ${py})`} opacity="0.68">
                <circle cx="0" cy="0" r="108" fill="none" stroke="#64748b" strokeWidth="1" />
                <circle cx="0" cy="0" r="88" fill="none" stroke="#334155" strokeWidth="0.8" />
                {Array.from({ length: 36 }).map((_, idx) => {
                  const deg = idx * 10;
                  const rad = (deg * Math.PI) / 180;
                  const isMajor = deg % 30 === 0;
                  const r1 = isMajor ? 92 : 100;
                  const r2 = 108;
                  const x1 = r1 * Math.sin(rad);
                  const y1 = -r1 * Math.cos(rad);
                  const x2 = r2 * Math.sin(rad);
                  const y2 = -r2 * Math.cos(rad);
                  return (
                    <line
                      key={deg}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={isMajor ? '#94a3b8' : '#475569'}
                      strokeWidth={isMajor ? 1.2 : 0.7}
                    />
                  );
                })}
                <text x="0" y="-114" textAnchor="middle" className="fill-slate-400 font-mono text-[9px]">
                  0° (Normal)
                </text>
                <text x="116" y="3" className="fill-slate-400 font-mono text-[9px]">90°</text>
                <text x="-116" y="3" textAnchor="end" className="fill-slate-400 font-mono text-[9px]">90°</text>
              </g>
            )}

            {/* Optical Block or Mirror Surface */}
            {medium.type === 'transparent' && (
              <rect
                x="180"
                y={py}
                width="320"
                height={blockH}
                fill={medium.fill}
                stroke={medium.stroke}
                strokeWidth="2"
              />
            )}

            {medium.type === 'mirror' && (
              <g>
                <line x1="170" y1={py} x2="510" y2={py} stroke="#e2e8f0" strokeWidth="4" />
                {/* Mirror backing hatch marks */}
                {Array.from({ length: 24 }).map((_, idx) => (
                  <line
                    key={idx}
                    x1={176 + idx * 14}
                    y1={py + 2}
                    x2={168 + idx * 14}
                    y2={py + 12}
                    stroke="#64748b"
                    strokeWidth="1.2"
                  />
                ))}
              </g>
            )}

            {medium.type === 'rough' && (
              <path
                d={`M 170 ${py} ${Array.from({ length: 34 })
                  .map((_, i) => `L ${175 + i * 10} ${py + (i % 2 === 0 ? -3 : 3)}`)
                  .join(' ')}`}
                fill="none"
                stroke="#cbd5e1"
                strokeWidth="3"
              />
            )}

            {/* Normal Lines (90° dashed guide) */}
            {showNormal && (
              <>
                <line
                  x1={px}
                  y1={py - 120}
                  x2={px}
                  y2={py + 120}
                  stroke="#94a3b8"
                  strokeWidth="1.2"
                  strokeDasharray="5 4"
                />
                {medium.type === 'transparent' && (
                  <line
                    x1={exitX}
                    y1={exitY - 30}
                    x2={exitX}
                    y2={exitY + 60}
                    stroke="#64748b"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                )}
              </>
            )}

            {/* Incident Ray */}
            <line
              x1={incStartX}
              y1={incStartY}
              x2={px}
              y2={py}
              stroke="#fbbf24"
              strokeWidth="3"
            />

            {/* Ray Box Housing positioned along incident angle */}
            <g transform={`translate(${incStartX}, ${incStartY}) rotate(${angleI - 90})`}>
              <rect x="-36" y="-12" width="38" height="24" rx="3" fill="#334155" stroke="#94a3b8" strokeWidth="1.5" />
              <rect x="-2" y="-3" width="5" height="6" fill="#fef08a" />
            </g>

            {/* Reflected Ray(s) */}
            {medium.type === 'rough' ? (
              /* Diffuse scattered rays */
              [-62, -35, -10, 18, 42, 68].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                return (
                  <line
                    key={deg}
                    x1={px}
                    y1={py}
                    x2={px + 95 * Math.sin(rad)}
                    y2={py - 95 * Math.cos(rad)}
                    stroke="#fbbf24"
                    strokeWidth="1.6"
                    strokeOpacity="0.5"
                    strokeDasharray="4 2"
                  />
                );
              })
            ) : (
              <line
                x1={px}
                y1={py}
                x2={reflEndX}
                y2={reflEndY}
                stroke="#fbbf24"
                strokeWidth={medium.type === 'mirror' ? '3' : '1.8'}
                strokeOpacity={medium.type === 'mirror' ? '0.95' : '0.45'}
              />
            )}

            {/* Refracted & Emergent Rays for Transparent Blocks */}
            {medium.type === 'transparent' && (
              <>
                <line
                  x1={px}
                  y1={py}
                  x2={exitX}
                  y2={exitY}
                  stroke="#38bdf8"
                  strokeWidth="3"
                />
                <line
                  x1={exitX}
                  y1={exitY}
                  x2={emergEndX}
                  y2={emergEndY}
                  stroke="#fbbf24"
                  strokeWidth="2.6"
                />
              </>
            )}

            {/* Live Measurement Corner Readout */}
            <g transform="translate(18, 18)">
              <rect x="0" y="0" width="166" height="92" rx="6" fill="#0f172a" fillOpacity="0.92" stroke="#334155" />
              <text x="12" y="20" className="fill-slate-400 text-[9px] font-mono">ANGLE MEASUREMENTS</text>
              <text x="12" y="40" className="fill-amber-300 font-mono text-[12px]">
                Incidence i = {measI.toFixed(1)}°
              </text>
              <text x="12" y="58" className="fill-slate-200 font-mono text-[12px]">
                Reflection r = {Number.isFinite(measRefl) ? `${measRefl.toFixed(1)}°` : 'Diffuse'}
              </text>
              <text x="12" y="76" className="fill-sky-300 font-mono text-[12px]">
                Refraction r = {Number.isFinite(measRefr) ? `${measRefr.toFixed(1)}°` : '—'}
              </text>
            </g>

            {Number.isFinite(snellRatio) && (
              <g transform="translate(500, 18)">
                <rect x="0" y="0" width="162" height="50" rx="6" fill="#0f172a" fillOpacity="0.92" stroke="#334155" />
                <text x="12" y="19" className="fill-slate-400 text-[9px] font-mono">SNELL RATIO (sin i / sin r)</text>
                <text x="12" y="39" className="fill-emerald-400 font-mono text-[14px] font-semibold">
                  n ≈ {snellRatio.toFixed(2)}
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
              onClick={() => setShowProtractor((p) => !p)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                showProtractor ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              {showProtractor ? 'Hide Protractor' : 'Show Protractor'}
            </button>
            <button
              type="button"
              onClick={() => setShowNormal((n) => !n)}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {showNormal ? 'Hide Normal Line' : 'Show Normal Line'}
            </button>
          </div>

          <button
            type="button"
            onClick={handleRecord}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Record Angles
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Optical Block or Reflecting Surface
          </label>
          <select
            value={mediumId}
            onChange={(e) => setMediumId(e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2 text-slate-800"
          >
            {MEDIA.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <label className="font-medium text-slate-700">Angle of Incidence (i from Normal)</label>
            <span className="font-mono font-semibold text-blue-700">{angleI}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={75}
            step={5}
            value={angleI}
            onChange={(e) => setAngleI(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-0.5">
            <span>0°</span>
            <span>25°</span>
            <span>50°</span>
            <span>75°</span>
          </div>
        </div>
      </div>
    </div>
  );
};
