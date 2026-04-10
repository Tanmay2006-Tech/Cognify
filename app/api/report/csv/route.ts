import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { buildPerformanceReportByUserId } from '@/lib/report-builder';
import { unauthorized, fail, internalError } from '@/lib/server/api-response';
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

    const header = ['subject', 'percentage', 'category', 'marks', 'maxMarks', 'lastUpdated'];
    const rows = report.subjectPerformance.map((row) => [
      escapeCsv(row.subject),
      row.percentage.toFixed(2),
      row.category,
      row.marks.toString(),
      row.maxMarks.toString(),
      row.lastUpdated,
    ]);

    const csv = [header.join(','), ...rows.map((row) => row.join(','))].join('\n');

    trackEvent({
      name: 'report_csv_generated',
      requestId,
      userId: user.id,
      metadata: {
        rows: rows.length,
      },
    });

    const fileName = `cognify-report-${new Date().toISOString().split('T')[0]}.csv`;
    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    trackEvent({
      name: 'report_csv_generation_error',
      requestId,
      level: 'error',
      metadata: {
        message: error instanceof Error ? error.message : 'unknown_error',
      },
    });

    return internalError('Unable to generate CSV report');
  }
}

function escapeCsv(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}