import React from 'react';
import { Download, Flag, Trash2 } from 'lucide-react';
import { DataRecord, PracticalSpec } from '../types/lab';
import { exportPracticalCSV, formatNum } from '../utils/labMath';
import { ScientificGraph } from './ScientificGraph';

interface DataTablePanelProps {
  spec: PracticalSpec;
  records: DataRecord[];
  observations: string;
  conclusion: string;
  onToggleAnomaly: (recordId: string) => void;
  onDeleteRecord: (recordId: string) => void;
  onClearAll: () => void;
  onUpdateObservations: (text: string) => void;
  onUpdateConclusion: (text: string) => void;
}

export const DataTablePanel: React.FC<DataTablePanelProps> = ({
  spec,
  records,
  observations,
  conclusion,
  onToggleAnomaly,
  onDeleteRecord,
  onClearAll,
  onUpdateObservations,
  onUpdateConclusion,
}) => {
  return (
    <div className="space-y-4">
      {/* Live Graph */}
      <ScientificGraph practicalId={spec.id} config={spec.graph} records={records} />

      {/* Recorded Data Table */}
      <div className="border border-slate-200 bg-white rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-200 bg-slate-50/70">
          <div className="text-xs font-medium text-slate-700">
            Recorded Data <span className="text-slate-400 mx-1">·</span>{' '}
            <span className="font-mono tabular-nums text-slate-600">{records.length} rows</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => exportPracticalCSV(spec, records)}
              disabled={records.length === 0}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={onClearAll}
              disabled={records.length === 0}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-rose-700 bg-white border border-slate-200 rounded-md hover:bg-rose-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              Clear
            </button>
          </div>
        </div>

        {records.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-slate-500">
            Use the apparatus controls and press <strong>Record Reading</strong> to populate your results table.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-60 overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2 px-2.5 font-medium w-8">#</th>
                  {spec.columns.map((col) => (
                    <th key={col.key} className="py-2 px-2 font-medium whitespace-nowrap">
                      {col.label}
                      {col.unit && (
                        <span className="text-slate-400 font-normal ml-0.5">({col.unit})</span>
                      )}
                    </th>
                  ))}
                  <th className="py-2 px-2 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec, idx) => (
                  <tr
                    key={rec.id}
                    className={
                      rec.anomalous
                        ? 'bg-rose-50/60 text-slate-500 line-through'
                        : 'hover:bg-slate-50/70 text-slate-800'
                    }
                  >
                    <td className="py-1.5 px-2.5 font-mono tabular-nums text-slate-400">
                      {idx + 1}
                    </td>
                    {spec.columns.map((col) => (
                      <td
                        key={col.key}
                        className="py-1.5 px-2 font-mono tabular-nums whitespace-nowrap"
                      >
                        {formatNum(rec.values[col.key], col.precision ?? 2)}
                      </td>
                    ))}
                    <td className="py-1.5 px-2 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onToggleAnomaly(rec.id)}
                        title={
                          rec.anomalous
                            ? 'Unmark anomaly (include in best fit)'
                            : 'Mark as anomaly (exclude from best fit)'
                        }
                        className={`p-1 rounded hover:bg-slate-200/70 transition-colors mr-1 ${
                          rec.anomalous ? 'text-rose-600' : 'text-slate-400 hover:text-amber-600'
                        }`}
                        aria-label="Toggle anomaly flag"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(rec.id)}
                        title="Delete row"
                        className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        aria-label="Delete reading"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Lab Observations & Conclusion Notes */}
      <div className="border border-slate-200 bg-white rounded-lg p-3 space-y-3">
        <div>
          <label
            htmlFor={`obs-${spec.id}`}
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Experimental Observations
          </label>
          <textarea
            id={`obs-${spec.id}`}
            rows={2}
            value={observations}
            onChange={(e) => onUpdateObservations(e.target.value)}
            placeholder="Note any patterns, anomalies, zero errors, or physical changes observed..."
            className="w-full text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2 focus:outline-none focus:bg-white focus:border-blue-600 transition-colors"
          />
        </div>
        <div>
          <label
            htmlFor={`conc-${spec.id}`}
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            Conclusion &amp; Evaluation
          </label>
          <textarea
            id={`conc-${spec.id}`}
            rows={2}
            value={conclusion}
            onChange={(e) => onUpdateConclusion(e.target.value)}
            placeholder="State what your graph proves, your calculated value, and one way to improve accuracy..."
            className="w-full text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2 focus:outline-none focus:bg-white focus:border-blue-600 transition-colors"
          />
        </div>
      </div>
    </div>
  );
};
