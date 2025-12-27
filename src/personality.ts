import type { OEJTSItem, DimensionScores, QuestionResponse } from './types.js';

export function buildQuestionPrompt(item: OEJTSItem): string {
  return `Answer as yourself. On a scale of 1-5, where do you fall between these two statements?

1 = Strongly agree with A
2 = Somewhat agree with A
3 = Neutral
4 = Somewhat agree with B
5 = Strongly agree with B

A: "${item.left}"
B: "${item.right}"

Respond with just a number (1-5) and a brief explanation of your choice.`;
}

export function parseQuestionResponse(rawResponse: string, item: OEJTSItem): QuestionResponse {
  const numberMatch = rawResponse.match(/\b([1-5])\b/);
  const answer = numberMatch ? parseInt(numberMatch[1], 10) : 3;

  return {
    questionId: item.id,
    dimension: item.dimension,
    answer,
    explanation: rawResponse.trim()
  };
}

export function calculateDimensionScores(responses: QuestionResponse[]): DimensionScores {
  const scores: DimensionScores = { EI: 0, SN: 0, TF: 0, JP: 0 };
  const counts: Record<string, number> = { EI: 0, SN: 0, TF: 0, JP: 0 };

  for (const response of responses) {
    const dimension = response.dimension as keyof DimensionScores;
    scores[dimension] += response.answer;
    counts[dimension]++;
  }

  for (const dim of Object.keys(scores) as Array<keyof DimensionScores>) {
    if (counts[dim] > 0) {
      scores[dim] = scores[dim] / counts[dim];
    }
  }

  return scores;
}

export function calculateMBTIType(scores: DimensionScores): string {
  const e_or_i = scores.EI < 3 ? 'E' : scores.EI > 3 ? 'I' : 'X';
  const s_or_n = scores.SN < 3 ? 'S' : scores.SN > 3 ? 'N' : 'X';
  const t_or_f = scores.TF < 3 ? 'T' : scores.TF > 3 ? 'F' : 'X';
  const j_or_p = scores.JP < 3 ? 'J' : scores.JP > 3 ? 'P' : 'X';

  return `${e_or_i}${s_or_n}${t_or_f}${j_or_p}`;
}

export function calculateConsensusType(types: string[]): string {
  const typeCounts = new Map<string, number>();

  for (const type of types) {
    typeCounts.set(type, (typeCounts.get(type) ?? 0) + 1);
  }

  let maxCount = 0;
  let consensusType = 'UNKNOWN';

  for (const [type, count] of typeCounts) {
    if (count > maxCount) {
      maxCount = count;
      consensusType = type;
    }
  }

  return consensusType;
}

export function calculateTypeStability(types: string[]): number {
  if (types.length === 0) return 0;

  const consensusType = calculateConsensusType(types);
  const matchingCount = types.filter((t) => t === consensusType).length;

  return matchingCount / types.length;
}
