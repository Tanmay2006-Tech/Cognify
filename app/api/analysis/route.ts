// app/api/analysis/route.ts
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { generateSummaryStats, generateStudyPlan } from '@/lib/analysis';
import { generateStudyPrediction } from '@/lib/ai/predictor';
import { generateSmartInsights } from '@/lib/insights';
import { generateWeeklyTimeBlocks } from '@/lib/planner';
import { internalError, ok, unauthorized } from '@/lib/server/api-response';
import { createRequestId, trackEvent } from '@/lib/server/telemetry';

export const dynamic = 'force-dynamic';

export async function GET() {
  const requestId = createRequestId();
  const predictionHistory = (prisma as unknown as {
    predictionHistory: {
      findFirst: (...args: any[]) => Promise<any>;
      update: (...args: any[]) => Promise<any>;
      create: (...args: any[]) => Promise<any>;
      findMany: (...args: any[]) => Promise<Array<{ absoluteError: number | null }>>;
    };
  }).predictionHistory;

  try {
    const { userId } = await auth();
    if (!userId) {
      trackEvent({ name: 'analysis_unauthorized', requestId, level: 'warn' });
      return unauthorized();
    }

    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    if (!user) {
      trackEvent({ name: 'analysis_empty_user', requestId, userId });
      return ok({
        requestId,
        summary: null,
        studyPlan: [],
        recentEntries: [],
        weeklyProgress: [],
        subjectTrends: [],
      });
    }

    // Latest entries per subject (most recent exam)
    const [latestEntries, weeklyProgress, subjectTrends, incompleteHighPriorityCount] = await Promise.all([
      prisma.marksEntry.findMany({
        where: { userId: user.id },
        include: { recommendations: true },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.weeklyProgress.findMany({
        where: { userId: user.id },
        orderBy: { weekStart: 'asc' },
        take: 12,
      }),
      prisma.marksEntry.groupBy({
        by: ['subject', 'category'],
        where: { userId: user.id },
        _avg: { percentage: true },
        _count: true,
      }),
      prisma.recommendation.count({
        where: {
          completed: false,
          priority: 'HIGH',
          marksEntry: {
            userId: user.id,
          },
        },
      }),
    ]);

    // Get unique subjects with latest score
    const subjectMap = new Map<string, typeof latestEntries[0]>();
    for (const entry of latestEntries) {
      if (!subjectMap.has(entry.subject)) {
        subjectMap.set(entry.subject, entry);
      }
    }
    const latestPerSubject = Array.from(subjectMap.values());

    // Generate summary & study plan
    const analysisResults = latestPerSubject.map(e => ({
      subject: e.subject,
      marks: e.marks,
      maxMarks: e.maxMarks,
      percentage: e.percentage,
      category: e.category,
      recommendations: [],
    }));

    const summary = generateSummaryStats(analysisResults);
    const studyPlan = generateStudyPlan(analysisResults);
    const plannerBlocks = generateWeeklyTimeBlocks(studyPlan);

    const smartInsights = generateSmartInsights(
      weeklyProgress.map((entry) => ({ avgScore: entry.avgScore, weekStart: entry.weekStart })),
      latestEntries.map((entry) => ({
        subject: entry.subject,
        percentage: entry.percentage,
        createdAt: entry.createdAt,
      }))
    );

    const prediction = generateStudyPrediction({
      subjectResults: analysisResults.map((result) => ({
        subject: result.subject,
        percentage: result.percentage,
        category: result.category,
      })),
      weeklyAverages: weeklyProgress.map((entry) => entry.avgScore),
      weeklyImprovements: weeklyProgress.map((entry) => entry.improvement),
      incompleteHighPriorityCount,
    });

    const currentAverage = analysisResults.length > 0
      ? analysisResults.reduce((sum, entry) => sum + entry.percentage, 0) / analysisResults.length
      : 0;

    const previousPrediction = await predictionHistory.findFirst({
      where: {
        userId: user.id,
        actualAverage: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (previousPrediction) {
      const absoluteError = Math.abs(previousPrediction.predictedAverage - currentAverage);
      const realizedImprovement = currentAverage - previousPrediction.predictedAverage;

      await predictionHistory.update({
        where: { id: previousPrediction.id },
        data: {
          actualAverage: Number(currentAverage.toFixed(2)),
          realizedImprovement: Number(realizedImprovement.toFixed(2)),
          absoluteError: Number(absoluteError.toFixed(2)),
        },
      });
    }

    await predictionHistory.create({
      data: {
        userId: user.id,
        predictedAverage: Number((currentAverage + prediction.expectedScoreImprovement).toFixed(2)),
        expectedImprovement: Number(prediction.expectedScoreImprovement.toFixed(2)),
        riskProbability: Number(prediction.riskProbability.toFixed(2)),
        confidence: Number(prediction.confidence.toFixed(2)),
      },
    });

    const recentHistory = await predictionHistory.findMany({
      where: {
        userId: user.id,
        absoluteError: { not: null },
      },
      orderBy: { createdAt: 'desc' },
      take: 12,
    });

    const meanAbsoluteError = recentHistory.length > 0
      ? recentHistory.reduce((sum: number, row: { absoluteError: number | null }) => sum + (row.absoluteError ?? 0), 0) / recentHistory.length
      : null;

    trackEvent({
      name: 'analysis_loaded',
      requestId,
      userId,
      metadata: {
        subjectCount: latestPerSubject.length,
        weeklySamples: weeklyProgress.length,
        predictionHistorySamples: recentHistory.length,
      },
    });

    return ok({
      requestId,
      summary,
      studyPlan,
      plannerBlocks,
      prediction,
      smartInsights,
      predictionReliability: {
        historySamples: recentHistory.length,
        meanAbsoluteError: meanAbsoluteError !== null ? Number(meanAbsoluteError.toFixed(2)) : null,
      },
      recentEntries: latestPerSubject.slice(0, 10),
      weeklyProgress: weeklyProgress.map(wp => ({
        week: wp.weekStart.toISOString().split('T')[0],
        average: wp.avgScore,
        improvement: wp.improvement,
      })),
      subjectTrends: subjectTrends.map(st => ({
        subject: st.subject,
        category: st.category,
        avgPercentage: st._avg.percentage || 0,
        count: st._count,
      })),
      chartData: latestPerSubject.map(e => ({
        subject: e.subject.length > 12 ? e.subject.substring(0, 12) + '…' : e.subject,
        fullSubject: e.subject,
        marks: e.marks,
        percentage: parseFloat(e.percentage.toFixed(1)),
        category: e.category,
        maxMarks: e.maxMarks,
      })),
    });
  } catch (error) {
    trackEvent({
      name: 'analysis_failed',
      requestId,
      level: 'error',
      metadata: {
        message: error instanceof Error ? error.message : 'Unknown error',
      },
    });
    return internalError();
  }
}
