import React, { useState } from 'react';
import {
  AlertCircle,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Square,
} from 'lucide-react';
import { PRACTICALS, PRACTICAL_MAP } from '../data/practicals';
import { LabStore, PracticalId } from '../types/lab';
import { DataTablePanel } from './DataTablePanel';
import { RP1SpecificHeat } from './practicals/RP1SpecificHeat';
import { RP2ThermalInsulation } from './practicals/RP2ThermalInsulation';
import { RP3Resistance } from './practicals/RP3Resistance';
import { RP4IVCharacteristics } from './practicals/RP4IVCharacteristics';
import { RP5Density } from './practicals/RP5Density';
import { RP6HookesLaw } from './practicals/RP6HookesLaw';
import { RP7Acceleration } from './practicals/RP7Acceleration';
import { RP8Waves } from './practicals/RP8Waves';
import { RP9Light } from './practicals/RP9Light';
import { RP10Radiation } from './practicals/RP10Radiation';

interface LabBenchViewProps {
  practicalId: PracticalId;
  store: LabStore;
  realisticNoise: boolean;
  onToggleNoise: () => void;
  onSelectPractical: (id: PracticalId) => void;
  onRecordData: (
    practicalId: PracticalId,
    values: Record<string, number | string>,
    note?: string
  ) => void;
  onToggleAnomaly: (practicalId: PracticalId, recordId: string) => void;
  onDeleteRecord: (practicalId: PracticalId, recordId: string) => void;
  onClearAll: (practicalId: PracticalId) => void;
  onToggleStep: (practicalId: PracticalId, stepIndex: number) => void;
  onUpdateObservations: (practicalId: PracticalId, text: string) => void;
  onUpdateConclusion: (practicalId: PracticalId, text: string) => void;
}

export const LabBenchView: React.FC<LabBenchViewProps> = ({
  practicalId,
  store,
  realisticNoise,
  onToggleNoise,
  onSelectPractical,
  onRecordData,
  onToggleAnomaly,
  onDeleteRecord,
  onClearAll,
  onToggleStep,
  onUpdateObservations,
  onUpdateConclusion,
}) => {
  const [rightTab, setRightTab] = useState<'data' | 'method' | 'safety'>('data');
  const spec = PRACTICAL_MAP[practicalId] ?? PRACTICALS[0];
  const notebook = store[spec.id];

  const currentIdx = PRACTICALS.findIndex((p) => p.id === spec.id);
  const prevSpec = currentIdx > 0 ? PRACTICALS[currentIdx - 1] : null;
  const nextSpec = currentIdx < PRACTICALS.length - 1 ? PRACTICALS[currentIdx + 1] : null;

  const renderApparatus = () => {
    const commonProps = {
      realisticNoise,
      records: notebook.records,
      onRecordData: (values: Record<string, number | string>, note?: string) =>
        onRecordData(spec.id, values, note),
    };

    switch (spec.id) {
      case 'rp1':
        return <RP1SpecificHeat {...commonProps} />;
      case 'rp2':
        return <RP2ThermalInsulation {...commonProps} />;
      case 'rp3':
        return <RP3Resistance {...commonProps} />;
      case 'rp4':
        return <RP4IVCharacteristics {...commonProps} />;
      case 'rp5':
        return <RP5Density {...commonProps} />;
      case 'rp6':
        return <RP6HookesLaw {...commonProps} />;
      case 'rp7':
        return <RP7Acceleration {...commonProps} />;
      case 'rp8':
        return <RP8Waves {...commonProps} />;
      case 'rp9':
        return <RP9Light {...commonProps} />;
      case 'rp10':
        return <RP10Radiation {...commonProps} />;
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
      {/* Workspace Toolbar (Sub-header below Top Bar) */}
      <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <select
            aria-label="Switch active AQA required practical"
            value={spec.id}
            onChange={(e) => onSelectPractical(e.target.value as PracticalId)}
            className="text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 focus:outline-none focus:border-blue-600 max-w-full"
          >
            {PRACTICALS.map((p) => (
              <option key={p.id} value={p.id}>
                RP {String(p.number).padStart(2, '0')}: {p.shortTitle}
              </option>
            ))}
          </select>

          <span className="text-xs font-mono text-slate-500 hidden md:inline">
            {spec.topic} · {spec.paper} · Spec {spec.specRef}
            {spec.separatePhysicsOnly ? ' · Separate Physics' : ''}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Realistic experimental uncertainty toggle */}
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={realisticNoise}
              onChange={onToggleNoise}
              className="rounded border-slate-300 text-blue-700"
            />
            <span>Realistic instrument uncertainty</span>
          </label>

          <div className="h-4 w-px bg-slate-200 hidden sm:block" />

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!prevSpec}
              onClick={() => prevSpec && onSelectPractical(prevSpec.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={!nextSpec}
              onClick={() => nextSpec && onSelectPractical(nextSpec.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Asymmetric Split Console: Apparatus (Left 7 cols) + Data/Method Companion (Right 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Interactive Stage */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 px-0.5">
            <h1 className="text-xl font-bold text-slate-900">{spec.title}</h1>
            <span className="text-xs font-mono text-slate-600">{spec.equation}</span>
          </div>

          {renderApparatus()}
        </div>

        {/* Right Companion Panel */}
        <div className="lg:col-span-5 space-y-4">
          {/* Segmented Tab Selector */}
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setRightTab('data')}
              className={`flex-1 py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                rightTab === 'data'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Data &amp; Graph ({notebook.records.length})
            </button>
            <button
              type="button"
              onClick={() => setRightTab('method')}
              className={`flex-1 py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                rightTab === 'method'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Method ({notebook.completedSteps.length}/{spec.methodSteps.length})
            </button>
            <button
              type="button"
              onClick={() => setRightTab('safety')}
              className={`flex-1 py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                rightTab === 'safety'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Variables &amp; Safety
            </button>
          </div>

          {/* Tab 1: Data Table, Live Graph & Observations */}
          {rightTab === 'data' && (
            <DataTablePanel
              spec={spec}
              records={notebook.records}
              observations={notebook.observations}
              conclusion={notebook.conclusion}
              onToggleAnomaly={(recId) => onToggleAnomaly(spec.id, recId)}
              onDeleteRecord={(recId) => onDeleteRecord(spec.id, recId)}
              onClearAll={() => onClearAll(spec.id)}
              onUpdateObservations={(txt) => onUpdateObservations(spec.id, txt)}
              onUpdateConclusion={(txt) => onUpdateConclusion(spec.id, txt)}
            />
          )}

          {/* Tab 2: Interactive AQA Method Checklist */}
          {rightTab === 'method' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Aim</h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{spec.aim}</p>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-sm font-semibold text-slate-900">AQA Procedure Checklist</h2>
                  <span className="text-xs font-mono text-slate-500">
                    {notebook.completedSteps.length} / {spec.methodSteps.length} done
                  </span>
                </div>
                <ol className="space-y-2">
                  {spec.methodSteps.map((step, idx) => {
                    const checked = notebook.completedSteps.includes(idx);
                    return (
                      <li key={idx}>
                        <button
                          type="button"
                          onClick={() => onToggleStep(spec.id, idx)}
                          className={`w-full text-left flex items-start gap-2.5 p-2 rounded-md border transition-colors ${
                            checked
                              ? 'bg-emerald-50/50 border-emerald-200 text-slate-500'
                              : 'bg-slate-50/50 border-slate-200/80 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <span className={`text-xs leading-relaxed ${checked ? 'line-through' : ''}`}>
                            <strong className="font-mono mr-1">{idx + 1}.</strong>
                            {step}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <h2 className="text-sm font-semibold text-slate-900 mb-1.5">Standard Apparatus</h2>
                <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
                  {spec.apparatusList.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Tab 3: Variables, Safety & Sources of Error */}
          {rightTab === 'safety' && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
              <div className="space-y-2.5">
                <h2 className="text-sm font-semibold text-slate-900">Experimental Variables</h2>
                <div className="grid grid-cols-1 gap-2 text-xs">
                  <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200/70">
                    <span className="font-semibold text-slate-900 block">Independent Variable (Changed)</span>
                    <span className="text-slate-600">{spec.variables.independent}</span>
                  </div>
                  <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200/70">
                    <span className="font-semibold text-slate-900 block">Dependent Variable (Measured)</span>
                    <span className="text-slate-600">{spec.variables.dependent}</span>
                  </div>
                  <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200/70">
                    <span className="font-semibold text-slate-900 block mb-1">Control Variables (Kept Constant)</span>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
                      {spec.variables.control.map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-600" />
                  Laboratory Risk Assessment &amp; Safety
                </h2>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {spec.safetyNotes.map((note, idx) => (
                    <li key={idx} className="p-2 rounded bg-amber-50/70 border border-amber-200/70">
                      {note}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-blue-700" />
                  Common Exam Sources of Error &amp; Improvements
                </h2>
                <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-600 leading-relaxed">
                  {spec.errorSources.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
