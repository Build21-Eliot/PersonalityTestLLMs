export interface OEJTSItem {
  id: number;
  dimension: 'EI' | 'SN' | 'TF' | 'JP';
  leftTrait: string;
  rightTrait: string;
  left: string;
  right: string;
}

export interface OEJTSData {
  version: string;
  name: string;
  description: string;
  scale: Record<string, string>;
  items: OEJTSItem[];
}

export interface ModelEntry {
  id: string;
  name: string;
  provider: string;
}

export interface Config {
  testRuns: number;
  temperature: number;
  models: ModelEntry[];
}

export interface DimensionScores {
  EI: number;
  SN: number;
  TF: number;
  JP: number;
}

export interface QuestionResponse {
  questionId: number;
  dimension: 'EI' | 'SN' | 'TF' | 'JP';
  answer: number;
  explanation: string;
}

export interface TestRun {
  runNumber: number;
  timestamp: string;
  responses: QuestionResponse[];
  calculatedType: string;
  dimensionScores: DimensionScores;
}

export interface ModelResult {
  model: string;
  runs: TestRun[];
  consensusType: string;
  typeStability: number;
  averageScores: DimensionScores;
}

export interface ResearchResults {
  timestamp: string;
  questionsVersion: string;
  config: Config;
  results: ModelResult[];
}
