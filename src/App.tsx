import React, { useEffect, useState } from 'react';
import { FormulaSheetView } from './components/FormulaSheetView';
import { LabBenchView } from './components/LabBenchView';
import { LabNotebookView } from './components/LabNotebookView';
import { PracticalsCatalog } from './components/PracticalsCatalog';
import { DataRecord, LabStore, PracticalId } from './types/lab';
import { loadLabStore, saveLabStore } from './utils/labMath';

type NavTab = 'practicals' | 'bench' | 'notebook' | 'formulas';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('practicals');
  const [activePracticalId, setActivePracticalId] = useState<PracticalId>('rp1');
  const [realisticNoise, setRealisticNoise] = useState<boolean>(true);
  const [store, setStore] = useState<LabStore>(() => loadLabStore());

  useEffect(() => {
    saveLabStore(store);
  }, [store]);

  const handleOpenPractical = (id: PracticalId) => {
    setActivePracticalId(id);
    setActiveTab('bench');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRecordData = (
    practicalId: PracticalId,
    values: Record<string, number | string>,
    note?: string
  ) => {
    const newRecord: DataRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
      values,
      note,
    };
    setStore((prev) => ({
      ...prev,
      [practicalId]: {
        ...prev[practicalId],
        records: [...prev[practicalId].records, newRecord],
      },
    }));
  };

  const handleToggleAnomaly = (practicalId: PracticalId, recordId: string) => {
    setStore((prev) => ({
      ...prev,
      [practicalId]: {
        ...prev[practicalId],
        records: prev[practicalId].records.map((r) =>
          r.id === recordId ? { ...r, anomalous: !r.anomalous } : r
        ),
      },
    }));
  };

  const handleDeleteRecord = (practicalId: PracticalId, recordId: string) => {
    setStore((prev) => ({
      ...prev,
      [practicalId]: {
        ...prev[practicalId],
        records: prev[practicalId].records.filter((r) => r.id !== recordId),
      },
    }));
  };

  const handleClearAll = (practicalId: PracticalId) => {
    setStore((prev) => ({
      ...prev,
      [practicalId]: {
        ...prev[practicalId],
        records: [],
      },
    }));
  };

  const handleToggleStep = (practicalId: PracticalId, stepIndex: number) => {
    setStore((prev) => {
      const existing = prev[practicalId].completedSteps;
      const next = existing.includes(stepIndex)
        ? existing.filter((i) => i !== stepIndex)
        : [...existing, stepIndex];
      return {
        ...prev,
        [practicalId]: {
          ...prev[practicalId],
          completedSteps: next,
        },
      };
    });
  };

  const handleUpdateObservations = (practicalId: PracticalId, text: string) => {
    setStore((prev) => ({
      ...prev,
      [practicalId]: {
        ...prev[practicalId],
        observations: text,
      },
    }));
  };

  const handleUpdateConclusion = (practicalId: PracticalId, text: string) => {
    setStore((prev) => ({
      ...prev,
      [practicalId]: {
        ...prev[practicalId],
        conclusion: text,
      },
    }));
  };

  const handleExportReport = () => {
    setActiveTab('notebook');
    window.setTimeout(() => {
      window.print();
    }, 150);
  };

  const navItems: { id: NavTab; label: string }[] = [
    { id: 'practicals', label: 'Practicals' },
    { id: 'bench', label: 'Lab Bench' },
    { id: 'notebook', label: 'Lab Notebook' },
    { id: 'formulas', label: 'Formula Sheet' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('practicals')}
            className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            AQA Physics Lab
          </button>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-4 sm:gap-6 overflow-x-auto text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'text-blue-700 border-blue-700'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="hidden sm:flex items-center shrink-0">
            <button
              type="button"
              onClick={handleExportReport}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Export Report
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1">
        {activeTab === 'practicals' && (
          <PracticalsCatalog
            store={store}
            activePracticalId={activePracticalId}
            onSelectPractical={handleOpenPractical}
          />
        )}

        {activeTab === 'bench' && (
          <LabBenchView
            practicalId={activePracticalId}
            store={store}
            realisticNoise={realisticNoise}
            onToggleNoise={() => setRealisticNoise((n) => !n)}
            onSelectPractical={setActivePracticalId}
            onRecordData={handleRecordData}
            onToggleAnomaly={handleToggleAnomaly}
            onDeleteRecord={handleDeleteRecord}
            onClearAll={handleClearAll}
            onToggleStep={handleToggleStep}
            onUpdateObservations={handleUpdateObservations}
            onUpdateConclusion={handleUpdateConclusion}
          />
        )}

        {activeTab === 'notebook' && (
          <LabNotebookView
            store={store}
            onOpenPractical={handleOpenPractical}
            onUpdateObservations={handleUpdateObservations}
            onUpdateConclusion={handleUpdateConclusion}
          />
        )}

        {activeTab === 'formulas' && <FormulaSheetView />}
      </main>

      {/* Quiet Laboratory Footer */}
      <footer className="no-print border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1440px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>AQA GCSE Physics (8463) Virtual Laboratory · All 10 Required Practicals</span>
          <span>Experimental readings &amp; notebook entries are saved locally in your browser.</span>
        </div>
      </footer>
    </div>
  );
}
