import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { generateStudyPrediction } from '@/lib/ai/predictor';
import { internalError, ok, unauthorized } from '@/lib/server/api-response';
import { createRequestId, trackEvent } from '@/lib/server/telemetry';

export const dynamic = 'force-dynamic';

export async function GET() {
  const requestId = createRequestId();
  const startedAt = Date.now();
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
      trackEvent({ name: 'predictions_unauthorized', requestId, level: 'warn' });
      return unauthorized();
    }

    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    if (!user) {
      return ok({
        requestId,
        prediction: null,
        message: 'No prediction available yet. Add marks data first.',
      });
    }

    const [latestEntries, weeklyProgress, incompleteHighPriorityCount] = await Promise.all([
      prisma.marksEntry.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 80,
      }),
      prisma.weeklyProgress.findMany({
        where: { userId: user.id },
        orderBy: { weekStart: 'asc' },
        take: 12,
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

    if (latestEntries.length === 0) {
      return ok({
        requestId,
        prediction: null,
        message: 'No prediction available yet. Add marks data first.',
      });
    }

    const bySubject = new Map<string, (typeof latestEntries)[number]>();
    for (const entry of latestEntries) {
      if (!bySubject.has(entry.subject)) {
        bySubject.set(entry.subject, entry);
      }
    }

    const latestPerSubject = Array.from(bySubject.values());

    const prediction = generateStudyPrediction({
      subjectResults: latestPerSubject.map((entry) => ({
        subject: entry.subject,
        percentage: entry.percentage,
        category: entry.category,
      })),
      weeklyAverages: weeklyProgress.map((entry) => entry.avgScore),
      weeklyImprovements: weeklyProgress.map((entry) => entry.improvement),
      incompleteHighPriorityCount,
    });

    const currentAverage = latestPerSubject.reduce((sum, entry) => sum + entry.percentage, 0) / latestPerSubject.length;

    const pendingPrediction = await predictionHistory.findFirst({
      where: {
        userId: user.id,
        actualAverage: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (pendingPrediction) {
      const absoluteError = Math.abs(pendingPrediction.predictedAverage - currentAverage);
      await predictionHistory.update({
        where: { id: pendingPrediction.id },
        data: {
          actualAverage: Number(currentAverage.toFixed(2)),
          realizedImprovement: Number((currentAverage - pendingPrediction.predictedAverage).toFixed(2)),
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

    const history = await predictionHistory.findMany({
      where: {
        userId: user.id,
        absoluteError: { not: null },
      },
      orderBy: { createdAt: 'desc' },
      take: 12,
    });

    const meanAbsoluteError = history.length > 0
      ? history.reduce((sum: number, row: { absoluteError: number | null }) => sum + (row.absoluteError ?? 0), 0) / history.length
      : null;

    trackEvent({
      name: 'predictions_loaded',
      requestId,
      userId,
      metadata: {
        subjectCount: latestPerSubject.length,
        weeklySamples: weeklyProgress.length,
        processingMs: Date.now() - startedAt,
        reliabilitySamples: history.length,
      },
    });

    return ok({
      requestId,
      prediction,
      reliability: {
        historySamples: history.length,
        meanAbsoluteError: meanAbsoluteError !== null ? Number(meanAbsoluteError.toFixed(2)) : null,
      },
      processingMs: Date.now() - startedAt,
    });
  } catch (error) {
    trackEvent({
      name: 'predictions_failed',
      requestId,
      level: 'error',
      metadata: {
        message: error instanceof Error ? error.message : 'Unknown error',
      },
    });
    return internalError();
  }
}
