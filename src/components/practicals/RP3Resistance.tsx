import React, { useEffect, useState } from 'react';
import { AlertTriangle, PlusCircle, Power } from 'lucide-react';
import { ApparatusProps } from '../../types/lab';
import { applyLabNoise } from '../../utils/labMath';

type CircuitMode = 'wire' | 'resistors';
type ComboMode = 'r1' | 'r2' | 'series' | 'parallel';

const WIRE_TYPES = [
  { id: 'swg32', name: 'Constantan 32 SWG (Thin)', ohmPerCm: 0.085 },
  { id: 'swg28', name: 'Constantan 28 SWG (Medium)', ohmPerCm: 0.042 },
  { id: 'nichrome', name: 'Nichrome 30 SWG', ohmPerCm: 0.112 },
];

export const RP3Resistance: React.FC<ApparatusProps> = ({
  realisticNoise,
  onRecordData,
}) => {
  const [mode, setMode] = useState<CircuitMode>('wire');
  const [wireId, setWireId] = useState<string>('swg32');
  const [lengthCm, setLengthCm] = useState<number>(40);
  const [supplyV, setSupplyV] = useState<number>(2.0);
  const [switchClosed, setSwitchClosed] = useState<boolean>(false);
  const [heatDrift, setHeatDrift] = useState<number>(0); // simulates heating if switch left on

  // Part B resistors
  const [r1, setR1] = useState<number>(10);
  const [r2, setR2] = useState<number>(20);
  const [combo, setCombo] = useState<ComboMode>('series');

  const wire = WIRE_TYPES.find((w) => w.id === wireId) ?? WIRE_TYPES[0];

  // Realistic heating effect when switch stays closed at short wire lengths
  useEffect(() => {
    const id = window.setInterval(() => {
      setHeatDrift((prev) => {
        if (mode === 'wire' && switchClosed) {
          const heatingRate = lengthCm < 25 ? 0.03 : 0.006;
          return Math.min(0.35, prev + heatingRate);
        }
        return Math.max(0, prev - 0.04);
      });
    }, 300);
    return () => window.clearInterval(id);
  }, [mode, switchClosed, lengthCm]);

  // Calculate circuit resistance
  const exactR =
    mode === 'wire'
      ? (wire.ohmPerCm * lengthCm + 0.08) * (1 + heatDrift)
      : combo === 'r1'
      ? r1
      : combo === 'r2'
      ? r2
      : combo === 'series'
      ? r1 + r2
      : (r1 * r2) / (r1 + r2);

  const exactV = switchClosed ? supplyV : 0;
  const exactI = switchClosed ? supplyV / exactR : 0;

  const measV = switchClosed ? Math.max(0, applyLabNoise(exactV, 0.02, realisticNoise)) : 0;
  const measI = switchClosed ? Math.max(0.001, applyLabNoise(exactI, 0.008, realisticNoise)) : 0;
  const calcR = switchClosed && measI > 0 ? measV / measI : 0;

  const handleRecord = () => {
    if (!switchClosed) return;
    if (mode === 'wire') {
      onRecordData({
        config: wire.name.split(' ')[0],
        length: lengthCm,
        voltage: Number(measV.toFixed(2)),
        current: Number(measI.toFixed(3)),
        resistance: Number(calcR.toFixed(2)),
      });
    } else {
      const labelMap: Record<ComboMode, string> = {
        r1: `R1 (${r1}Ω)`,
        r2: `R2 (${r2}Ω)`,
        series: `Series (${r1}+${r2}Ω)`,
        parallel: `Parallel (${r1}||${r2}Ω)`,
      };
      onRecordData({
        config: labelMap[combo],
        length: combo === 'series' ? 2 : combo === 'parallel' ? 2 : 1,
        voltage: Number(measV.toFixed(2)),
        current: Number(measI.toFixed(3)),
        resistance: Number(calcR.toFixed(2)),
      });
    }
  };

  // SVG ruler mapping: 0 cm -> x=90, 100 cm -> x=590 (5 px per cm)
  const clipX = 90 + lengthCm * 5;

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/60">
          <span className="text-xs font-medium text-slate-700">
            {mode === 'wire' ? `Resistance Wire Bench · ${lengthCm} cm` : 'Series & Parallel Resistor Network'}
          </span>
          <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md">
            <button
              type="button"
              onClick={() => {
                setMode('wire');
                setSwitchClosed(false);
              }}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                mode === 'wire' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Part A: Wire Length
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('resistors');
                setSwitchClosed(false);
              }}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                mode === 'resistors' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Part B: Series / Parallel
            </button>
          </div>
        </div>

        <div className="p-4 bg-gradient-to-b from-slate-50/30 to-slate-100/50">
          <svg
            viewBox="0 0 680 315"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Resistance circuit apparatus with power supply, ammeter, voltmeter, switch and resistance wire"
          >
            {/* Top Circuit: Power Supply, Switch, Ammeter */}
            {/* Power Supply */}
            <g transform="translate(44, 24)">
              <rect x="0" y="0" width="128" height="64" rx="5" fill="#1e293b" stroke="#0f172a" />
              <text x="64" y="20" textAnchor="middle" className="fill-slate-300 text-[9px] font-medium">
                LOW-VOLTAGE DC
              </text>
              <text x="64" y="45" textAnchor="middle" className="fill-amber-300 font-mono text-[15px] font-semibold">
                {supplyV.toFixed(1)} V
              </text>
            </g>

            {/* Switch */}
            <g
              transform="translate(226, 36)"
              onClick={() => setSwitchClosed((s) => !s)}
              className="cursor-pointer"
              role="button"
              aria-label="Toggle circuit switch"
            >
              <rect x="-12" y="-12" width="84" height="54" rx="6" fill="#ffffff" stroke="#cbd5e1" />
              <circle cx="8" cy="20" r="4.5" fill="#1e293b" />
              <circle cx="52" cy="20" r="4.5" fill="#1e293b" />
              <line
                x1="8"
                y1="20"
                x2={switchClosed ? 52 : 46}
                y2={switchClosed ? 20 : 2}
                stroke={switchClosed ? '#059669' : '#dc2626'}
                strokeWidth="3"
                strokeLinecap="round"
              />
              <text x="30" y="36" textAnchor="middle" className="fill-slate-600 text-[9px] font-medium">
                {switchClosed ? 'CLOSED' : 'OPEN'}
              </text>
            </g>

            {/* Digital Ammeter (In Series) */}
            <g transform="translate(344, 20)">
              <rect x="0" y="0" width="132" height="72" rx="6" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" />
              <text x="12" y="18" className="fill-slate-500 text-[9px] font-semibold">AMMETER (SERIES)</text>
              <rect x="12" y="26" width="108" height="34" rx="3" fill="#0f172a" />
              <text x="110" y="49" textAnchor="end" className="fill-emerald-400 font-mono text-[16px] font-semibold">
                {measI.toFixed(3)} A
              </text>
            </g>

            {/* Digital Voltmeter (In Parallel) */}
            <g transform="translate(506, 20)">
              <rect x="0" y="0" width="132" height="72" rx="6" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" />
              <text x="12" y="18" className="fill-slate-500 text-[9px] font-semibold">VOLTMETER (PARALLEL)</text>
              <rect x="12" y="26" width="108" height="34" rx="3" fill="#0f172a" />
              <text x="110" y="49" textAnchor="end" className="fill-sky-300 font-mono text-[16px] font-semibold">
                {measV.toFixed(2)} V
              </text>
            </g>

            {/* Connecting Wires */}
            <line x1="172" y1="56" x2="226" y2="56" stroke="#1e293b" strokeWidth="2.5" />
            <line x1="286" y1="56" x2="344" y2="56" stroke="#1e293b" strokeWidth="2.5" />

            {mode === 'wire' ? (
              <>
                {/* Series path from power supply (-) to 0 cm clip, and from Ammeter to movable clip */}
                <path
                  d="M 70 88 L 70 210 L 90 210"
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="2.5"
                />
                <path
                  d={`M 410 92 L 410 156 L ${clipX} 156 L ${clipX} 206`}
                  fill="none"
                  stroke="#dc2626"
                  strokeWidth="2.5"
                />
                {/* Parallel voltmeter leads across test length */}
                <path
                  d="M 550 92 L 550 128 L 90 128 L 90 206"
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="1.8"
                  strokeDasharray="5 3"
                />
                <path
                  d={`M 594 92 L 594 142 L ${clipX} 142 L ${clipX} 206`}
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="1.8"
                  strokeDasharray="5 3"
                />

                {/* Wooden Metre Ruler */}
                <g transform="translate(76, 200)">
                  <rect x="0" y="18" width="528" height="52" rx="3" fill="#fde68a" stroke="#b45309" strokeWidth="1.5" />
                  {/* Ruler cm marks */}
                  {Array.from({ length: 21 }).map((_, idx) => {
                    const cm = idx * 5;
                    const x = 14 + cm * 5;
                    const major = cm % 10 === 0;
                    return (
                      <g key={cm}>
                        <line
                          x1={x}
                          y1={18}
                          x2={x}
                          y2={major ? 36 : 28}
                          stroke="#78350f"
                          strokeWidth={major ? 1.3 : 0.8}
                        />
                        {major && (
                          <text x={x} y={54} textAnchor="middle" className="fill-amber-950 font-mono text-[10px]">
                            {cm}
                          </text>
                        )}
                      </g>
                    );
                  })}
                  <text x="264" y="66" textAnchor="middle" className="fill-amber-900/75 text-[9px] font-medium">
                    METRE RULER (cm)
                  </text>

                  {/* Taped Resistance Wire */}
                  <line
                    x1="14"
                    y1="10"
                    x2="514"
                    y2="10"
                    stroke={heatDrift > 0.12 ? '#ef4444' : '#475569'}
                    strokeWidth="2.4"
                  />
                  {/* Active heated segment highlight */}
                  {switchClosed && (
                    <line
                      x1="14"
                      y1="10"
                      x2={14 + lengthCm * 5}
                      y2="10"
                      stroke={heatDrift > 0.08 ? '#f97316' : '#059669'}
                      strokeWidth="3.2"
                      strokeOpacity="0.85"
                    />
                  )}
                </g>

                {/* Fixed Crocodile Clip at 0 cm */}
                <g transform="translate(83, 198)">
                  <polygon points="7,14 0,0 14,0" fill="#334155" />
                  <text x="7" y="-5" textAnchor="middle" className="fill-slate-600 font-mono text-[9px]">
                    0 cm
                  </text>
                </g>

                {/* Movable Crocodile Clip at lengthCm */}
                <g transform={`translate(${clipX - 7}, 198)`}>
                  <polygon points="7,14 0,0 14,0" fill="#dc2626" />
                  <rect x="-15" y="-22" width="44" height="16" rx="3" fill="#dc2626" />
                  <text x="7" y="-11" textAnchor="middle" className="fill-white font-mono text-[9px] font-semibold">
                    {lengthCm} cm
                  </text>
                </g>
              </>
            ) : (
              /* Part B: Series / Parallel Resistor Board */
              <g transform="translate(80, 128)">
                <rect x="0" y="0" width="520" height="160" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
                <text x="16" y="22" className="fill-slate-600 text-[10px] font-semibold">
                  RESISTOR TEST BOARD · {combo.toUpperCase()} CONFIGURATION
                </text>

                {/* Main bus leads */}
                <line x1="20" y1="88" x2="140" y2="88" stroke="#1e293b" strokeWidth="2.5" />
                <line x1="380" y1="88" x2="500" y2="88" stroke="#1e293b" strokeWidth="2.5" />

                {combo === 'r1' && (
                  <>
                    <line x1="140" y1="88" x2="210" y2="88" stroke="#1e293b" strokeWidth="2.5" />
                    <rect x="210" y="70" width="100" height="36" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="2" />
                    <text x="260" y="93" textAnchor="middle" className="fill-amber-950 font-mono text-[13px] font-semibold">
                      R₁ = {r1} Ω
                    </text>
                    <line x1="310" y1="88" x2="380" y2="88" stroke="#1e293b" strokeWidth="2.5" />
                  </>
                )}

                {combo === 'r2' && (
                  <>
                    <line x1="140" y1="88" x2="210" y2="88" stroke="#1e293b" strokeWidth="2.5" />
                    <rect x="210" y="70" width="100" height="36" rx="4" fill="#dbeafe" stroke="#2563eb" strokeWidth="2" />
                    <text x="260" y="93" textAnchor="middle" className="fill-blue-950 font-mono text-[13px] font-semibold">
                      R₂ = {r2} Ω
                    </text>
                    <line x1="310" y1="88" x2="380" y2="88" stroke="#1e293b" strokeWidth="2.5" />
                  </>
                )}

                {combo === 'series' && (
                  <>
                    <rect x="140" y="70" width="96" height="36" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="2" />
                    <text x="188" y="93" textAnchor="middle" className="fill-amber-950 font-mono text-[12px] font-semibold">
                      R₁ = {r1} Ω
                    </text>
                    <line x1="236" y1="88" x2="284" y2="88" stroke="#1e293b" strokeWidth="2.5" />
                    <rect x="284" y="70" width="96" height="36" rx="4" fill="#dbeafe" stroke="#2563eb" strokeWidth="2" />
                    <text x="332" y="93" textAnchor="middle" className="fill-blue-950 font-mono text-[12px] font-semibold">
                      R₂ = {r2} Ω
                    </text>
                  </>
                )}

                {combo === 'parallel' && (
                  <>
                    {/* Top branch */}
                    <path d="M 140 88 L 140 54 L 210 54" fill="none" stroke="#1e293b" strokeWidth="2.5" />
                    <rect x="210" y="38" width="100" height="32" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="2" />
                    <text x="260" y="59" textAnchor="middle" className="fill-amber-950 font-mono text-[12px] font-semibold">
                      R₁ = {r1} Ω
                    </text>
                    <path d="M 310 54 L 380 54 L 380 88" fill="none" stroke="#1e293b" strokeWidth="2.5" />
                    {/* Bottom branch */}
                    <path d="M 140 88 L 140 122 L 210 122" fill="none" stroke="#1e293b" strokeWidth="2.5" />
                    <rect x="210" y="106" width="100" height="32" rx="4" fill="#dbeafe" stroke="#2563eb" strokeWidth="2" />
                    <text x="260" y="127" textAnchor="middle" className="fill-blue-950 font-mono text-[12px] font-semibold">
                      R₂ = {r2} Ω
                    </text>
                    <path d="M 310 122 L 380 122 L 380 88" fill="none" stroke="#1e293b" strokeWidth="2.5" />
                  </>
                )}

                <text x="260" y="150" textAnchor="middle" className="fill-slate-600 font-mono text-[11px]">
                  Calculated R = V / I = {switchClosed ? `${calcR.toFixed(2)} Ω` : 'Close switch to measure'}
                </text>
              </g>
            )}
          </svg>
        </div>

        {/* Action Bar */}
        <div className="px-4 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSwitchClosed((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                switchClosed
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              {switchClosed ? 'Open Switch (Cool Wire)' : 'Close Switch (Measure)'}
            </button>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              R = {switchClosed ? `${calcR.toFixed(2)} Ω` : '—'}
            </span>
          </div>

          <button
            type="button"
            onClick={handleRecord}
            disabled={!switchClosed}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Record Reading
          </button>
        </div>
      </div>

      {/* Controls */}
      {mode === 'wire' ? (
        <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-medium text-slate-700">
                Crocodile Clip Position (Wire Length)
              </label>
              <span className="text-xs font-mono font-semibold text-blue-700 tabular-nums">
                {lengthCm} cm
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={lengthCm}
              onChange={(e) => setLengthCm(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-0.5">
              <span>10 cm</span>
              <span>30 cm</span>
              <span>50 cm</span>
              <span>70 cm</span>
              <span>100 cm</span>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Resistance Wire Type
              </label>
              <select
                value={wireId}
                onChange={(e) => setWireId(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-800"
              >
                {WIRE_TYPES.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-0.5">
                <span className="font-medium text-slate-700">Supply p.d.</span>
                <span className="font-mono text-slate-800">{supplyV.toFixed(1)} V</span>
              </div>
              <input
                type="range"
                min={1}
                max={4}
                step={0.5}
                value={supplyV}
                onChange={(e) => setSupplyV(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Circuit Configuration
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['r1', 'R₁ only'],
                  ['r2', 'R₂ only'],
                  ['series', 'Series'],
                  ['parallel', 'Parallel'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCombo(key)}
                  className={`py-1.5 px-2 text-xs font-medium rounded border transition-colors ${
                    combo === key
                      ? 'bg-blue-50 border-blue-600 text-blue-800'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Resistor R₁ Value: <span className="font-mono">{r1} Ω</span>
            </label>
            <select
              value={r1}
              onChange={(e) => setR1(Number(e.target.value))}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2"
            >
              {[10, 15, 20, 33, 47].map((val) => (
                <option key={val} value={val}>
                  {val} Ω
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Resistor R₂ Value: <span className="font-mono">{r2} Ω</span>
            </label>
            <select
              value={r2}
              onChange={(e) => setR2(Number(e.target.value))}
              className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2"
            >
              {[10, 15, 20, 33, 47].map((val) => (
                <option key={val} value={val}>
                  {val} Ω
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {mode === 'wire' && heatDrift > 0.07 && (
        <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>
            <strong>Wire Heating Detected:</strong> Leaving the switch closed heats the wire and raises its resistance (+{(heatDrift * 100).toFixed(0)}%). Open the switch between readings to keep temperature constant.
          </span>
        </div>
      )}
    </div>
  );
};
