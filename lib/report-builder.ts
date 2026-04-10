import { prisma } from '@/lib/prisma';

export interface PerformanceReportPayload {
  generatedAt: string;
  student: {
    name: string | null;
    email: string;
  };
  metrics: {
    overallAverage: number;
    trackedSubjects: number;
    weeklyDataPoints: number;
    recommendationsTotal: number;
    recommendationsCompleted: number;
    recommendationCompletionRate: number;
  };
  subjectPerformance: Array<{
    subject: string;
    percentage: number;
    category: string;
    marks: number;
    maxMarks: number;
    lastUpdated: string;
  }>;
  weeklyTrend: Array<{
    weekStart: string;
    weekEnd: string;
    average: number;
    improvement: number;
  }>;
  insights: {
    strongestSubject: string | null;
    weakestSubject: string | null;
    trendDirection: 'up' | 'flat' | 'down';
    trendDelta: number;
    openRecommendations: number;
  };
}

export async function buildPerformanceReportByUserId(userId: string): Promise<PerformanceReportPayload> {
  const [user, entries, weekly, recommendations] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true },
    }),
    prisma.marksEntry.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 120,
    }),
    prisma.weeklyProgress.findMany({
      where: { userId },
      orderBy: { weekStart: 'asc' },
      take: 12,
    }),
    prisma.recommendation.findMany({
      where: { marksEntry: { userId } },
      orderBy: { createdAt: 'desc' },
      take: 60,
    }),
  ]);

  const subjectMap = new Map<string, (typeof entries)[number]>();
  for (const entry of entries) {
    if (!subjectMap.has(entry.subject)) subjectMap.set(entry.subject, entry);
  }
  const latestEntries = Array.from(subjectMap.values());

  const overallAverage = latestEntries.length
    ? latestEntries.reduce((sum, entry) => sum + entry.percentage, 0) / latestEntries.length
    : 0;

  const completedRecommendations = recommendations.filter((rec) => rec.completed).length;
  const completionRate = recommendations.length
    ? (completedRecommendations / recommendations.length) * 100
    : 0;

  const sortedByPercentage = latestEntries.slice().sort((a, b) => b.percentage - a.percentage);
  const strongest = sortedByPercentage[0] ?? null;
  const weakest = sortedByPercentage[sortedByPercentage.length - 1] ?? null;

  const trendDelta = weekly.length >= 2
    ? weekly[weekly.length - 1].avgScore - weekly[0].avgScore
    : 0;
  const trendDirection: 'up' | 'flat' | 'down' = trendDelta > 0.5 ? 'up' : trendDelta < -0.5 ? 'down' : 'flat';

  return {
    generatedAt: new Date().toISOString(),
    student: {
      name: user?.name ?? null,
      email: user?.email ?? '',
    },
    metrics: {
      overallAverage: Number(overallAverage.toFixed(2)),
      trackedSubjects: latestEntries.length,
      weeklyDataPoints: weekly.length,
      recommendationsTotal: recommendations.length,
      recommendationsCompleted: completedRecommendations,
      recommendationCompletionRate: Number(completionRate.toFixed(2)),
    },
    subjectPerformance: latestEntries.map((entry) => ({
      subject: entry.subject,
      percentage: Number(entry.percentage.toFixed(2)),
      category: entry.category,
      marks: entry.marks,
      maxMarks: entry.maxMarks,
      lastUpdated: entry.updatedAt.toISOString(),
    })),
    weeklyTrend: weekly.map((item) => ({
      weekStart: item.weekStart.toISOString(),
      weekEnd: item.weekEnd.toISOString(),
      average: Number(item.avgScore.toFixed(2)),
      improvement: Number(item.improvement.toFixed(2)),
    })),
    insights: {
      strongestSubject: strongest?.subject ?? null,
      weakestSubject: weakest?.subject ?? null,
      trendDirection,
      trendDelta: Number(trendDelta.toFixed(2)),
      openRecommendations: Math.max(0, recommendations.length - completedRecommendations),
    },
  };
}