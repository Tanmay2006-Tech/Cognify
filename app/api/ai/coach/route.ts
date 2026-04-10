import { auth } from '@clerk/nextjs/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { generateStudyPrediction } from '@/lib/ai/predictor';
import { generateWeeklyTimeBlocks } from '@/lib/planner';
import { generateSmartInsights } from '@/lib/insights';
import { generateStudyPlan } from '@/lib/analysis';
import { ok, unauthorized, fail, internalError } from '@/lib/server/api-response';
import { createRequestId, trackEvent } from '@/lib/server/telemetry';

const payloadSchema = z.object({
  message: z.string().trim().min(2).max(500),
});

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const requestId = createRequestId();

  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) {
      trackEvent({
        name: 'ai_coach_unauthorized',
        level: 'warn',
        requestId,
      });
      return unauthorized();
    }

    const parsed = payloadSchema.safeParse(await request.json());
    if (!parsed.success) {
      return fail('VALIDATION_ERROR', 'Invalid message payload', 400, parsed.error.flatten());
    }

    const user = await prisma.user.findUnique({ where: { clerkId } });
    if (!user) {
      return fail('NOT_FOUND', 'User not found', 404);
    }

    const [entries, weeklyProgress, pendingHighPriority, nextRecommendation] = await Promise.all([
      prisma.marksEntry.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 80,
      }),
      prisma.weeklyProgress.findMany({
        where: { userId: user.id },
        orderBy: { weekStart: 'asc' },
        take: 10,
      }),
      prisma.recommendation.count({
        where: {
          marksEntry: { userId: user.id },
          completed: false,
          priority: 'HIGH',
        },
      }),
      prisma.recommendation.findFirst({
        where: {
          marksEntry: { userId: user.id },
          completed: false,
        },
        include: { marksEntry: { select: { subject: true } } },
        orderBy: [
          { priority: 'asc' },
          { createdAt: 'desc' },
        ],
      }),
    ]);

    const subjectMap = new Map<string, typeof entries[number]>();
    for (const entry of entries) {
      if (!subjectMap.has(entry.subject)) {
        subjectMap.set(entry.subject, entry);
      }
    }

    const latestEntries = Array.from(subjectMap.values());
    if (latestEntries.length === 0) {
      return ok({
        reply:
          'I do not have enough marks data yet. Upload your latest subject scores first, and I will build a personalized recovery and growth plan.',
        chips: ['How should I start?', 'What should I upload first?', 'Create a first-week study plan'],
      });
    }

    const prediction = generateStudyPrediction({
      subjectResults: latestEntries.map((entry) => ({
        subject: entry.subject,
        percentage: entry.percentage,
        category: entry.category,
      })),
      weeklyAverages: weeklyProgress.map((item) => item.avgScore),
      weeklyImprovements: weeklyProgress.map((item) => item.improvement),
      incompleteHighPriorityCount: pendingHighPriority,
    });

    const weakest = latestEntries.reduce((low, current) =>
      current.percentage < low.percentage ? current : low
    );

    const average = latestEntries.reduce((sum, entry) => sum + entry.percentage, 0) / latestEntries.length;
    const message = parsed.data.message.toLowerCase();

    const smartInsights = generateSmartInsights(
      weeklyProgress.map((entry) => ({ avgScore: entry.avgScore, weekStart: entry.weekStart })),
      entries.map((entry) => ({
        subject: entry.subject,
        percentage: entry.percentage,
        createdAt: entry.createdAt,
      }))
    );

    const studyPlan = generateStudyPlan(
      latestEntries.map((entry) => ({
        subject: entry.subject,
        marks: entry.marks,
        maxMarks: entry.maxMarks,
        percentage: entry.percentage,
        category: entry.category,
        recommendations: [],
      }))
    );
    const weeklyBlocks = generateWeeklyTimeBlocks(studyPlan).slice(0, 3);

    let reply = '';
    if (/what should i study today|study today|today study/.test(message)) {
      const todayBlock = weeklyBlocks[0];
      reply = todayBlock
        ? `Today focus: ${todayBlock.subject} from ${todayBlock.startTime} to ${todayBlock.endTime} (${todayBlock.intensity} session). Then complete one high-priority recommendation.`
        : 'Today focus: work on your weakest subject for one 60-minute deep session, then revise mistakes for 20 minutes.';
    } else if (/am i improving|improving\?|progress check/.test(message)) {
      reply = `You are ${smartInsights.trendDelta >= 0 ? 'improving' : 'slipping'} by ${smartInsights.trendDelta >= 0 ? '+' : ''}${smartInsights.trendDelta.toFixed(1)} points week-over-week (${smartInsights.improvementPercent >= 0 ? '+' : ''}${smartInsights.improvementPercent.toFixed(1)}%). ${smartInsights.topImprovingSubject ? `${smartInsights.topImprovingSubject} is improving fastest.` : ''}`;
    } else if (/(plan|schedule|routine|timetable)/.test(message)) {
      reply = `Here is a high-impact plan for this week: spend ${prediction.recommendedHoursPerWeek} focused hours, run 2 deep-work blocks on ${weakest.subject}, and close ${Math.min(2, pendingHighPriority)} high-priority tasks by Thursday. Your current risk is ${(prediction.riskProbability * 100).toFixed(0)}%, so consistency matters more than intensity.`;
    } else if (/(weak|improve|low|struggling|stuck)/.test(message)) {
      reply = `${weakest.subject} is your biggest leverage point at ${weakest.percentage.toFixed(1)}%. If you raise it by 10 points through fundamentals and daily practice, your overall average should move from ${average.toFixed(1)}% to roughly ${(average + 3.5).toFixed(1)}%. Start with concept revision, then timed practice.`;
    } else if (/(risk|fail|drop|confidence|forecast|prediction)/.test(message)) {
      reply = `Forecast update: risk ${(prediction.riskProbability * 100).toFixed(0)}%, confidence ${(prediction.confidence * 100).toFixed(0)}%, expected gain +${prediction.expectedScoreImprovement.toFixed(1)} points. Biggest negative driver is unresolved high-priority work (${pendingHighPriority} open).`;
    } else if (/(motivat|burnout|focus|discipline)/.test(message)) {
      reply = `Use a 3-step momentum loop for the next 7 days: 1) 25-minute focus sprint on ${weakest.subject}, 2) 5-minute recap note, 3) one quick win task from recommendations. Small wins compound into lower risk and better confidence.`;
    } else {
      reply = `You are currently averaging ${average.toFixed(1)}% across ${latestEntries.length} subjects. Prioritize ${weakest.subject}, target ${prediction.recommendedHoursPerWeek} hours this week, and complete the next action: ${nextRecommendation?.title ?? 'review your weakest chapter today'}.`;
    }

    const chips = [
      'What should I study today?',
      'Am I improving?',
      'Build my weekly plan',
      `How to improve ${weakest.subject}?`,
      'Show my risk drivers',
    ];

    trackEvent({
      name: 'ai_coach_reply_generated',
      requestId,
      userId: user.id,
      metadata: {
        pendingHighPriority,
        weakestSubject: weakest.subject,
        average,
      },
    });

    return ok({ reply, chips });
  } catch (error) {
    trackEvent({
      name: 'ai_coach_error',
      level: 'error',
      requestId,
      metadata: {
        message: error instanceof Error ? error.message : 'unknown_error',
      },
    });

    return internalError('Unable to generate coaching response');
  }
}