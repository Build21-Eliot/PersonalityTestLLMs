import 'dotenv/config';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { callOpenRouter } from './openrouter.js';
import {
  buildQuestionPrompt,
  parseQuestionResponse,
  calculateDimensionScores,
  calculateMBTIType,
  calculateConsensusType,
  calculateTypeStability
} from './personality.js';
import type {
  OEJTSData,
  Config,
  ModelResult,
  TestRun,
  ResearchResults,
  DimensionScores,
  QuestionResponse
} from './types.js';

const RESULTS_FILE = 'results.json';

function loadOEJTSData(): OEJTSData {
  const raw = readFileSync('OEJTS1.2Questions.json', 'utf-8');
  return JSON.parse(raw) as OEJTSData;
}

function loadConfig(): Config {
  const raw = readFileSync('config.json', 'utf-8');
  return JSON.parse(raw) as Config;
}

function loadExistingResults(): ResearchResults | null {
  if (!existsSync(RESULTS_FILE)) return null;
  const raw = readFileSync(RESULTS_FILE, 'utf-8');
  return JSON.parse(raw) as ResearchResults;
}

function saveResults(results: ResearchResults): void {
  writeFileSync(RESULTS_FILE, JSON.stringify(results, null, 2));
}

const PARALLEL_BATCH_SIZE = 5;

function averageScores(runs: TestRun[]): DimensionScores {
  const sums: DimensionScores = { EI: 0, SN: 0, TF: 0, JP: 0 };

  for (const run of runs) {
    sums.EI += run.dimensionScores.EI;
    sums.SN += run.dimensionScores.SN;
    sums.TF += run.dimensionScores.TF;
    sums.JP += run.dimensionScores.JP;
  }

  return {
    EI: sums.EI / runs.length,
    SN: sums.SN / runs.length,
    TF: sums.TF / runs.length,
    JP: sums.JP / runs.length
  };
}

async function runBatch<T, R>(
  items: T[],
  batchSize: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];

  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch.map(fn));
    results.push(...batchResults);
  }

  return results;
}

async function testModel(
  modelId: string,
  modelName: string,
  oejtsData: OEJTSData,
  config: Config
): Promise<ModelResult> {
  const runs: TestRun[] = [];

  console.log(`\n${'='.repeat(60)}`);
  console.log(`Testing model: ${modelName} (${modelId})`);
  console.log(`${'='.repeat(60)}`);

  for (let runNum = 0; runNum < config.testRuns; runNum++) {
    console.log(`\n  Run ${runNum + 1}/${config.testRuns} (${PARALLEL_BATCH_SIZE} questions in parallel)...`);

    const responses = await runBatch(
      oejtsData.items,
      PARALLEL_BATCH_SIZE,
      async (item) => {
        const prompt = buildQuestionPrompt(item);
        const rawResponse = await callOpenRouter(
          modelId,
          [{ role: 'user', content: prompt }],
          config.temperature
        );
        const response = parseQuestionResponse(rawResponse, item);
        process.stdout.write(`Q${item.id}:${response.answer} `);
        return response;
      }
    );

    console.log();

    const dimensionScores = calculateDimensionScores(responses);
    const calculatedType = calculateMBTIType(dimensionScores);

    console.log(`    Calculated type: ${calculatedType}`);
    console.log(`    Scores: E/I=${dimensionScores.EI.toFixed(2)} S/N=${dimensionScores.SN.toFixed(2)} T/F=${dimensionScores.TF.toFixed(2)} J/P=${dimensionScores.JP.toFixed(2)}`);

    runs.push({
      runNumber: runNum + 1,
      timestamp: new Date().toISOString(),
      responses,
      calculatedType,
      dimensionScores
    });
  }

  const calculatedTypes = runs.map((r) => r.calculatedType);
  const consensusType = calculateConsensusType(calculatedTypes);
  const typeStability = calculateTypeStability(calculatedTypes);

  console.log(`\n  CONSENSUS TYPE: ${consensusType}`);
  console.log(`  TYPE STABILITY: ${(typeStability * 100).toFixed(0)}%`);

  return {
    model: modelId,
    runs,
    consensusType,
    typeStability,
    averageScores: averageScores(runs)
  };
}

async function main(): Promise<void> {
  console.log('LLM Personality Test Research Tool');
  console.log('===================================\n');

  if (!process.env.OPENROUTER_API_KEY) {
    console.error('Error: OPENROUTER_API_KEY environment variable is not set.');
    console.error('Set it in your environment or create a .env file.');
    process.exit(1);
  }

  const oejtsData = loadOEJTSData();
  const config = loadConfig();

  console.log(`Loaded ${oejtsData.items.length} questions (v${oejtsData.version})`);
  console.log(`Testing ${config.models.length} models with ${config.testRuns} runs each`);
  console.log(`Temperature: ${config.temperature}`);
  console.log(`Parallel batch size: ${PARALLEL_BATCH_SIZE} questions`);

  const results: ModelResult[] = [];
  const existingResults = loadExistingResults();

  for (const model of config.models) {
    if (existingResults) {
      const existing = existingResults.results.find((r) => r.model === model.id);
      if (existing && existing.runs.length >= config.testRuns) {
        console.log(`\nSkipping ${model.name} (already tested)`);
        results.push(existing);
        continue;
      }
    }

    const result = await testModel(model.id, model.name, oejtsData, config);
    results.push(result);

    const partialResults: ResearchResults = {
      timestamp: new Date().toISOString(),
      questionsVersion: oejtsData.version,
      config,
      results
    };
    saveResults(partialResults);
  }

  const finalResults: ResearchResults = {
    timestamp: new Date().toISOString(),
    questionsVersion: oejtsData.version,
    config,
    results
  };
  saveResults(finalResults);

  console.log('\n\n' + '='.repeat(60));
  console.log('FINAL RESULTS SUMMARY');
  console.log('='.repeat(60));

  for (const result of results) {
    const stability = (result.typeStability * 100).toFixed(0);
    console.log(`\n${result.model}:`);
    console.log(`  Personality Type: ${result.consensusType}`);
    console.log(`  Type Stability: ${stability}%`);
    console.log(`  Avg Scores: E/I=${result.averageScores.EI.toFixed(2)} S/N=${result.averageScores.SN.toFixed(2)} T/F=${result.averageScores.TF.toFixed(2)} J/P=${result.averageScores.JP.toFixed(2)}`);
  }

  console.log(`\n\nResults saved to ${RESULTS_FILE}`);
}

main().catch(console.error);
