import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { generateStudyPlan } from '@/lib/analysis';
import { generateWeeklyTimeBlocks } from '@/lib/planner';
import { ok, unauthorized, fail, internalError } from '@/lib/server/api-response';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) return unauthorized();

    const user = await prisma.user.findUnique({ where: { clerkId } });
    if (!user) return fail('NOT_FOUND', 'User not found', 404);

    const entries = await prisma.marksEntry.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const bySubject = new Map<string, (typeof entries)[number]>();
    for (const entry of entries) {
      if (!bySubject.has(entry.subject)) bySubject.set(entry.subject, entry);
    }

    const latest = Array.from(bySubject.values());
    if (latest.length === 0) return ok({ blocks: [] });

    const studyPlan = generateStudyPlan(
      latest.map((entry) => ({
        subject: entry.subject,
        marks: entry.marks,
        maxMarks: entry.maxMarks,
        percentage: entry.percentage,
        category: entry.category,
        recommendations: [],
      }))
    );

    const blocks = generateWeeklyTimeBlocks(studyPlan);
    return ok({ blocks });
  } catch {
    return internalError('Unable to generate planner blocks');
  }
}