import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { PRACTICALS } from '../data/practicals';
import { LabStore, PracticalId, TopicCategory } from '../types/lab';

interface PracticalsCatalogProps {
  store: LabStore;
  activePracticalId: PracticalId;
  onSelectPractical: (id: PracticalId) => void;
}

const TOPICS: ('All' | TopicCategory)[] = [
  'All',
  'Energy',
  'Electricity',
  'Particle Model',
  'Forces',
  'Waves',
];

export const PracticalsCatalog: React.FC<PracticalsCatalogProps> = ({
  store,
  activePracticalId,
  onSelectPractical,
}) => {
  const [topicFilter, setTopicFilter] = useState<'All' | TopicCategory>('All');
  const [paperFilter, setPaperFilter] = useState<'All' | 'Paper 1' | 'Paper 2'>('All');

  const filtered = useMemo(() => {
    return PRACTICALS.filter((p) => {
      if (topicFilter !== 'All' && p.topic !== topicFilter) return false;
      if (paperFilter !== 'All' && p.paper !== paperFilter) return false;
      return true;
    });
  }, [topicFilter, paperFilter]);

  const startedCount = PRACTICALS.filter((p) => store[p.id].records.length > 0).length;
  const totalReadings = PRACTICALS.reduce((sum, p) => sum + store[p.id].records.length, 0);

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
      {/* Compact Laboratory Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-mono text-slate-500">
            AQA GCSE Physics (8463) · All 10 Required Practicals
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
            Interactive Physics Practical Bench
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Practise standard laboratory techniques, adjust apparatus safely, collect live experimental data, plot lines of best fit, and export your lab notebook across all ten AQA GCSE Physics practicals.
          </p>
        </div>

        <div className="flex items-center gap-6 shrink-0 font-mono tabular-nums text-xs text-slate-600">
          <div>
            <div className="text-slate-400">Practicals Logged</div>
            <div className="text-2xl font-semibold text-slate-900 mt-0.5">
              {startedCount}
              <span className="text-sm font-normal text-slate-400"> / 10</span>
            </div>
          </div>
          <div className="h-9 w-px bg-slate-200" />
          <div>
            <div className="text-slate-400">Total Readings</div>
            <div className="text-2xl font-semibold text-slate-900 mt-0.5">{totalReadings}</div>
          </div>
        </div>
      </section>

      {/* Filter Controls Bar */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/60 rounded-lg">
          {TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTopicFilter(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                topicFilter === t
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t === 'All' ? 'All Topics' : t}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg">
          {(['All', 'Paper 1', 'Paper 2'] as const).map((paper) => (
            <button
              key={paper}
              type="button"
              onClick={() => setPaperFilter(paper)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                paperFilter === paper
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {paper === 'All' ? 'All Papers' : paper}
            </button>
          ))}
        </div>
      </section>

      {/* Practicals Grid (Clean hairlines, zero pill clutter) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((spec) => {
          const entry = store[spec.id];
          const count = entry.records.length;
          const isCurrent = spec.id === activePracticalId;

          return (
            <button
              key={spec.id}
              type="button"
              onClick={() => onSelectPractical(spec.id)}
              className={`group text-left bg-white border rounded-lg p-5 transition-colors flex flex-col justify-between gap-4 ${
                isCurrent
                  ? 'border-blue-600 ring-1 ring-blue-600/20'
                  : 'border-slate-200 hover:border-slate-400'
              }`}
            >
              <div className="space-y-2">
                {/* Quiet unboxed metadata line */}
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-mono tabular-nums">
                    RP {String(spec.number).padStart(2, '0')}
                    <span className="mx-1.5 text-slate-300">·</span>
                    {spec.topic}
                    <span className="mx-1.5 text-slate-300">·</span>
                    {spec.paper}
                    <span className="mx-1.5 text-slate-300">·</span>
                    {spec.specRef}
                    {spec.separatePhysicsOnly && (
                      <>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="text-slate-700 font-medium">Physics Only</span>
                      </>
                    )}
                  </span>
                  {count > 0 && (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-mono text-[11px] shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {count} logged
                    </span>
                  )}
                </div>

                <h2 className="text-lg font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                  {String(spec.number).padStart(2, '0')}. {spec.shortTitle}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">{spec.summary}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
                <span className="text-xs font-mono text-slate-500 truncate">{spec.equation}</span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 whitespace-nowrap shrink-0">
                  Open Bench
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>
          );
        })}
      </section>
    </div>
  );
};
