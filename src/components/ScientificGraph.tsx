import React, { useMemo, useState } from 'react';
import { DataRecord, GraphConfig, PracticalId } from '../types/lab';
import { computeLinearRegression } from '../utils/labMath';

interface ScientificGraphProps {
  practicalId: PracticalId;
  config: GraphConfig;
  records: DataRecord[];
}

const SERIES_COLORS = [
  '#1d4ed8', // Cobalt Blue
  '#d97706', // Thermal Amber
  '#059669', // Emerald
  '#dc2626', // Crimson
  '#7c3aed', // Violet
  '#0891b2', // Cyan
];

export const ScientificGraph: React.FC<ScientificGraphProps> = ({
  practicalId,
  config,
  records,
}) => {
  const [showBestFit, setShowBestFit] = useState<boolean>(Boolean(config.showLineOfBestFit));
  const [hoveredPoint, setHoveredPoint] = useState<{
    x: number;
    y: number;
    label: string;
    svgX: number;
    svgY: number;
  } | null>(null);

  const width = 460;
  const height = 270;
  const pad = { top: 20, right: 20, bottom: 44, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const barData = useMemo(() => {
    if (config.type !== 'bar') return [];
    // Group by xKey label and average non-anomalous numeric y values
    const groups = new Map<string, number[]>();
    for (const r of records) {
      if (r.anomalous) continue;
      const label = String(r.values[config.xKey] ?? '');
      const yVal = Number(r.values[config.yKey]);
      if (!label || !Number.isFinite(yVal)) continue;
      const list = groups.get(label) ?? [];
      list.push(yVal);
      groups.set(label, list);
    }
    return Array.from(groups.entries()).map(([label, vals]) => ({
      label,
      mean: vals.reduce((a, b) => a + b, 0) / vals.length,
      count: vals.length,
    }));
  }, [config, records]);

  const scatterData = useMemo(() => {
    if (config.type !== 'scatter') return [];
    return records
      .map((r) => ({
        id: r.id,
        x: Number(r.values[config.xKey]),
        y: Number(r.values[config.yKey]),
        series: config.seriesKey ? String(r.values[config.seriesKey] ?? 'Trial') : 'Measured Data',
        anomalous: Boolean(r.anomalous),
      }))
      .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  }, [config, records]);

  const seriesNames = useMemo(() => {
    const set = new Set<string>();
    for (const p of scatterData) set.add(p.series);
    return Array.from(set);
  }, [scatterData]);

  const validPoints = useMemo(
    () => scatterData.filter((p) => !p.anomalous),
    [scatterData]
  );

  const regression = useMemo(() => {
    if (config.type !== 'scatter' || !showBestFit || seriesNames.length > 1) return null;
    return computeLinearRegression(validPoints);
  }, [config.type, showBestFit, seriesNames.length, validPoints]);

  if (records.length === 0) {
    return (
      <div className="border border-slate-200 bg-slate-50/70 rounded-lg p-6 text-center">
        <p className="text-sm font-medium text-slate-700">No experimental points plotted yet</p>
        <p className="text-xs text-slate-500 mt-1">
          Take measurements on the apparatus and click Record Reading to plot your live graph.
        </p>
      </div>
    );
  }

  if (config.type === 'bar') {
    const maxVal = Math.max(...barData.map((d) => d.mean), 1) * 1.18;
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * maxVal);
    const barSlot = barData.length > 0 ? plotW / barData.length : plotW;
    const barW = Math.min(52, Math.max(20, barSlot * 0.55));

    return (
      <div className="border border-slate-200 bg-white rounded-lg p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-slate-700">
            {config.yLabel} by {config.xLabel}
          </span>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {barData.length} {barData.length === 1 ? 'category' : 'categories'}
          </span>
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label={`${config.yLabel} bar chart`}
        >
          {/* Gridlines */}
          {ticks.map((t, i) => {
            const y = pad.top + plotH - (t / maxVal) * plotH;
            return (
              <g key={i}>
                <line
                  x1={pad.left}
                  x2={width - pad.right}
                  y1={y}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth={1}
                />
                <text
                  x={pad.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  {t >= 100 ? t.toFixed(0) : t.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Axes */}
          <line
            x1={pad.left}
            x2={pad.left}
            y1={pad.top}
            y2={pad.top + plotH}
            stroke="#334155"
            strokeWidth={1.2}
          />
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={pad.top + plotH}
            y2={pad.top + plotH}
            stroke="#334155"
            strokeWidth={1.2}
          />

          {/* Bars */}
          {barData.map((d, idx) => {
            const cx = pad.left + barSlot * idx + barSlot / 2;
            const h = (d.mean / maxVal) * plotH;
            const y = pad.top + plotH - h;
            const color = SERIES_COLORS[idx % SERIES_COLORS.length];
            const shortLabel = d.label.length > 13 ? d.label.slice(0, 12) + '…' : d.label;

            return (
              <g key={d.label}>
                <rect
                  x={cx - barW / 2}
                  y={y}
                  width={barW}
                  height={Math.max(0, h)}
                  rx={3}
                  fill={color}
                  fillOpacity={0.85}
                />
                <text
                  x={cx}
                  y={y - 5}
                  textAnchor="middle"
                  className="fill-slate-800 font-mono text-[10px] font-medium"
                >
                  {d.mean >= 100 ? d.mean.toFixed(0) : d.mean.toFixed(2)}
                </text>
                <text
                  x={cx}
                  y={pad.top + plotH + 15}
                  textAnchor="middle"
                  className="fill-slate-600 text-[10px]"
                >
                  {shortLabel}
                </text>
              </g>
            );
          })}

          {/* Axis Labels */}
          <text
            x={pad.left + plotW / 2}
            y={height - 6}
            textAnchor="middle"
            className="fill-slate-600 text-[11px] font-medium"
          >
            {config.xLabel}
          </text>
          <text
            x={14}
            y={pad.top + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
            className="fill-slate-600 text-[11px] font-medium"
          >
            {config.yLabel}
          </text>
        </svg>
      </div>
    );
  }

  // Scatter / Line plot bounds
  const xs = scatterData.map((p) => p.x);
  const ys = scatterData.map((p) => p.y);
  let minX = config.allowFourQuadrants ? Math.min(-1, ...xs) : Math.min(0, ...xs);
  let maxX = config.allowFourQuadrants ? Math.max(1, ...xs) : Math.max(1, ...xs);
  let minY = config.allowFourQuadrants ? Math.min(-0.2, ...ys) : Math.min(0, ...ys);
  let maxY = config.allowFourQuadrants ? Math.max(0.2, ...ys) : Math.max(1, ...ys);

  if (practicalId === 'rp1' || practicalId === 'rp2') {
    minY = Math.max(0, Math.floor((Math.min(...ys) - 4) / 5) * 5);
    maxY = Math.ceil((Math.max(...ys) + 4) / 5) * 5;
    if (maxY - minY < 10) maxY = minY + 10;
  } else {
    const dx = Math.max(0.05, (maxX - minX) * 0.1);
    const dy = Math.max(0.05, (maxY - minY) * 0.12);
    if (config.allowFourQuadrants) {
      const boundX = Math.max(Math.abs(minX), Math.abs(maxX)) + dx;
      const boundY = Math.max(Math.abs(minY), Math.abs(maxY)) + dy;
      minX = -boundX;
      maxX = boundX;
      minY = -boundY;
      maxY = boundY;
    } else {
      maxX += dx;
      maxY += dy;
    }
  }

  const toSvgX = (val: number) => pad.left + ((val - minX) / (maxX - minX)) * plotW;
  const toSvgY = (val: number) => pad.top + plotH - ((val - minY) / (maxY - minY)) * plotH;

  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minX + t * (maxX - minX));
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minY + t * (maxY - minY));

  const formatTick = (v: number) => {
    const abs = Math.abs(v);
    if (abs >= 1000) return `${(v / 1000).toFixed(1)}k`;
    if (abs >= 100) return v.toFixed(0);
    if (abs >= 10) return v.toFixed(1);
    return v.toFixed(2);
  };

  // Derived physics insight from slope
  let derivedValueText: string | null = null;
  if (regression && Math.abs(regression.slope) > 1e-9) {
    if (practicalId === 'rp1') {
      const estC = 1 / (1.0 * regression.slope);
      derivedValueText = `Measured c ≈ ${Math.round(estC)} J/(kg·°C)`;
    } else if (practicalId === 'rp6') {
      derivedValueText = `Measured spring constant k ≈ ${regression.slope.toFixed(1)} N/m`;
    } else if (practicalId === 'rp7') {
      const estMass = 1 / regression.slope;
      derivedValueText = `Implied system mass ≈ ${estMass.toFixed(2)} kg`;
    } else if (practicalId === 'rp3') {
      derivedValueText = `Resistance per metre ≈ ${(regression.slope * 100).toFixed(1)} Ω/m`;
    }
  }

  return (
    <div className="border border-slate-200 bg-white rounded-lg p-3">
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <span className="text-xs font-medium text-slate-700">
          {config.yLabel} vs {config.xLabel}
        </span>
        {seriesNames.length <= 1 && (
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showBestFit}
              onChange={(e) => setShowBestFit(e.target.checked)}
              className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            Line of best fit
          </label>
        )}
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none cursor-crosshair"
          onMouseLeave={() => setHoveredPoint(null)}
          role="img"
          aria-label={`${config.yLabel} versus ${config.xLabel} graph`}
        >
          {/* Grid lines */}
          {xTicks.map((t, i) => {
            const sx = toSvgX(t);
            return (
              <g key={`x-${i}`}>
                <line
                  x1={sx}
                  x2={sx}
                  y1={pad.top}
                  y2={pad.top + plotH}
                  stroke="#f1f5f9"
                  strokeWidth={1}
                />
                <text
                  x={sx}
                  y={pad.top + plotH + 15}
                  textAnchor="middle"
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  {formatTick(t)}
                </text>
              </g>
            );
          })}
          {yTicks.map((t, i) => {
            const sy = toSvgY(t);
            return (
              <g key={`y-${i}`}>
                <line
                  x1={pad.left}
                  x2={width - pad.right}
                  y1={sy}
                  y2={sy}
                  stroke="#f1f5f9"
                  strokeWidth={1}
                />
                <text
                  x={pad.left - 8}
                  y={sy + 3.5}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  {formatTick(t)}
                </text>
              </g>
            );
          })}

          {/* Frame & Origin Axes */}
          <rect
            x={pad.left}
            y={pad.top}
            width={plotW}
            height={plotH}
            fill="none"
            stroke="#cbd5e1"
            strokeWidth={1}
          />
          {minX <= 0 && maxX >= 0 && (
            <line
              x1={toSvgX(0)}
              x2={toSvgX(0)}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="#475569"
              strokeWidth={1.2}
            />
          )}
          {minY <= 0 && maxY >= 0 && (
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={toSvgY(0)}
              y2={toSvgY(0)}
              stroke="#475569"
              strokeWidth={1.2}
            />
          )}

          {/* Connected curves for multi-series or nonlinear practicals (RP2, RP4, RP8, RP9) */}
          {(seriesNames.length > 1 || !showBestFit) &&
            seriesNames.map((name, sIdx) => {
              const pts = scatterData
                .filter((p) => p.series === name && !p.anomalous)
                .sort((a, b) => a.x - b.x);
              if (pts.length < 2) return null;
              const d = pts
                .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toSvgX(p.x)} ${toSvgY(p.y)}`)
                .join(' ');
              return (
                <path
                  key={name}
                  d={d}
                  fill="none"
                  stroke={SERIES_COLORS[sIdx % SERIES_COLORS.length]}
                  strokeWidth={1.75}
                  strokeOpacity={0.75}
                />
              );
            })}

          {/* Line of Best Fit */}
          {regression && (() => {
            const x1 = Math.min(...validPoints.map((p) => p.x));
            const x2 = Math.max(...validPoints.map((p) => p.x));
            const y1 = regression.slope * x1 + regression.intercept;
            const y2 = regression.slope * x2 + regression.intercept;
            return (
              <line
                x1={toSvgX(x1)}
                y1={toSvgY(y1)}
                x2={toSvgX(x2)}
                y2={toSvgY(y2)}
                stroke="#1d4ed8"
                strokeWidth={2}
                strokeDasharray="5 3"
              />
            );
          })()}

          {/* Data Points */}
          {scatterData.map((p) => {
            const sIdx = seriesNames.indexOf(p.series);
            const color = SERIES_COLORS[Math.max(0, sIdx) % SERIES_COLORS.length];
            const sx = toSvgX(p.x);
            const sy = toSvgY(p.y);

            return (
              <g
                key={p.id}
                onMouseEnter={() =>
                  setHoveredPoint({
                    x: p.x,
                    y: p.y,
                    label: p.anomalous ? `${p.series} (Anomalous)` : p.series,
                    svgX: sx,
                    svgY: sy,
                  })
                }
              >
                {p.anomalous ? (
                  <>
                    <circle
                      cx={sx}
                      cy={sy}
                      r={5}
                      fill="#ffffff"
                      stroke="#dc2626"
                      strokeWidth={1.5}
                    />
                    <line x1={sx - 3.5} y1={sy - 3.5} x2={sx + 3.5} y2={sy + 3.5} stroke="#dc2626" strokeWidth={1.4} />
                    <line x1={sx + 3.5} y1={sy - 3.5} x2={sx - 3.5} y2={sy + 3.5} stroke="#dc2626" strokeWidth={1.4} />
                  </>
                ) : (
                  <circle
                    cx={sx}
                    cy={sy}
                    r={4}
                    fill={color}
                    stroke="#ffffff"
                    strokeWidth={1.5}
                  />
                )}
              </g>
            );
          })}

          {/* Crosshair on hover */}
          {hoveredPoint && (
            <g pointerEvents="none">
              <line
                x1={hoveredPoint.svgX}
                x2={hoveredPoint.svgX}
                y1={pad.top}
                y2={pad.top + plotH}
                stroke="#64748b"
                strokeWidth={0.8}
                strokeDasharray="2 2"
              />
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={hoveredPoint.svgY}
                y2={hoveredPoint.svgY}
                stroke="#64748b"
                strokeWidth={0.8}
                strokeDasharray="2 2"
              />
            </g>
          )}

          {/* Axis Labels */}
          <text
            x={pad.left + plotW / 2}
            y={height - 6}
            textAnchor="middle"
            className="fill-slate-600 text-[11px] font-medium"
          >
            {config.xLabel}
          </text>
          <text
            x={14}
            y={pad.top + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
            className="fill-slate-600 text-[11px] font-medium"
          >
            {config.yLabel}
          </text>
        </svg>

        {hoveredPoint && (
          <div className="absolute top-2 right-2 bg-slate-900 text-white text-[11px] font-mono tabular-nums px-2.5 py-1 rounded shadow-sm pointer-events-none">
            {hoveredPoint.label}: ({formatTick(hoveredPoint.x)}, {formatTick(hoveredPoint.y)})
          </div>
        )}
      </div>

      {/* Series Legend */}
      {seriesNames.length > 1 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
          {seriesNames.map((name, idx) => (
            <span key={name} className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-xs inline-block"
                style={{ backgroundColor: SERIES_COLORS[idx % SERIES_COLORS.length] }}
              />
              {name}
            </span>
          ))}
        </div>
      )}

      {/* Regression Analysis Readout */}
      {regression && (
        <div className="mt-2 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-slate-700">
          <span>
            Gradient = <strong className="text-slate-900">{regression.slope.toExponential(3)}</strong>
            <span className="text-slate-400 mx-1.5">·</span>
            R² = {regression.rSquared.toFixed(4)}
          </span>
          {derivedValueText && (
            <span className="text-blue-700 font-semibold">{derivedValueText}</span>
          )}
        </div>
      )}
    </div>
  );
};
