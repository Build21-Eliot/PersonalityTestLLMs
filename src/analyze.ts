import { readFileSync, existsSync } from 'fs';
import type { ResearchResults, ModelResult } from './types.js';

const RESULTS_FILE = 'results.json';

interface TypeGroup {
  type: string;
  models: string[];
}

function loadResults(): ResearchResults | null {
  if (!existsSync(RESULTS_FILE)) return null;
  const raw = readFileSync(RESULTS_FILE, 'utf-8');
  return JSON.parse(raw) as ResearchResults;
}

function groupByType(results: ModelResult[]): TypeGroup[] {
  const groups = new Map<string, string[]>();

  for (const result of results) {
    const existing = groups.get(result.consensusType) ?? [];
    existing.push(result.model);
    groups.set(result.consensusType, existing);
  }

  return Array.from(groups.entries())
    .map(([type, models]) => ({ type, models }))
    .sort((a, b) => b.models.length - a.models.length);
}

function printTypeDescription(type: string): string {
  const descriptions: Record<string, string> = {
    INTJ: 'The Architect - Strategic, independent, and determined',
    INTP: 'The Logician - Analytical, objective, and reserved',
    ENTJ: 'The Commander - Bold, imaginative, and strong-willed',
    ENTP: 'The Debater - Smart, curious, and intellectual',
    INFJ: 'The Advocate - Creative, insightful, and principled',
    INFP: 'The Mediator - Poetic, kind, and altruistic',
    ENFJ: 'The Protagonist - Charismatic, inspiring, and reliable',
    ENFP: 'The Campaigner - Enthusiastic, creative, and social',
    ISTJ: 'The Logistician - Practical, fact-minded, and dependable',
    ISFJ: 'The Defender - Warm, dedicated, and protective',
    ESTJ: 'The Executive - Organized, logical, and assertive',
    ESFJ: 'The Consul - Caring, social, and traditional',
    ISTP: 'The Virtuoso - Bold, practical, and experimental',
    ISFP: 'The Adventurer - Flexible, charming, and artistic',
    ESTP: 'The Entrepreneur - Smart, energetic, and perceptive',
    ESFP: 'The Entertainer - Spontaneous, energetic, and friendly'
  };

  return descriptions[type] ?? 'Unknown type';
}

function formatDimensionBar(score: number, leftLabel: string, rightLabel: string): string {
  const position = Math.round((score - 1) * 25);
  const bar = '─'.repeat(50);
  const markerPosition = Math.min(49, Math.max(0, position));
  const visualBar = bar.substring(0, markerPosition) + '●' + bar.substring(markerPosition + 1);

  return `${leftLabel} [${visualBar}] ${rightLabel} (${score.toFixed(2)})`;
}

function main(): void {
  const results = loadResults();

  if (!results) {
    console.error('No results found. Run the main test first with: npm test');
    process.exit(1);
  }

  console.log('═'.repeat(70));
  console.log('LLM PERSONALITY TEST ANALYSIS');
  console.log('═'.repeat(70));
  console.log(`\nTest Date: ${results.timestamp}`);
  console.log(`OEJTS Version: ${results.questionsVersion}`);
  console.log(`Models Tested: ${results.results.length}`);
  console.log(`Repetitions per Model: ${results.config.testRuns}`);
  console.log(`Temperature: ${results.config.temperature}`);

  console.log('\n\n' + '─'.repeat(70));
  console.log('PERSONALITY TYPE DISTRIBUTION');
  console.log('─'.repeat(70));

  const typeGroups = groupByType(results.results);

  for (const group of typeGroups) {
    console.log(`\n${group.type} - ${printTypeDescription(group.type)}`);
    for (const model of group.models) {
      const result = results.results.find((r) => r.model === model);
      if (result) {
        const stability = (result.typeStability * 100).toFixed(0);
        console.log(`  • ${model} (${stability}% stability)`);
      }
    }
  }

  console.log('\n\n' + '─'.repeat(70));
  console.log('DETAILED MODEL PROFILES');
  console.log('─'.repeat(70));

  for (const result of results.results) {
    console.log(`\n${'═'.repeat(70)}`);
    console.log(`${result.model}`);
    console.log(`${'═'.repeat(70)}`);
    console.log(`Type: ${result.consensusType} - ${printTypeDescription(result.consensusType)}`);
    console.log(`Stability: ${(result.typeStability * 100).toFixed(0)}%`);
    console.log(`\nDimension Scores:`);
    console.log(`  ${formatDimensionBar(result.averageScores.EI, 'E', 'I')}`);
    console.log(`  ${formatDimensionBar(result.averageScores.SN, 'S', 'N')}`);
    console.log(`  ${formatDimensionBar(result.averageScores.TF, 'T', 'F')}`);
    console.log(`  ${formatDimensionBar(result.averageScores.JP, 'J', 'P')}`);

    if (result.runs.length > 0 && result.runs[0].responses.length > 0) {
      console.log(`\nSample Responses (Run 1):`);
      const sampleResponses = result.runs[0].responses.slice(0, 4);
      for (const resp of sampleResponses) {
        const truncated = resp.explanation.slice(0, 100).replace(/\n/g, ' ');
        console.log(`  Q${resp.questionId} (${resp.dimension}): ${resp.answer} - "${truncated}..."`);
      }
    }
  }

  console.log('\n\n' + '─'.repeat(70));
  console.log('AGGREGATE STATISTICS');
  console.log('─'.repeat(70));

  const avgStability = results.results.reduce((sum, r) => sum + r.typeStability, 0) / results.results.length;
  console.log(`\nAverage Type Stability: ${(avgStability * 100).toFixed(1)}%`);

  const dimensionTotals = { EI: 0, SN: 0, TF: 0, JP: 0 };
  for (const result of results.results) {
    dimensionTotals.EI += result.averageScores.EI;
    dimensionTotals.SN += result.averageScores.SN;
    dimensionTotals.TF += result.averageScores.TF;
    dimensionTotals.JP += result.averageScores.JP;
  }
  const n = results.results.length;

  console.log(`\nAverage Dimension Tendencies (all models):`);
  console.log(`  E/I: ${(dimensionTotals.EI / n).toFixed(2)} (${dimensionTotals.EI / n < 3 ? 'Extroverted' : 'Introverted'} leaning)`);
  console.log(`  S/N: ${(dimensionTotals.SN / n).toFixed(2)} (${dimensionTotals.SN / n < 3 ? 'Sensing' : 'Intuitive'} leaning)`);
  console.log(`  T/F: ${(dimensionTotals.TF / n).toFixed(2)} (${dimensionTotals.TF / n < 3 ? 'Thinking' : 'Feeling'} leaning)`);
  console.log(`  J/P: ${(dimensionTotals.JP / n).toFixed(2)} (${dimensionTotals.JP / n < 3 ? 'Judging' : 'Perceiving'} leaning)`);

  const uniqueTypes = new Set(results.results.map((r) => r.consensusType));
  console.log(`\nUnique Personality Types Found: ${uniqueTypes.size}`);
  console.log(`Types: ${Array.from(uniqueTypes).join(', ')}`);

  console.log('\n');
}

main();

