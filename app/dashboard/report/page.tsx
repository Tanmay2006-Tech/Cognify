import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { buildPerformanceReportByUserId } from '@/lib/report-builder';
import { Header } from '@/components/layout/header';
import { ReportHub } from '@/components/dashboard/report-hub';
import { Card, CardContent } from '@/components/ui/card';

export const dynamic = 'force-dynamic';

export default async function ReportPage() {
  const { userId } = await auth();
  const user = userId ? await prisma.user.findUnique({ where: { clerkId: userId } }) : null;

  const initialReport = user
    ? await buildPerformanceReportByUserId(user.id)
    : null;

  return (
    <div>
      <Header title="Report Center" description="Export and present your academic performance in one place" />
      <div className="p-6 space-y-4">
        <ReportHub initialReport={initialReport} />

        <Card>
          <CardContent className="p-4 text-sm text-muted-foreground leading-relaxed">
            Export reports in JSON for analytics workflows or in PDF for advisors, interviews,
            and polished portfolio demos.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
