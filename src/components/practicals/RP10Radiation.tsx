import React, { useEffect, useState } from 'react';
import { Flame, PlusCircle, RotateCw } from 'lucide-react';
import { ApparatusProps } from '../../types/lab';
import { applyLabNoise } from '../../utils/labMath';

interface CubeFace {
  id: string;
  name: string;
  emissivity: number; // Relative IR emission factor
  fill: string;
  stroke: string;
  sheen: boolean;
}

const CUBE_FACES: CubeFace[] = [
  { id: 'matt-black', name: 'Matt Black', emissivity: 0.96, fill: '#1e293b', stroke: '#0f172a', sheen: false },
  { id: 'matt-white', name: 'Matt White', emissivity: 0.85, fill: '#f8fafc', stroke: '#cbd5e1', sheen: false },
  { id: 'shiny-black', name: 'Shiny Black', emissivity: 0.62, fill: '#0f172a', stroke: '#475569', sheen: true },
  { id: 'shiny-silver', name: 'Shiny Silver', emissivity: 0.14, fill: '#cbd5e1', stroke: '#64748b', sheen: true },
];

const ROOM_TEMP = 20.0;

export const RP10Radiation: React.FC<ApparatusProps> = ({
  realisticNoise,
  onRecordData,
}) => {
  const [faceIdx, setFaceIdx] = useState<number>(0);
  const [filled, setFilled] = useState<boolean>(true);
  const [waterTemp, setWaterTemp] = useState<number>(85.0);
  const [distanceCm, setDistanceCm] = useState<number>(10);

  const face = CUBE_FACES[faceIdx];

  // Very gradual realistic water cooling inside cube
  useEffect(() => {
    if (!filled) return;
    const id = window.setInterval(() => {
      setWaterTemp((t) => Math.max(ROOM_TEMP, t - 0.04));
    }, 1000);
    return () => window.clearInterval(id);
  }, [filled]);

  // Stefan-Boltzmann scaled relative IR intensity detected at distance d (cm)
  const excessT = filled ? Math.max(0, waterTemp - ROOM_TEMP) : 0;
  // Distance falloff (inverse-square-like with finite face geometry)
  const distFactor = Math.pow(10 / Math.max(5, distanceCm), 1.45);
  const exactIR = excessT * 1.42 * face.emissivity * distFactor;
  const measIR = filled ? Math.max(0.2, applyLabNoise(exactIR, 1.1, realisticNoise)) : 0;

  const handleRecord = () => {
    if (!filled) return;
    onRecordData({
      surface: face.name,
      waterTemp: Number(waterTemp.toFixed(1)),
      distance: distanceCm,
      irReading: Number(measIR.toFixed(1)),
    });
  };

  // Visual detector x-coordinate: 5 cm -> x=350, 30 cm -> x=550 (8 px/cm)
  const detectorX = 310 + distanceCm * 8;
  const waveIntensity = Math.min(1, exactIR / 85);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/60">
          <span className="text-xs font-medium text-slate-700">
            Leslie Cube Infrared Bench <span className="text-slate-400 mx-1">·</span> Facing Detector: {face.name}
          </span>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            Water: {filled ? `${waterTemp.toFixed(1)} °C` : 'Empty'} · d = {distanceCm} cm
          </span>
        </div>

        <div className="p-4 bg-gradient-to-b from-slate-50/40 to-slate-100/50">
          <svg
            viewBox="0 0 680 310"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Leslie cube filled with hot water on a heatproof mat with infrared waves travelling to a handheld IR detector on a centimetre ruler"
          >
            {/* Lab Bench */}
            <rect x="0" y="256" width="680" height="54" fill="#e2e8f0" />
            <line x1="0" y1="256" x2="680" y2="256" stroke="#cbd5e1" strokeWidth="1.5" />

            {/* Heatproof Mat under Leslie Cube */}
            <rect x="92" y="246" width="196" height="12" rx="2" fill="#94a3b8" stroke="#64748b" />

            {/* Leslie Cube (Left-Center) */}
            <g transform="translate(124, 108)">
              {/* Top Face (with insulated stopper) */}
              <polygon points="0,24 38,0 162,0 124,24" fill="#cbd5e1" stroke="#475569" strokeWidth="1.5" />
              {/* Water fill stopper */}
              <ellipse cx="81" cy="12" rx="14" ry="6" fill="#475569" stroke="#1e293b" />
              <rect x="76" y="-4" width="10" height="14" rx="2" fill="#dc2626" />

              {/* Left/Front Side Face */}
              <rect x="0" y="24" width="124" height="114" fill="#94a3b8" stroke="#475569" strokeWidth="1.5" />
              <text x="62" y="76" textAnchor="middle" className="fill-slate-800 text-[10px] font-semibold">
                LESLIE CUBE
              </text>
              <text x="62" y="94" textAnchor="middle" className="fill-slate-700 font-mono text-[10px]">
                {filled ? `${waterTemp.toFixed(1)} °C` : 'Empty'}
              </text>

              {/* Active Face Facing Right towards IR Detector */}
              <polygon
                points="124,24 162,0 162,114 124,138"
                fill={face.fill}
                stroke={face.stroke}
                strokeWidth="2"
              />
              {/* Glossy sheen stripe for Shiny Black / Shiny Silver */}
              {face.sheen && (
                <polygon
                  points="134,18 148,9 148,123 134,132"
                  fill="#ffffff"
                  fillOpacity="0.32"
                />
              )}

              <text x="143" y="156" textAnchor="middle" className="fill-slate-700 text-[10px] font-semibold">
                {face.name}
              </text>
            </g>

            {/* Emitted Infrared Wavy Rays travelling from active face to IR detector */}
            {filled && waveIntensity > 0.04 && (
              <g
                stroke="#ef4444"
                fill="none"
                strokeWidth={1.5 + waveIntensity * 1.8}
                strokeOpacity={0.22 + waveIntensity * 0.72}
              >
                {[145, 174, 203].map((ry) => (
                  <path
                    key={ry}
                    d={`M 290 ${ry} Q ${290 + (detectorX - 290) * 0.25} ${ry - 8}, ${290 + (detectorX - 290) * 0.5} ${ry} T ${detectorX - 10} ${ry}`}
                    strokeDasharray="6 4"
                  />
                ))}
              </g>
            )}

            {/* 30 cm Ruler Track on Bench */}
            <g transform="translate(286, 240)">
              <rect x="0" y="0" width="290" height="22" rx="2" fill="#fef3c7" stroke="#b45309" strokeWidth="1.2" />
              {[0, 5, 10, 15, 20, 25, 30].map((cm) => {
                const x = cm * 8 + 24;
                return (
                  <g key={cm}>
                    <line x1={x} y1="0" x2={x} y2="9" stroke="#78350f" strokeWidth="1.2" />
                    <text x={x} y="18" textAnchor="middle" className="fill-amber-950 font-mono text-[8px]">
                      {cm}
                    </text>
                  </g>
                );
              })}
              <text x="278" y="16" textAnchor="end" className="fill-amber-900 text-[8px] font-mono">
                cm
              </text>
            </g>

            {/* Handheld Digital Infrared Detector */}
            <g transform={`translate(${detectorX}, 136)`}>
              {/* Sensor Cone facing left */}
              <polygon points="0,38 -14,26 -14,50" fill="#334155" />
              {/* Detector Body */}
              <rect x="0" y="12" width="118" height="58" rx="6" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
              <text x="10" y="27" className="fill-slate-400 text-[8px] font-mono">
                IR DETECTOR
              </text>
              <rect x="10" y="33" width="98" height="28" rx="3" fill="#0f172a" />
              <text x="100" y="52" textAnchor="end" className="fill-rose-400 font-mono text-[14px] font-semibold">
                {measIR.toFixed(1)} W/m²
              </text>
              {/* Stand stem down to ruler */}
              <rect x="4" y="70" width="10" height="34" fill="#64748b" />
              <polygon points="9,106 4,98 14,98" fill="#dc2626" />
            </g>
          </svg>
        </div>

        {/* Action Strip */}
        <div className="px-4 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFaceIdx((i) => (i + 1) % CUBE_FACES.length)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Rotate Cube (Next Face)
            </button>
            <button
              type="button"
              onClick={() => {
                setFilled(true);
                setWaterTemp(85.0);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Flame className="w-3.5 h-3.5 text-amber-600" />
              Refill 85 °C Water
            </button>
          </div>

          <button
            type="button"
            onClick={handleRecord}
            disabled={!filled}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Record IR Reading
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <span className="block text-xs font-medium text-slate-700 mb-1.5">
            Select Active Leslie Cube Face
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {CUBE_FACES.map((f, idx) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFaceIdx(idx)}
                className={`py-1.5 px-2.5 text-xs font-medium rounded-md border text-left transition-colors ${
                  faceIdx === idx
                    ? 'bg-blue-50 border-blue-600 text-blue-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {f.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <label className="font-medium text-slate-700">
              IR Detector Distance (Control Variable)
            </label>
            <span className="font-mono font-semibold text-blue-700">{distanceCm} cm</span>
          </div>
          <input
            type="range"
            min={5}
            max={30}
            step={1}
            value={distanceCm}
            onChange={(e) => setDistanceCm(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-0.5">
            <span>5 cm</span>
            <span>10 cm (recommended)</span>
            <span>20 cm</span>
            <span>30 cm</span>
          </div>
        </div>
      </div>
    </div>
  );
};
