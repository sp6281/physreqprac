import React, { useState } from 'react';
import { ArrowLeftRight, PlusCircle } from 'lucide-react';
import { ApparatusProps } from '../../types/lab';
import { applyLabNoise } from '../../utils/labMath';

type ComponentType = 'resistor' | 'lamp' | 'diode';

const COMPONENT_META: Record<
  ComponentType,
  { name: string; short: string; maxV: number; step: number }
> = {
  resistor: { name: '10 Ω Fixed Resistor (Ohmic)', short: 'Fixed Resistor', maxV: 6.0, step: 0.5 },
  lamp: { name: '6 V Filament Lamp (Non-ohmic)', short: 'Filament Lamp', maxV: 6.0, step: 0.5 },
  diode: { name: 'Silicon Diode (with protective R)', short: 'Diode', maxV: 2.0, step: 0.1 },
};

export const RP4IVCharacteristics: React.FC<ApparatusProps> = ({
  realisticNoise,
  onRecordData,
}) => {
  const [component, setComponent] = useState<ComponentType>('lamp');
  const [reversed, setReversed] = useState<boolean>(false);
  const [sliderMag, setSliderMag] = useState<number>(2.0);

  const meta = COMPONENT_META[component];
  const signedV = reversed ? -sliderMag : sliderMag;

  // Accurate physical I-V response curves
  const computeExactCurrent = (comp: ComponentType, v: number): number => {
    if (Math.abs(v) < 1e-6) return 0;
    if (comp === 'resistor') {
      // Constant 10 ohm ohmic conductor
      return v / 10.0;
    }
    if (comp === 'lamp') {
      // Filament warms up -> resistance increases nonlinearly with |V|
      // I = sign(V) * (|V| / (2.2 + 1.95 * |V|^0.85))
      const absV = Math.abs(v);
      const rEff = 2.4 + 2.2 * Math.pow(absV, 0.85);
      return Math.sign(v) * (absV / rEff);
    }
    // Silicon diode: negligible reverse bias, threshold around 0.60 V
    if (v <= 0.52) return 0;
    // Exponential knee into linear slope limited by protective resistor
    const excess = v - 0.58;
    if (excess <= 0) return 0.002 * Math.exp((v - 0.52) * 20);
    return Math.min(0.6, 0.006 + excess * 0.42 + 0.04 * excess * excess);
  };

  const exactI = computeExactCurrent(component, signedV);
  const measV = applyLabNoise(signedV, 0.02, realisticNoise);
  const measI =
    Math.abs(exactI) < 0.001
      ? 0
      : applyLabNoise(exactI, component === 'diode' ? 0.004 : 0.008, realisticNoise);
  const effR = Math.abs(measI) > 0.005 ? Math.abs(measV / measI) : NaN;

  const handleSelectComponent = (next: ComponentType) => {
    setComponent(next);
    setSliderMag(next === 'diode' ? 0.8 : 2.0);
  };

  const handleRecord = () => {
    onRecordData({
      component: meta.short,
      voltage: Number(measV.toFixed(2)),
      current: Number(measI.toFixed(3)),
      resistance: Number.isFinite(effR) ? Number(effR.toFixed(1)) : '∞',
    });
  };

  const lampGlow =
    component === 'lamp' ? Math.min(1, Math.pow(Math.abs(signedV) / 6.0, 1.35)) : 0;
  const diodeConducting = component === 'diode' && signedV > 0.58;

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/60">
          <span className="text-xs font-medium text-slate-700">
            Component Test Rig <span className="text-slate-400 mx-1">·</span> {meta.name}
          </span>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            Polarity: {reversed ? 'Reversed (−V)' : 'Forward (+V)'}
          </span>
        </div>

        <div className="p-4 bg-gradient-to-b from-slate-50/40 to-slate-100/50">
          <svg
            viewBox="0 0 680 310"
            className="w-full h-auto select-none"
            role="img"
            aria-label="I-V characteristics circuit with variable power supply, reversing switch, ammeter, voltmeter, and component under test"
          >
            {/* Circuit Loop Wires */}
            <rect
              x="92"
              y="62"
              width="496"
              height="182"
              rx="10"
              fill="none"
              stroke="#1e293b"
              strokeWidth="2.5"
            />

            {/* Variable DC Power Supply (Left Branch) */}
            <g transform="translate(26, 102)">
              <rect x="0" y="0" width="132" height="104" rx="6" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
              <text x="66" y="20" textAnchor="middle" className="fill-slate-300 text-[9px] font-medium">
                VARIABLE DC SUPPLY
              </text>
              <rect x="14" y="28" width="104" height="34" rx="4" fill="#0f172a" />
              <text x="66" y="50" textAnchor="middle" className="fill-amber-300 font-mono text-[15px] font-semibold">
                {signedV >= 0 ? `+${signedV.toFixed(1)}` : signedV.toFixed(1)} V
              </text>
              {/* Polarity badges on terminals */}
              <text x="20" y="88" className="fill-rose-400 font-mono text-[11px] font-bold">
                {reversed ? '−' : '+'}
              </text>
              <text x="104" y="88" className="fill-sky-400 font-mono text-[11px] font-bold">
                {reversed ? '+' : '−'}
              </text>
              <text x="66" y="88" textAnchor="middle" className="fill-slate-400 text-[8px]">
                {reversed ? 'REV BIAS' : 'FWD BIAS'}
              </text>
            </g>

            {/* Reversing Switch (Top Left) */}
            <g
              transform="translate(208, 34)"
              onClick={() => setReversed((r) => !r)}
              className="cursor-pointer"
              role="button"
              aria-label="Toggle polarity reversing switch"
            >
              <rect x="0" y="0" width="120" height="54" rx="6" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" />
              <text x="60" y="20" textAnchor="middle" className="fill-slate-500 text-[9px] font-semibold">
                REVERSING SWITCH
              </text>
              <text
                x="60"
                y="40"
                textAnchor="middle"
                className={`font-mono text-[12px] font-semibold ${reversed ? 'fill-rose-600' : 'fill-blue-700'}`}
              >
                {reversed ? '− NEGATIVE' : '+ POSITIVE'}
              </text>
            </g>

            {/* Ammeter in Series (Top Right) */}
            <g transform="translate(384, 28)">
              <rect x="0" y="0" width="144" height="66" rx="6" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" />
              <text x="12" y="18" className="fill-slate-500 text-[9px] font-semibold">AMMETER (I)</text>
              <rect x="12" y="24" width="120" height="32" rx="4" fill="#0f172a" />
              <text x="122" y="46" textAnchor="end" className="fill-emerald-400 font-mono text-[16px] font-semibold">
                {measI >= 0 ? ` ${measI.toFixed(3)}` : measI.toFixed(3)} A
              </text>
            </g>

            {/* Component Under Test (Bottom Center) */}
            <g transform="translate(260, 198)">
              <rect x="0" y="0" width="170" height="92" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
              <text x="85" y="18" textAnchor="middle" className="fill-slate-500 text-[9px] font-semibold">
                COMPONENT UNDER TEST
              </text>

              {component === 'resistor' && (
                <g transform="translate(35, 32)">
                  <line x1="-35" y1="14" x2="0" y2="14" stroke="#1e293b" strokeWidth="2.5" />
                  <rect x="0" y="0" width="100" height="28" rx="3" fill="#fef3c7" stroke="#d97706" strokeWidth="2" />
                  <text x="50" y="19" textAnchor="middle" className="fill-amber-950 font-mono text-[12px] font-semibold">
                    10.0 Ω
                  </text>
                  <line x1="100" y1="14" x2="135" y2="14" stroke="#1e293b" strokeWidth="2.5" />
                </g>
              )}

              {component === 'lamp' && (
                <g transform="translate(85, 48)">
                  {/* Filament glow aura */}
                  {lampGlow > 0.04 && (
                    <circle
                      cx="0"
                      cy="0"
                      r={24 + lampGlow * 14}
                      fill="#f59e0b"
                      fillOpacity={lampGlow * 0.45}
                    />
                  )}
                  <circle
                    cx="0"
                    cy="0"
                    r="21"
                    fill={lampGlow > 0.05 ? `rgba(254, 240, 138, ${0.25 + lampGlow * 0.75})` : '#f8fafc'}
                    stroke="#334155"
                    strokeWidth="2"
                  />
                  {/* Lamp filament cross/coil */}
                  <path
                    d="M -14 0 L -7 0 L -4 -8 L 0 8 L 4 -8 L 7 0 L 14 0"
                    fill="none"
                    stroke={lampGlow > 0.15 ? '#d97706' : '#475569'}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              )}

              {component === 'diode' && (
                <g transform="translate(45, 46)">
                  <line x1="-45" y1="0" x2="22" y2="0" stroke="#1e293b" strokeWidth="2.5" />
                  <circle
                    cx="40"
                    cy="0"
                    r="22"
                    fill={diodeConducting ? '#ecfdf5' : '#f8fafc'}
                    stroke={diodeConducting ? '#059669' : '#334155'}
                    strokeWidth="1.8"
                  />
                  {/* Diode triangle & bar */}
                  <polygon
                    points="28,-11 28,11 50,0"
                    fill={diodeConducting ? '#059669' : '#334155'}
                  />
                  <line x1="51" y1="-12" x2="51" y2="12" stroke="#1e293b" strokeWidth="2.8" />
                  <line x1="52" y1="0" x2="125" y2="0" stroke="#1e293b" strokeWidth="2.5" />
                </g>
              )}

              <text x="85" y="83" textAnchor="middle" className="fill-slate-600 text-[9px] font-mono">
                {component === 'lamp'
                  ? lampGlow > 0.5
                    ? 'Filament hot (higher R)'
                    : lampGlow > 0.08
                    ? 'Filament warm'
                    : 'Filament cold'
                  : component === 'diode'
                  ? diodeConducting
                    ? 'Conducting (Forward > 0.6 V)'
                    : signedV < 0
                    ? 'Blocked (Reverse bias)'
                    : 'Below threshold (< 0.6 V)'
                  : 'Constant temperature (Ohmic)'}
              </text>
            </g>

            {/* Parallel Voltmeter connected across Component */}
            <path
              d="M 260 244 L 222 244 L 222 152 L 296 152"
              fill="none"
              stroke="#2563eb"
              strokeWidth="1.8"
              strokeDasharray="5 3"
            />
            <path
              d="M 430 244 L 468 244 L 468 152 L 424 152"
              fill="none"
              stroke="#2563eb"
              strokeWidth="1.8"
              strokeDasharray="5 3"
            />
            <g transform="translate(296, 120)">
              <rect x="0" y="0" width="128" height="60" rx="6" fill="#ffffff" stroke="#2563eb" strokeWidth="1.5" />
              <text x="12" y="16" className="fill-blue-700 text-[9px] font-semibold">VOLTMETER (V)</text>
              <rect x="10" y="22" width="108" height="30" rx="3" fill="#0f172a" />
              <text x="110" y="42" textAnchor="end" className="fill-sky-300 font-mono text-[15px] font-semibold">
                {measV >= 0 ? `+${measV.toFixed(2)}` : measV.toFixed(2)} V
              </text>
            </g>
          </svg>
        </div>

        {/* Action Strip */}
        <div className="px-4 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setReversed((r) => !r)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Reverse Polarity ({reversed ? '− to +' : '+ to −'})
            </button>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              V/I = {Number.isFinite(effR) ? `${effR.toFixed(1)} Ω` : '∞ Ω'}
            </span>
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
          <span className="block text-xs font-medium text-slate-700 mb-1.5">
            Select Component Under Test
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ['resistor', 'Fixed Resistor'],
                ['lamp', 'Filament Lamp'],
                ['diode', 'Diode'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectComponent(key)}
                className={`py-2 px-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                  component === key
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
          <div className="flex justify-between items-center mb-1.5">
            <label className="text-xs font-medium text-slate-700">
              Potential Divider Setting ({reversed ? 'Negative' : 'Positive'})
            </label>
            <span className="text-xs font-mono font-semibold text-blue-700 tabular-nums">
              {signedV >= 0 ? `+${signedV.toFixed(1)}` : signedV.toFixed(1)} V
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={meta.maxV}
            step={meta.step}
            value={sliderMag}
            onChange={(e) => setSliderMag(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-0.5">
            <span>0.0 V</span>
            <span>{(meta.maxV / 2).toFixed(1)} V</span>
            <span>{meta.maxV.toFixed(1)} V</span>
          </div>
        </div>
      </div>
    </div>
  );
};
