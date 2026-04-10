import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { buildPerformanceReportByUserId } from '@/lib/report-builder';
import { ok, unauthorized, fail, internalError } from '@/lib/server/api-response';
import { createRequestId, trackEvent } from '@/lib/server/telemetry';

export const dynamic = 'force-dynamic';

export async function GET() {
  const requestId = createRequestId();

  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) return unauthorized();

    const user = await prisma.user.findUnique({ where: { clerkId } });
    if (!user) return fail('NOT_FOUND', 'User not found', 404);

    const report = await buildPerformanceReportByUserId(user.id);

    trackEvent({
      name: 'report_generated',
      requestId,
      userId: user.id,
      metadata: {
        subjects: report.subjectPerformance.length,
        recommendations: report.metrics.recommendationsTotal,
      },
    });

    return ok(report);
  } catch (error) {
    trackEvent({
      name: 'report_generation_error',
      level: 'error',
      requestId,
      metadata: {
        message: error instanceof Error ? error.message : 'unknown_error',
      },
    });

    return internalError('Unable to build report');
  }
}