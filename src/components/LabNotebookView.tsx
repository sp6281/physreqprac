import React from 'react';
import { ArrowRight, Download, Printer } from 'lucide-react';
import { PRACTICALS } from '../data/practicals';
import { LabStore, PracticalId } from '../types/lab';
import { exportPracticalCSV, formatNum } from '../utils/labMath';
import { ScientificGraph } from './ScientificGraph';

interface LabNotebookViewProps {
  store: LabStore;
  onOpenPractical: (id: PracticalId) => void;
  onUpdateObservations: (practicalId: PracticalId, text: string) => void;
  onUpdateConclusion: (practicalId: PracticalId, text: string) => void;
}

export const LabNotebookView: React.FC<LabNotebookViewProps> = ({
  store,
  onOpenPractical,
  onUpdateObservations,
  onUpdateConclusion,
}) => {
  const populatedPracticals = PRACTICALS.filter(
    (p) =>
      store[p.id].records.length > 0 ||
      store[p.id].observations.trim().length > 0 ||
      store[p.id].conclusion.trim().length > 0
  );

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-mono text-slate-500">
            Student Practical Portfolio · Saved Automatically in Browser
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-1">
            Laboratory Notebook
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Review your logged tables, plotted graphs, observations, and conclusions across all 10 AQA GCSE Physics required practicals.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Printer className="w-3.5 h-3.5" />
          Print / Save PDF Report
        </button>
      </div>

      {populatedPracticals.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">Your lab notebook is currently empty</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Launch any required practical from the catalog, collect measurements on the apparatus, and press Record Reading to build your experimental record.
          </p>
          <button
            type="button"
            onClick={() => onOpenPractical('rp1')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors mt-2"
          >
            Start Practical 01: Specific Heat Capacity
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {populatedPracticals.map((spec) => {
            const entry = store[spec.id];
            return (
              <section
                key={spec.id}
                className="bg-white border border-slate-200 rounded-lg p-6 space-y-5 break-inside-avoid"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <div className="text-xs font-mono text-slate-500">
                      RP {String(spec.number).padStart(2, '0')} · {spec.topic} · {spec.specRef} ·{' '}
                      {entry.records.length} readings
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 mt-0.5">{spec.title}</h2>
                  </div>

                  <div className="no-print flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => exportPracticalCSV(spec, entry.records)}
                      disabled={entry.records.length === 0}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-md transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Export CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPractical(spec.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                    >
                      Continue Practical
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-6 overflow-x-auto">
                    {entry.records.length > 0 ? (
                      <table className="w-full text-left border-collapse text-xs border border-slate-200">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <tr>
                            <th className="py-2 px-2.5 font-medium">#</th>
                            {spec.columns.map((col) => (
                              <th key={col.key} className="py-2 px-2 font-medium whitespace-nowrap">
                                {col.label}
                                {col.unit ? ` (${col.unit})` : ''}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {entry.records.map((rec, idx) => (
                            <tr
                              key={rec.id}
                              className={rec.anomalous ? 'bg-rose-50/50 text-slate-400 line-through' : ''}
                            >
                              <td className="py-1.5 px-2.5 font-mono tabular-nums text-slate-400">
                                {idx + 1}
                              </td>
                              {spec.columns.map((col) => (
                                <td key={col.key} className="py-1.5 px-2 font-mono tabular-nums">
                                  {formatNum(rec.values[col.key], col.precision ?? 2)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <p className="text-xs text-slate-500 italic">No numeric table rows recorded yet.</p>
                    )}
                  </div>

                  <div className="lg:col-span-6">
                    <ScientificGraph
                      practicalId={spec.id}
                      config={spec.graph}
                      records={entry.records}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Observations
                    </label>
                    <textarea
                      rows={2}
                      value={entry.observations}
                      onChange={(e) => onUpdateObservations(spec.id, e.target.value)}
                      placeholder="Record your experimental observations..."
                      className="w-full text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2 focus:outline-none focus:bg-white focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Conclusion &amp; Evaluation
                    </label>
                    <textarea
                      rows={2}
                      value={entry.conclusion}
                      onChange={(e) => onUpdateConclusion(spec.id, e.target.value)}
                      placeholder="Summarise your findings and key improvements..."
                      className="w-full text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2 focus:outline-none focus:bg-white focus:border-blue-600"
                    />
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
