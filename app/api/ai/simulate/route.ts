import { auth } from '@clerk/nextjs/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { generateStudyPrediction } from '@/lib/ai/predictor';
import { internalError, ok, unauthorized, fail } from '@/lib/server/api-response';
import { createRequestId, trackEvent } from '@/lib/server/telemetry';

export const dynamic = 'force-dynamic';

const simulateQuery = z.object({
  extraHours: z.coerce.number().min(0).max(20).default(0),
  weeklyCompletionBoost: z.coerce.number().min(0).max(1).default(0),
});

export async function GET(request: Request) {
  const requestId = createRequestId();

  try {
    const { userId } = await auth();
    if (!userId) {
      trackEvent({ name: 'ai_simulation_unauthorized', level: 'warn', requestId });
      return unauthorized();
    }

    const params = new URL(request.url).searchParams;
    const parsedQuery = simulateQuery.safeParse({
      extraHours: params.get('extraHours') ?? 0,
      weeklyCompletionBoost: params.get('weeklyCompletionBoost') ?? 0,
    });

    if (!parsedQuery.success) {
      return fail('VALIDATION_ERROR', 'Invalid simulation query params', 400, parsedQuery.error.issues);
    }

    const { extraHours, weeklyCompletionBoost } = parsedQuery.data;

    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    if (!user) {
      return ok({
        baseline: null,
        simulated: null,
        delta: null,
        message: 'No simulation available. Add marks data first.',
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
          marksEntry: { userId: user.id },
        },
      }),
    ]);

    if (latestEntries.length === 0) {
      return ok({
        baseline: null,
        simulated: null,
        delta: null,
        message: 'No simulation available. Add marks data first.',
      });
    }

    const latestBySubject = new Map<string, (typeof latestEntries)[number]>();
    for (const entry of latestEntries) {
      if (!latestBySubject.has(entry.subject)) latestBySubject.set(entry.subject, entry);
    }

    const latestPerSubject = Array.from(latestBySubject.values());
    const subjectResults = latestPerSubject.map((entry) => ({
      subject: entry.subject,
      percentage: entry.percentage,
      category: entry.category,
    }));

    const baseline = generateStudyPrediction({
      subjectResults,
      weeklyAverages: weeklyProgress.map((entry) => entry.avgScore),
      weeklyImprovements: weeklyProgress.map((entry) => entry.improvement),
      incompleteHighPriorityCount,
    });

    const projectedCompletionReduction = Math.round(incompleteHighPriorityCount * weeklyCompletionBoost);
    const simulated = generateStudyPrediction({
      subjectResults,
      weeklyAverages: weeklyProgress.map((entry) => entry.avgScore + extraHours * 0.35),
      weeklyImprovements: weeklyProgress.map((entry) => entry.improvement + extraHours * 0.22),
      incompleteHighPriorityCount: Math.max(0, incompleteHighPriorityCount - projectedCompletionReduction),
    });

    const delta = {
      expectedScoreImprovement: Number((simulated.expectedScoreImprovement - baseline.expectedScoreImprovement).toFixed(2)),
      riskProbability: Number((simulated.riskProbability - baseline.riskProbability).toFixed(2)),
      recommendedHoursPerWeek: Number((simulated.recommendedHoursPerWeek - baseline.recommendedHoursPerWeek).toFixed(2)),
      confidence: Number((simulated.confidence - baseline.confidence).toFixed(2)),
    };

    trackEvent({
      name: 'ai_simulation_requested',
      requestId,
      userId,
      metadata: {
        extraHours,
        weeklyCompletionBoost,
        baselineRisk: baseline.riskProbability,
        simulatedRisk: simulated.riskProbability,
      },
    });

    return ok({ baseline, simulated, delta, requestId });
  } catch (error) {
    trackEvent({
      name: 'ai_simulation_failed',
      level: 'error',
      requestId,
      metadata: {
        message: error instanceof Error ? error.message : 'Unknown error',
      },
    });
    return internalError();
  }
}
