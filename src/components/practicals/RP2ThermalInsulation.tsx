import React, { useEffect, useState } from 'react';
import { FastForward, Pause, Play, PlusCircle, RotateCcw } from 'lucide-react';
import { ApparatusProps } from '../../types/lab';
import { applyLabNoise } from '../../utils/labMath';

interface InsulatorMaterial {
  id: string;
  label: string;
  baseK: number; // Cooling rate constant (per min) at 1 layer with lid
  fill: string;
  patternStroke: string;
}

const INSULATORS: InsulatorMaterial[] = [
  { id: 'none', label: 'No Insulation (Control)', baseK: 0.052, fill: 'transparent', patternStroke: 'transparent' },
  { id: 'foil', label: 'Aluminium Foil', baseK: 0.036, fill: '#cbd5e1', patternStroke: '#64748b' },
  { id: 'newspaper', label: 'Newspaper', baseK: 0.029, fill: '#e7e5e4', patternStroke: '#a8a29e' },
  { id: 'bubblewrap', label: 'Bubble Wrap', baseK: 0.021, fill: '#e0f2fe', patternStroke: '#7dd3fc' },
  { id: 'cotton', label: 'Cotton Wool', baseK: 0.017, fill: '#fef9c3', patternStroke: '#d6d3d1' },
];

const START_TEMP = 80.0;
const ROOM_TEMP = 20.0;

export const RP2ThermalInsulation: React.FC<ApparatusProps> = ({
  realisticNoise,
  onRecordData,
}) => {
  const [part, setPart] = useState<'materials' | 'thickness'>('materials');
  const [materialId, setMaterialId] = useState<string>('bubblewrap');
  const [layers, setLayers] = useState<number>(2);
  const [lidOn, setLidOn] = useState<boolean>(true);
  const [running, setRunning] = useState<boolean>(false);
  const [timeMin, setTimeMin] = useState<number>(0);

  const effectiveMaterial =
    part === 'thickness'
      ? INSULATORS.find((m) => m.id === 'newspaper')!
      : INSULATORS.find((m) => m.id === materialId) ?? INSULATORS[0];

  const effectiveLayers = effectiveMaterial.id === 'none' ? 0 : part === 'thickness' ? layers : 2;

  // Compute cooling constant k (min^-1)
  const lidPenalty = lidOn ? 1.0 : 1.55;
  const layerFactor =
    effectiveMaterial.id === 'none' ? 1.0 : 1 / (1 + 0.28 * Math.max(0, effectiveLayers - 1));
  const k = effectiveMaterial.baseK * layerFactor * lidPenalty;

  const exactTemp = ROOM_TEMP + (START_TEMP - ROOM_TEMP) * Math.exp(-k * timeMin);
  const displayTemp = applyLabNoise(exactTemp, 0.12, realisticNoise);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setTimeMin((t) => {
        if (t >= 20) {
          setRunning(false);
          return 20;
        }
        return t + 0.15;
      });
    }, 150);
    return () => window.clearInterval(id);
  }, [running]);

  const handleReset = () => {
    setRunning(false);
    setTimeMin(0);
  };

  const handleStep3Min = () => {
    setTimeMin((t) => Math.min(20, Math.round((t + 3) * 10) / 10));
  };

  const setupName =
    part === 'thickness'
      ? `Newspaper (${layers} ${layers === 1 ? 'layer' : 'layers'})`
      : effectiveMaterial.id === 'none'
      ? 'Control (None)'
      : effectiveMaterial.label;

  const handleRecord = () => {
    onRecordData({
      setup: setupName,
      timeMin: Number(timeMin.toFixed(1)),
      temp: Number(displayTemp.toFixed(1)),
      drop: Number((START_TEMP - displayTemp).toFixed(1)),
    });
  };

  const thermFrac = Math.min(1, Math.max(0, (exactTemp - 10) / 80));
  const steamOpacity = Math.max(0, (exactTemp - 48) / 40) * (lidOn ? 0.2 : 0.85);
  const wrapWidth = effectiveLayers * 8;

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/60">
          <span className="text-xs font-medium text-slate-700">
            Cooling Beaker Apparatus <span className="text-slate-400 mx-1">·</span> {setupName}
          </span>
          <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md">
            <button
              type="button"
              onClick={() => {
                setPart('materials');
                handleReset();
              }}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                part === 'materials' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Part A: Materials
            </button>
            <button
              type="button"
              onClick={() => {
                setPart('thickness');
                handleReset();
              }}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                part === 'thickness' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Part B: Layers
            </button>
          </div>
        </div>

        <div className="p-4 bg-gradient-to-b from-slate-50/40 to-slate-100/50">
          <svg
            viewBox="0 0 680 310"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Thermal insulation hot water beaker with wrapping, lid, thermometer, and stopclock"
          >
            {/* Lab Bench */}
            <rect x="0" y="266" width="680" height="44" fill="#e2e8f0" />
            <line x1="0" y1="266" x2="680" y2="266" stroke="#cbd5e1" strokeWidth="1.5" />

            {/* Insulated Beaker Assembly (Center-Left) */}
            <g transform="translate(185, 86)">
              {/* Steam wisps if hot */}
              {steamOpacity > 0.05 && (
                <g opacity={steamOpacity} stroke="#94a3b8" strokeWidth="2" fill="none" strokeLinecap="round">
                  <path d="M 50 -10 Q 42 -26, 52 -42" />
                  <path d="M 76 -14 Q 84 -32, 74 -48" />
                  <path d="M 100 -10 Q 94 -26, 102 -40" />
                </g>
              )}

              {/* Outer Insulating Wrap Layers */}
              {effectiveLayers > 0 &&
                Array.from({ length: effectiveLayers }).map((_, i) => {
                  const pad = (effectiveLayers - i) * 7;
                  return (
                    <rect
                      key={i}
                      x={12 - pad}
                      y={24}
                      width={126 + pad * 2}
                      height={152}
                      rx="6"
                      fill={effectiveMaterial.fill}
                      stroke={effectiveMaterial.patternStroke}
                      strokeWidth="1.5"
                    />
                  );
                })}

              {/* 250 cm3 Glass Beaker */}
              <rect
                x="14"
                y="18"
                width="122"
                height="162"
                rx="4"
                fill="#ffffff"
                fillOpacity="0.85"
                stroke="#64748b"
                strokeWidth="2"
              />

              {/* 200 cm3 Hot Water */}
              <rect
                x="17"
                y="46"
                width="116"
                height="131"
                rx="2"
                fill="#38bdf8"
                fillOpacity={0.28 + ((exactTemp - 20) / 60) * 0.25}
              />
              {/* Warmth red-orange tint inside water */}
              <rect
                x="17"
                y="46"
                width="116"
                height="131"
                rx="2"
                fill="#f97316"
                fillOpacity={Math.max(0, (exactTemp - 35) / 140)}
              />

              {/* Beaker graduation ticks */}
              {[50, 100, 150, 200].map((ml, idx) => {
                const y = 152 - idx * 32;
                return (
                  <g key={ml}>
                    <line x1="22" y1={y} x2="36" y2={y} stroke="#475569" strokeWidth="1" />
                    <text x="40" y={y + 3} className="fill-slate-600 font-mono text-[9px]">
                      {ml} ml
                    </text>
                  </g>
                );
              })}

              {/* Cardboard Lid */}
              {lidOn && (
                <rect x="6" y="10" width="138" height="10" rx="2" fill="#b45309" stroke="#78350f" strokeWidth="1.5" />
              )}

              {/* Thermometer */}
              <rect x="78" y="-60" width="9" height="205" rx="4.5" fill="#f8fafc" stroke="#475569" strokeWidth="1.2" />
              <rect
                x="81"
                y={138 - thermFrac * 182}
                width="3"
                height={thermFrac * 182}
                fill="#dc2626"
              />
              <circle cx="82.5" cy="140" r="5" fill="#dc2626" />

              {/* Insulation label tag */}
              <text x="75" y="196" textAnchor="middle" className="fill-slate-700 text-[11px] font-medium">
                {wrapWidth > 0 ? `${effectiveMaterial.label} (${effectiveLayers} layers)` : 'Bare Glass Beaker'}
              </text>
            </g>

            {/* Right Digital Telemetry Panel */}
            <g transform="translate(442, 54)">
              <rect x="0" y="0" width="206" height="186" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
              <text x="16" y="24" className="fill-slate-500 text-[10px] font-medium">DIGITAL THERMOMETER</text>
              <rect x="16" y="34" width="174" height="44" rx="4" fill="#0f172a" />
              <text x="178" y="64" textAnchor="end" className="fill-sky-300 font-mono text-[22px] font-semibold">
                {displayTemp.toFixed(1)} °C
              </text>

              <text x="16" y="102" className="fill-slate-500 text-[10px] font-medium">ELAPSED COOLING TIME</text>
              <rect x="16" y="112" width="174" height="40" rx="4" fill="#0f172a" />
              <text x="178" y="139" textAnchor="end" className="fill-amber-300 font-mono text-[19px] font-semibold">
                {timeMin.toFixed(1)} min
              </text>

              <text x="16" y="172" className="fill-slate-600 font-mono text-[10px]">
                Drop: −{(START_TEMP - displayTemp).toFixed(1)} °C · Lid: {lidOn ? 'Fitted' : 'Off'}
              </text>
            </g>
          </svg>
        </div>

        {/* Action Strip */}
        <div className="px-4 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                running ? 'bg-amber-600 text-white hover:bg-amber-700' : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {running ? 'Pause Timer' : 'Start Cooling'}
            </button>
            <button
              type="button"
              onClick={handleStep3Min}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <FastForward className="w-3.5 h-3.5" />
              Step +3 min
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Refill 80 °C Water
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
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        {part === 'materials' ? (
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Insulating Material (2 layers)
            </label>
            <select
              value={materialId}
              onChange={(e) => {
                setMaterialId(e.target.value);
                handleReset();
              }}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2 text-slate-800 focus:outline-none focus:border-blue-600"
            >
              {INSULATORS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Newspaper Layers: <span className="font-mono text-slate-900">{layers}</span>
            </label>
            <input
              type="range"
              min={1}
              max={4}
              step={1}
              value={layers}
              onChange={(e) => {
                setLayers(Number(e.target.value));
                handleReset();
              }}
              className="w-full"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-0.5">
              <span>1</span>
              <span>2</span>
              <span>3</span>
              <span>4 layers</span>
            </div>
          </div>
        )}

        <div className="flex flex-col justify-center">
          <span className="text-xs font-medium text-slate-700 mb-1.5">Control Variable: Lid</span>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={lidOn}
              onChange={(e) => setLidOn(e.target.checked)}
              className="rounded border-slate-300 text-blue-700"
            />
            Cardboard lid fitted (reduces convection &amp; evaporation)
          </label>
        </div>

        <div className="text-xs text-slate-600 bg-slate-50 rounded-md p-2.5 border border-slate-100">
          <div className="font-medium text-slate-800 mb-0.5">Tip for multi-curve comparison</div>
          Log readings at 0, 3, 6, 9, 12, and 15 min for one insulator, then switch insulator and refill to 80 °C to overlay curves.
        </div>
      </div>
    </div>
  );
};
