import { Category, Priority } from '@prisma/client';

export interface PredictionInput {
  subjectResults: Array<{
    subject: string;
    percentage: number;
    category: Category;
  }>;
  weeklyAverages: number[];
  weeklyImprovements: number[];
  incompleteHighPriorityCount: number;
}

export interface FactorContribution {
  name: string;
  impact: number;
  direction: 'up' | 'down';
}

export interface StudyPrediction {
  recommendedHoursPerWeek: number;
  expectedScoreImprovement: number;
  riskProbability: number;
  confidence: number;
  riskLevel: 'low' | 'medium' | 'high';
  priority: Priority;
  factors: FactorContribution[];
  explainability: string;
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function sigmoid(value: number): number {
  return 1 / (1 + Math.exp(-value));
}

function normalize(value: number, min: number, max: number): number {
  if (max <= min) return 0;
  return clamp((value - min) / (max - min), 0, 1);
}

function linearRegression(values: number[]) {
  if (values.length < 2) {
    return { slope: 0, intercept: values[0] ?? 0, r2: 0 };
  }

  const xValues = values.map((_, index) => index);
  const xMean = average(xValues);
  const yMean = average(values);

  let numerator = 0;
  let denominator = 0;
  for (let i = 0; i < values.length; i += 1) {
    const xDiff = xValues[i] - xMean;
    numerator += xDiff * (values[i] - yMean);
    denominator += xDiff * xDiff;
  }

  const slope = denominator === 0 ? 0 : numerator / denominator;
  const intercept = yMean - slope * xMean;

  const predicted = xValues.map((x) => intercept + slope * x);
  const ssTot = values.reduce((sum, value) => sum + (value - yMean) ** 2, 0);
  const ssRes = values.reduce((sum, value, index) => sum + (value - predicted[index]) ** 2, 0);
  const r2 = ssTot === 0 ? 0 : clamp(1 - ssRes / ssTot, 0, 1);

  return { slope, intercept, r2 };
}

export function generateStudyPrediction(input: PredictionInput): StudyPrediction {
  const weakSubjects = input.subjectResults.filter((entry) => entry.category === Category.WEAK).length;
  const averageSubjects = input.subjectResults.filter((entry) => entry.category === Category.AVERAGE).length;
  const strongSubjects = input.subjectResults.filter((entry) => entry.category === Category.STRONG).length;
  const totalSubjects = Math.max(1, input.subjectResults.length);

  const currentAverage = average(input.subjectResults.map((entry) => entry.percentage));
  const trendFromImprovements = average(input.weeklyImprovements);
  const volatility = clamp(average(input.weeklyImprovements.map((entry) => Math.abs(entry))), 0, 20);

  const regression = linearRegression(input.weeklyAverages);
  const regressionTrend = regression.slope;
  const latestWeekly = input.weeklyAverages[input.weeklyAverages.length - 1] ?? currentAverage;
  const projectedNextWeekly = regression.intercept + regression.slope * input.weeklyAverages.length;
  const momentumDelta = projectedNextWeekly - latestWeekly;

  // Weighted predictive model using linear regression trend + risk factors.
  const weightedRiskScore =
    0.36 * normalize(100 - currentAverage, 0, 100) +
    0.2 * normalize(weakSubjects / totalSubjects, 0, 1) +
    0.14 * normalize(input.incompleteHighPriorityCount, 0, 8) +
    0.16 * normalize(-regressionTrend, -4, 4) +
    0.14 * normalize(volatility, 0, 15);

  const expectedScoreImprovement =
    trendFromImprovements * 0.85 +
    regressionTrend * 1.25 +
    momentumDelta * 0.35 +
    strongSubjects * 0.45 +
    averageSubjects * 0.2 -
    weakSubjects * 0.65 -
    input.incompleteHighPriorityCount * 0.22;

  const riskProbability = clamp(sigmoid((weightedRiskScore - 0.5) * 5), 0.02, 0.98);
  const recommendedHoursPerWeek = clamp(
    6 + weakSubjects * 2.4 + averageSubjects * 1 + input.incompleteHighPriorityCount * 0.48 - strongSubjects * 0.55,
    4,
    26
  );

  // Confidence uses history depth and linear regression fit quality.
  const historyDepth = clamp(input.weeklyAverages.length / 8, 0, 1);
  const volatilityPenalty = normalize(volatility, 0, 14) * 0.22;
  const confidence = clamp(0.5 + historyDepth * 0.26 + regression.r2 * 0.22 - volatilityPenalty, 0.35, 0.96);

  const factors: FactorContribution[] = [
    {
      name: 'Current average',
      impact: Number((currentAverage * 0.03).toFixed(2)),
      direction: (currentAverage >= 60 ? 'up' : 'down') as 'up' | 'down',
    },
    {
      name: 'Regression trend (weekly)',
      impact: Number((regressionTrend * 0.62).toFixed(2)),
      direction: (regressionTrend >= 0 ? 'up' : 'down') as 'up' | 'down',
    },
    {
      name: 'Weak subjects',
      impact: Number((-weakSubjects * 0.75).toFixed(2)),
      direction: (weakSubjects > 0 ? 'down' : 'up') as 'up' | 'down',
    },
    {
      name: 'Pending high-priority actions',
      impact: Number((-input.incompleteHighPriorityCount * 0.22).toFixed(2)),
      direction: (input.incompleteHighPriorityCount > 0 ? 'down' : 'up') as 'up' | 'down',
    },
  ].sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));

  const riskLevel = riskProbability >= 0.66 ? 'high' : riskProbability >= 0.33 ? 'medium' : 'low';

  const explainability = [
    `Model confidence is ${(confidence * 100).toFixed(0)}% using weighted scoring + linear regression over ${input.weeklyAverages.length} week(s).`,
    `Your risk level is ${riskLevel.toUpperCase()} (${(riskProbability * 100).toFixed(0)}%).`,
    `Top factor: ${factors[0]?.name ?? 'N/A'} (${factors[0]?.impact ?? 0}).`,
  ].join(' ');

  return {
    recommendedHoursPerWeek: Number(recommendedHoursPerWeek.toFixed(1)),
    expectedScoreImprovement: Number(expectedScoreImprovement.toFixed(2)),
    riskProbability: Number(riskProbability.toFixed(2)),
    confidence: Number(confidence.toFixed(2)),
    riskLevel,
    priority: riskProbability >= 0.66 ? Priority.HIGH : riskProbability >= 0.33 ? Priority.MEDIUM : Priority.LOW,
    factors: factors.slice(0, 3),
    explainability,
  };
}
