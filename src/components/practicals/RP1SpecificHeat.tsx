import React, { useEffect, useState } from 'react';
import { FastForward, Pause, Play, PlusCircle, RotateCcw, Zap } from 'lucide-react';
import { ApparatusProps } from '../../types/lab';
import { applyLabNoise } from '../../utils/labMath';

interface MetalSpec {
  id: string;
  name: string;
  trueC: number; // J/(kg·°C)
  fill: string;
  stroke: string;
  highlight: string;
}

const METALS: MetalSpec[] = [
  { id: 'aluminium', name: 'Aluminium (1 kg)', trueC: 897, fill: '#cbd5e1', stroke: '#64748b', highlight: '#f1f5f9' },
  { id: 'copper', name: 'Copper (1 kg)', trueC: 385, fill: '#d97757', stroke: '#9a3412', highlight: '#fdba74' },
  { id: 'iron', name: 'Iron (1 kg)', trueC: 450, fill: '#64748b', stroke: '#334155', highlight: '#94a3b8' },
  { id: 'brass', name: 'Brass (1 kg)', trueC: 380, fill: '#d4af37', stroke: '#854d0e', highlight: '#fef08a' },
];

const ROOM_TEMP = 20.0;
const VOLTAGE = 12.0;
const CURRENT = 4.0; // 48 W immersion heater
const POWER_W = VOLTAGE * CURRENT;

export const RP1SpecificHeat: React.FC<ApparatusProps> = ({
  realisticNoise,
  onRecordData,
}) => {
  const [metalId, setMetalId] = useState<string>('aluminium');
  const [insulated, setInsulated] = useState<boolean>(true);
  const [oilDrop, setOilDrop] = useState<boolean>(true);
  const [heaterOn, setHeaterOn] = useState<boolean>(false);
  const [speedMult, setSpeedMult] = useState<number>(10);
  const [timeSec, setTimeSec] = useState<number>(0);
  const [energyJ, setEnergyJ] = useState<number>(0);
  const [blockTemp, setBlockTemp] = useState<number>(ROOM_TEMP);
  const [measuredTemp, setMeasuredTemp] = useState<number>(ROOM_TEMP);

  const metal = METALS.find((m) => m.id === metalId) ?? METALS[0];

  const advanceSimulation = (dt: number) => {
    setTimeSec((prev) => prev + dt);

    setBlockTemp((prevBlockTemp) => {
      const heatLossCoeff = insulated ? 0.08 : 0.48; // W/°C lost to surroundings
      const powerIn = heaterOn ? POWER_W : 0;
      const netPower = powerIn - heatLossCoeff * (prevBlockTemp - ROOM_TEMP);
      const dT = (netPower * dt) / (1.0 * metal.trueC);
      const nextBlock = Math.max(ROOM_TEMP, prevBlockTemp + dT);

      setMeasuredTemp((prevMeas) => {
        // Thermal contact lag: oil drop improves coupling time constant
        const tau = oilDrop ? 12 : 55;
        const alpha = 1 - Math.exp(-dt / tau);
        return prevMeas + (nextBlock - prevMeas) * alpha;
      });

      return nextBlock;
    });

    if (heaterOn) {
      setEnergyJ((prev) => prev + POWER_W * dt);
    }
  };

  useEffect(() => {
    if (!heaterOn && Math.abs(blockTemp - ROOM_TEMP) < 0.05) return;
    const interval = window.setInterval(() => {
      advanceSimulation(0.2 * speedMult);
    }, 200);
    return () => window.clearInterval(interval);
  }, [heaterOn, speedMult, insulated, oilDrop, metal.trueC, blockTemp]);

  const handleReset = (newMetalId?: string) => {
    if (newMetalId) setMetalId(newMetalId);
    setHeaterOn(false);
    setTimeSec(0);
    setEnergyJ(0);
    setBlockTemp(ROOM_TEMP);
    setMeasuredTemp(ROOM_TEMP);
  };

  const handleStep60s = () => {
    // Sub-step 60 s cleanly for accurate thermal lag integration
    const steps = 12;
    const dt = 60 / steps;
    let curBlock = blockTemp;
    let curMeas = measuredTemp;
    let curEnergy = energyJ;
    const heatLossCoeff = insulated ? 0.08 : 0.48;
    const tau = oilDrop ? 12 : 55;
    const alpha = 1 - Math.exp(-dt / tau);

    for (let i = 0; i < steps; i++) {
      const powerIn = heaterOn ? POWER_W : 0;
      const netPower = powerIn - heatLossCoeff * (curBlock - ROOM_TEMP);
      curBlock = Math.max(ROOM_TEMP, curBlock + (netPower * dt) / (1.0 * metal.trueC));
      curMeas = curMeas + (curBlock - curMeas) * alpha;
      if (heaterOn) curEnergy += POWER_W * dt;
    }

    setTimeSec((t) => t + 60);
    setBlockTemp(curBlock);
    setMeasuredTemp(curMeas);
    setEnergyJ(curEnergy);
  };

  const displayTemp = applyLabNoise(measuredTemp, 0.15, realisticNoise);
  const displayEnergy = Math.round(applyLabNoise(energyJ, 15, realisticNoise));
  const displayCurrent = heaterOn ? applyLabNoise(CURRENT, 0.04, realisticNoise) : 0;
  const displayVoltage = heaterOn ? applyLabNoise(VOLTAGE, 0.05, realisticNoise) : 0;

  const handleRecord = () => {
    onRecordData({
      material: metal.name.split(' ')[0],
      time: Math.round(timeSec),
      energy: Math.max(0, displayEnergy),
      temp: Number(displayTemp.toFixed(1)),
      deltaT: Number((displayTemp - ROOM_TEMP).toFixed(1)),
    });
  };

  // Visual mercury/alcohol column height (20°C to 100°C)
  const thermFrac = Math.min(1, Math.max(0, (measuredTemp - 15) / 85));
  const heaterGlow = heaterOn ? Math.min(1, 0.35 + (blockTemp - 20) / 50) : 0;

  return (
    <div className="space-y-4">
      {/* Interactive Apparatus Stage */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/60">
          <span className="text-xs font-medium text-slate-700">
            Calorimetry Bench <span className="text-slate-400 mx-1">·</span> {metal.name}
          </span>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            Heater: {heaterOn ? 'ON (48 W)' : 'OFF (0 W)'}
          </span>
        </div>

        <div className="p-4 bg-gradient-to-b from-slate-50/40 to-slate-100/50">
          <svg
            viewBox="0 0 680 330"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Specific heat capacity apparatus with 1 kg metal block, immersion heater, thermometer, power supply and joulemeter"
          >
            {/* Bench top */}
            <rect x="0" y="282" width="680" height="48" fill="#e2e8f0" />
            <line x1="0" y1="282" x2="680" y2="282" stroke="#cbd5e1" strokeWidth="1.5" />

            {/* Heatproof mat */}
            <rect x="240" y="272" width="200" height="12" rx="2" fill="#94a3b8" stroke="#64748b" />

            {/* Power Supply Unit (Left) */}
            <g transform="translate(26, 152)">
              <rect x="0" y="0" width="146" height="128" rx="6" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
              <text x="14" y="22" className="fill-slate-300 text-[10px] font-medium">12 V DC POWER PACK</text>
              {/* Digital V & I screens */}
              <rect x="14" y="32" width="54" height="32" rx="3" fill="#0f172a" stroke="#334155" />
              <text x="41" y="52" textAnchor="middle" className="fill-amber-400 font-mono text-[12px] font-semibold">
                {displayVoltage.toFixed(1)}V
              </text>
              <rect x="78" y="32" width="54" height="32" rx="3" fill="#0f172a" stroke="#334155" />
              <text x="105" y="52" textAnchor="middle" className="fill-emerald-400 font-mono text-[12px] font-semibold">
                {displayCurrent.toFixed(2)}A
              </text>
              {/* Interactive Toggle Button on Power Pack */}
              <g
                onClick={() => setHeaterOn((v) => !v)}
                className="cursor-pointer"
                role="button"
                aria-label="Toggle power supply"
              >
                <rect
                  x="14"
                  y="78"
                  width="64"
                  height="30"
                  rx="4"
                  fill={heaterOn ? '#dc2626' : '#334155'}
                  stroke={heaterOn ? '#f87171' : '#475569'}
                />
                <text x="46" y="97" textAnchor="middle" className="fill-white text-[11px] font-semibold">
                  {heaterOn ? 'PWR ON' : 'PWR OFF'}
                </text>
              </g>
              {/* Output terminals */}
              <circle cx="102" cy="94" r="7" fill="#dc2626" stroke="#fca5a5" strokeWidth="1.5" />
              <circle cx="124" cy="94" r="7" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
            </g>

            {/* Electrical Leads from Power Pack to Immersion Heater */}
            <path
              d="M 128 246 C 128 300, 225 300, 232 180 C 236 105, 290 88, 315 92"
              fill="none"
              stroke="#dc2626"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M 150 246 C 150 292, 240 290, 246 184 C 250 112, 298 96, 323 96"
              fill="none"
              stroke="#1e293b"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* Metal Block + Optional Insulating Jacket (Center) */}
            <g transform="translate(274, 134)">
              {/* Insulation Jacket */}
              {insulated && (
                <g>
                  <rect
                    x="-16"
                    y="-4"
                    width="164"
                    height="142"
                    rx="10"
                    fill="#fef3c7"
                    stroke="#d97706"
                    strokeWidth="2"
                    strokeDasharray="6 3"
                  />
                  <text x="66" y="131" textAnchor="middle" className="fill-amber-800 text-[9px] font-medium">
                    INSULATING FOAM JACKET
                  </text>
                </g>
              )}

              {/* Solid 1 kg Metal Block */}
              <rect
                x="0"
                y="6"
                width="132"
                height="116"
                rx="4"
                fill={metal.fill}
                stroke={metal.stroke}
                strokeWidth="2"
              />
              {/* Specular metallic highlight */}
              <rect x="8" y="12" width="16" height="104" rx="2" fill={metal.highlight} fillOpacity="0.45" />

              {/* Subtle heat shimmer tint as block warms */}
              {blockTemp > 26 && (
                <rect
                  x="0"
                  y="6"
                  width="132"
                  height="116"
                  rx="4"
                  fill="#ef4444"
                  fillOpacity={Math.min(0.28, (blockTemp - 24) / 140)}
                />
              )}

              {/* Drilled holes cutaway */}
              <rect x="34" y="6" width="22" height="84" rx="3" fill="#334155" fillOpacity="0.35" />
              <rect x="84" y="6" width="14" height="76" rx="2" fill="#334155" fillOpacity="0.35" />

              {/* Drop of Oil at bottom of thermometer hole */}
              {oilDrop && (
                <rect x="85" y="68" width="12" height="14" rx="2" fill="#eab308" fillOpacity="0.8" />
              )}

              {/* Immersion Heater Element */}
              <rect x="37" y="-44" width="16" height="130" rx="4" fill="#475569" stroke="#1e293b" strokeWidth="1.5" />
              {/* Glowing heating coil inside block */}
              <rect
                x="39"
                y="16"
                width="12"
                height="66"
                rx="3"
                fill={heaterOn ? '#f97316' : '#64748b'}
                fillOpacity={heaterOn ? 0.5 + heaterGlow * 0.5 : 0.6}
              />
              <rect x="34" y="-48" width="22" height="12" rx="2" fill="#0f172a" />

              {/* Thermometer Probe */}
              <rect x="87" y="-92" width="8" height="170" rx="4" fill="#f8fafc" stroke="#64748b" strokeWidth="1.2" />
              {/* Liquid column */}
              <rect
                x="89.5"
                y={74 - thermFrac * 150}
                width="3"
                height={thermFrac * 150}
                fill="#dc2626"
              />
              <circle cx="91" cy="75" r="4.5" fill="#dc2626" />

              {/* Thermometer Digital Readout Flag */}
              <g transform="translate(106, -96)">
                <rect x="0" y="0" width="76" height="34" rx="4" fill="#0f172a" />
                <text x="38" y="13" textAnchor="middle" className="fill-slate-400 text-[8px] font-mono">
                  THERMOMETER
                </text>
                <text x="38" y="27" textAnchor="middle" className="fill-sky-300 font-mono text-[13px] font-semibold">
                  {displayTemp.toFixed(1)} °C
                </text>
              </g>

              {/* Block mass stamp */}
              <text x="66" y="108" textAnchor="middle" className="fill-slate-900/75 font-mono text-[10px] font-semibold">
                1.00 kg {metal.name.split(' ')[0]}
              </text>
            </g>

            {/* Joulemeter & Stopclock Stack (Right) */}
            <g transform="translate(490, 96)">
              {/* Joulemeter */}
              <rect x="0" y="0" width="164" height="82" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
              <text x="12" y="20" className="fill-slate-500 text-[10px] font-medium">JOULEMETER (E = V·I·t)</text>
              <rect x="12" y="30" width="140" height="38" rx="4" fill="#0f172a" />
              <text x="142" y="55" textAnchor="end" className="fill-emerald-400 font-mono text-[17px] font-semibold">
                {Math.max(0, displayEnergy).toLocaleString()} J
              </text>

              {/* Stopclock */}
              <g transform="translate(0, 96)">
                <rect x="0" y="0" width="164" height="86" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
                <text x="12" y="20" className="fill-slate-500 text-[10px] font-medium">STOPCLOCK (t)</text>
                <rect x="12" y="28" width="140" height="36" rx="4" fill="#0f172a" />
                <text x="142" y="52" textAnchor="end" className="fill-amber-300 font-mono text-[17px] font-semibold">
                  {Math.round(timeSec)} s
                </text>
                <text x="12" y="77" className="fill-slate-500 text-[9px] font-mono">
                  Δθ = {(displayTemp - ROOM_TEMP).toFixed(1)} °C  ·  {speedMult}× speed
                </text>
              </g>
            </g>
          </svg>
        </div>

        {/* Live Instrument Action Bar */}
        <div className="px-4 py-3 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setHeaterOn((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                heaterOn
                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {heaterOn ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {heaterOn ? 'Switch Heater Off' : 'Switch Heater On'}
            </button>

            <button
              type="button"
              onClick={handleStep60s}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
              title="Advance experiment by 60 seconds"
            >
              <FastForward className="w-3.5 h-3.5" />
              Step +60 s
            </button>

            <button
              type="button"
              onClick={() => handleReset()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Cool &amp; Reset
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

      {/* Apparatus Controls Grid */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            1 kg Metal Block Material
          </label>
          <select
            value={metalId}
            onChange={(e) => handleReset(e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2 text-slate-800 focus:outline-none focus:border-blue-600"
          >
            {METALS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Time-Lapse Speed
          </label>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {[1, 10, 30].map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setSpeedMult(spd)}
                className={`flex-1 py-1 text-xs font-mono rounded transition-colors ${
                  speedMult === spd
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {spd}×
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-slate-700">Technique Controls</span>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={insulated}
              onChange={(e) => setInsulated(e.target.checked)}
              className="rounded border-slate-300 text-blue-700"
            />
            Insulating foam jacket fitted
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={oilDrop}
              onChange={(e) => setOilDrop(e.target.checked)}
              className="rounded border-slate-300 text-blue-700"
            />
            Drop of oil in thermometer hole
          </label>
        </div>
      </div>

      {/* Contextual Technique Tip */}
      {!insulated && (
        <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2 flex items-center gap-2">
          <Zap className="w-4 h-4 shrink-0 text-amber-600" />
          <span>
            <strong>Heat Loss Notice:</strong> Without the insulating jacket, thermal energy escapes faster to the room, giving an overestimated value for specific heat capacity.
          </span>
        </div>
      )}
    </div>
  );
};
