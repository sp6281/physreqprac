import { DataRecord, LabStore, PracticalId, PracticalSpec } from '../types/lab';

export interface LinearRegressionResult {
  slope: number;
  intercept: number;
  rSquared: number;
  count: number;
}

export function computeLinearRegression(
  points: { x: number; y: number }[]
): LinearRegressionResult | null {
  if (points.length < 2) return null;
  const n = points.length;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;

  for (const p of points) {
    sumX += p.x;
    sumY += p.y;
    sumXY += p.x * p.y;
    sumXX += p.x * p.x;
  }

  const denom = n * sumXX - sumX * sumX;
  if (Math.abs(denom) < 1e-12) return null;

  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;

  const meanY = sumY / n;
  let ssTot = 0;
  let ssRes = 0;
  for (const p of points) {
    const pred = slope * p.x + intercept;
    ssTot += (p.y - meanY) ** 2;
    ssRes += (p.y - pred) ** 2;
  }
  const rSquared = ssTot < 1e-12 ? 1 : Math.max(0, 1 - ssRes / ssTot);

  return { slope, intercept, rSquared, count: n };
}

/**
 * Adds realistic Gaussian-like measurement noise when realistic lab precision mode is enabled.
 */
export function applyLabNoise(
  exactValue: number,
  maxAbsError: number,
  realisticNoise: boolean
): number {
  if (!realisticNoise || maxAbsError <= 0) return exactValue;
  // Approximate normal distribution using sum of 3 uniforms in [-1, 1]
  const u = ((Math.random() + Math.random() + Math.random()) / 3) * 2 - 1;
  return exactValue + u * maxAbsError;
}

export function formatNum(value: number | string | undefined, precision = 2): string {
  if (value === undefined || value === null || value === '') return '—';
  if (typeof value === 'string') return value;
  if (!Number.isFinite(value)) return '—';
  return value.toFixed(precision);
}

const STORAGE_KEY = 'aqa_gcse_physics_lab_store_v1';

const ALL_IDS: PracticalId[] = [
  'rp1',
  'rp2',
  'rp3',
  'rp4',
  'rp5',
  'rp6',
  'rp7',
  'rp8',
  'rp9',
  'rp10',
];

export function createEmptyLabStore(): LabStore {
  const store = {} as LabStore;
  for (const id of ALL_IDS) {
    store[id] = {
      records: [],
      completedSteps: [],
      observations: '',
      conclusion: '',
    };
  }
  return store;
}

export function loadLabStore(): LabStore {
  const base = createEmptyLabStore();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<LabStore>;
    for (const id of ALL_IDS) {
      if (parsed[id]) {
        base[id] = {
          records: Array.isArray(parsed[id]!.records) ? parsed[id]!.records : [],
          completedSteps: Array.isArray(parsed[id]!.completedSteps)
            ? parsed[id]!.completedSteps
            : [],
          observations: typeof parsed[id]!.observations === 'string' ? parsed[id]!.observations : '',
          conclusion: typeof parsed[id]!.conclusion === 'string' ? parsed[id]!.conclusion : '',
        };
      }
    }
    return base;
  } catch {
    return base;
  }
}

export function saveLabStore(store: LabStore): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota errors in restricted preview frames
  }
}

export function exportPracticalCSV(spec: PracticalSpec, records: DataRecord[]): void {
  const headers = [
    ...spec.columns.map((c) => (c.unit ? `${c.label} (${c.unit})` : c.label)),
    'Anomalous',
    'Note',
  ];
  const rows = records.map((r) => [
    ...spec.columns.map((c) => {
      const val = r.values[c.key];
      if (typeof val === 'number') return val.toFixed(c.precision ?? 2);
      return `"${String(val ?? '').replace(/"/g, '""')}"`;
    }),
    r.anomalous ? 'Yes' : 'No',
    `"${(r.note ?? '').replace(/"/g, '""')}"`,
  ]);

  const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `AQA_RP${spec.number}_${spec.shortTitle.replace(/\s+/g, '_')}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
