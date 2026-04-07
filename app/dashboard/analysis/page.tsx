// app/dashboard/analysis/page.tsx
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { Header } from '@/components/layout/header';
import { PerformanceChart } from '@/components/charts/performance-chart';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { getCategoryBg, getCategoryLabel, formatPercentage, getGradeFromPercentage } from '@/lib/utils';
import { generateSummaryStats } from '@/lib/analysis';
import { AlertTriangle, TrendingUp, CheckCircle, BarChart3, Plus } from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function AnalysisPage() {
  const { userId } = await auth();
  const user = userId ? await prisma.user.findUnique({ where: { clerkId: userId } }) : null;

  const entries = user ? await prisma.marksEntry.findMany({
    where: { userId: user.id },
    include: { recommendations: { where: { completed: false }, take: 1 } },
    orderBy: { createdAt: 'desc' },
    take: 100,
  }) : [];

  // Latest per subject
  const subjectMap = new Map<string, typeof entries[0]>();
  for (const e of entries) {
    if (!subjectMap.has(e.subject)) subjectMap.set(e.subject, e);
  }
  const latest = Array.from(subjectMap.values()).sort((a, b) => a.percentage - b.percentage);

  const stats = latest.length > 0 ? generateSummaryStats(
    latest.map(e => ({ subject: e.subject, marks: e.marks, maxMarks: e.maxMarks, percentage: e.percentage, category: e.category, recommendations: [] }))
  ) : null;

  const chartData = latest.map(e => ({
    subject: e.subject.length > 10 ? e.subject.substring(0, 10) + '…' : e.subject,
    fullSubject: e.subject,
    percentage: parseFloat(e.percentage.toFixed(1)),
    category: e.category,
    marks: e.marks,
  }));

  if (latest.length === 0) {
    return (
      <div>
        <Header title="Analysis" description="Detailed performance breakdown" />
        <div className="flex flex-col items-center justify-center py-20 p-6">
          <div className="rounded-2xl border border-dashed border-border p-12 max-w-sm text-center">
            <BarChart3 className="h-10 w-10 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-base font-semibold mb-2">No analysis yet</h2>
            <p className="text-sm text-muted-foreground mb-6">Enter your marks first to see your performance analysis.</p>
            <Link href="/dashboard/upload"><Button variant="glow" className="gap-2"><Plus className="h-4 w-4" />Enter Marks</Button></Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Header title="Analysis" description="Detailed performance breakdown across all subjects" />
      <div className="p-6 space-y-6">

        {/* Summary strip */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Overall Avg', value: formatPercentage(stats.avgPercentage), icon: TrendingUp, color: 'text-brand-500' },
              { label: 'Needs Work', value: stats.weak, icon: AlertTriangle, color: 'text-rose-500' },
              { label: 'On Track', value: stats.average, icon: BarChart3, color: 'text-amber-500' },
              { label: 'Excelling', value: stats.strong, icon: CheckCircle, color: 'text-emerald-500' },
            ].map(({ label, value, icon: Icon, color }) => (
              <Card key={label}>
                <CardContent className="p-4 flex items-center gap-3">
                  <Icon className={`h-5 w-5 shrink-0 ${color}`} />
                  <div>
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="text-lg font-bold text-foreground">{value}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Chart */}
        {chartData.length > 0 && <PerformanceChart data={chartData} />}

        {/* Subject detail table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Subject Details</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {/* Header row */}
              <div className="grid grid-cols-12 px-5 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                <span className="col-span-4">Subject</span>
                <span className="col-span-2 text-center">Score</span>
                <span className="col-span-2 text-center">Grade</span>
                <span className="col-span-2 text-center">Status</span>
                <span className="col-span-2 text-right">Progress</span>
              </div>

              {latest.map((entry, i) => (
                <div
                  key={entry.id}
                  className="grid grid-cols-12 px-5 py-4 items-center hover:bg-accent/40 transition-colors"
                >
                  <div className="col-span-4 flex items-center gap-2">
                    <span className="text-xs text-muted-foreground w-5">{i + 1}</span>
                    <span className="text-sm font-medium text-foreground">{entry.subject}</span>
                  </div>
                  <div className="col-span-2 text-center">
                    <span className="text-sm font-semibold tabular-nums">{entry.marks}/{entry.maxMarks}</span>
                    <span className="text-xs text-muted-foreground ml-1">({entry.percentage.toFixed(0)}%)</span>
                  </div>
                  <div className="col-span-2 text-center">
                    <span className="text-sm font-bold">{getGradeFromPercentage(entry.percentage)}</span>
                  </div>
                  <div className="col-span-2 flex justify-center">
                    <Badge className={`text-xs ${getCategoryBg(entry.category)}`}>
                      {getCategoryLabel(entry.category)}
                    </Badge>
                  </div>
                  <div className="col-span-2">
                    <Progress
                      value={entry.percentage}
                      className={`h-1.5 ${entry.category === 'WEAK' ? '[&>div]:bg-rose-500' : entry.category === 'AVERAGE' ? '[&>div]:bg-amber-500' : '[&>div]:bg-emerald-500'}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Exam info footer */}
        {entries[0]?.exam && (
          <p className="text-xs text-muted-foreground text-center">
            Latest exam: <span className="font-medium text-foreground">{entries[0].exam}</span>
            {entries[0].semester && <> · Semester: <span className="font-medium text-foreground">{entries[0].semester}</span></>}
          </p>
        )}
      </div>
    </div>
  );
}
