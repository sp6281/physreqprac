export type TopicCategory =
  | 'Energy'
  | 'Electricity'
  | 'Particle Model'
  | 'Forces'
  | 'Waves';

export type PracticalId =
  | 'rp1'
  | 'rp2'
  | 'rp3'
  | 'rp4'
  | 'rp5'
  | 'rp6'
  | 'rp7'
  | 'rp8'
  | 'rp9'
  | 'rp10';

export interface TableColumn {
  key: string;
  label: string;
  unit?: string;
  precision?: number;
}

export interface GraphConfig {
  type: 'scatter' | 'bar';
  xKey: string;
  yKey: string;
  xLabel: string;
  yLabel: string;
  seriesKey?: string;
  allowFourQuadrants?: boolean;
  showLineOfBestFit?: boolean;
  derivedGradientLabel?: string;
}

export interface PracticalSpec {
  id: PracticalId;
  number: number;
  shortTitle: string;
  title: string;
  topic: TopicCategory;
  specRef: string;
  paper: 'Paper 1' | 'Paper 2';
  separatePhysicsOnly?: boolean;
  summary: string;
  aim: string;
  equation: string;
  variables: {
    independent: string;
    dependent: string;
    control: string[];
  };
  apparatusList: string[];
  methodSteps: string[];
  safetyNotes: string[];
  errorSources: string[];
  columns: TableColumn[];
  graph: GraphConfig;
}

export interface DataRecord {
  id: string;
  timestamp: number;
  values: Record<string, number | string>;
  anomalous?: boolean;
  note?: string;
}

export interface PracticalNotebookState {
  records: DataRecord[];
  completedSteps: number[];
  observations: string;
  conclusion: string;
}

export type LabStore = Record<PracticalId, PracticalNotebookState>;

export interface ApparatusProps {
  realisticNoise: boolean;
  onRecordData: (values: Record<string, number | string>, note?: string) => void;
  records: DataRecord[];
}
