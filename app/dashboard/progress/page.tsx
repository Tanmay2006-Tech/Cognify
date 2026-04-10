// app/dashboard/progress/page.tsx
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { Header } from '@/components/layout/header';
import { WeeklyChart } from '@/components/charts/weekly-chart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TrendingUp, TrendingDown, Minus, Calendar, Plus } from 'lucide-react';
import Link from 'next/link';
import { formatPercentage } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function ProgressPage() {
  const { userId } = await auth();
  const user = userId ? await prisma.user.findUnique({ where: { clerkId: userId } }) : null;

  const [weeklyProgress, allEntries] = await Promise.all([
    user ? prisma.weeklyProgress.findMany({
      where: { userId: user.id },
      orderBy: { weekStart: 'asc' },
      take: 12,
    }) : [],
    user ? prisma.marksEntry.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'asc' },
      select: { subject: true, percentage: true, category: true, createdAt: true },
    }) : [],
  ]);

  const weeklyData = weeklyProgress.map(wp => ({
    week: wp.weekStart.toISOString().split('T')[0],
    average: parseFloat(wp.avgScore.toFixed(1)),
  }));

  // Calculate improvement
  const improvement = weeklyData.length >= 2
    ? weeklyData[weeklyData.length - 1].average - weeklyData[weeklyData.length - 2].average
    : 0;

  // Subject trends: group by subject, sorted by time
  const subjectTrends = allEntries.reduce((acc, entry) => {
    if (!acc[entry.subject]) acc[entry.subject] = [];
    acc[entry.subject].push(entry);
    return acc;
  }, {} as Record<string, Array<(typeof allEntries)[number]>>);

  const hasData = weeklyData.length > 0 || allEntries.length > 0;

  if (!hasData) {
    return (
      <div>
        <Header title="Progress" description="Track your improvement over time" />
        <div className="flex flex-col items-center justify-center py-20 p-6">
          <div className="rounded-2xl border border-dashed border-border p-12 max-w-sm text-center">
            <TrendingUp className="h-10 w-10 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-base font-semibold mb-2">No progress data yet</h2>
            <p className="text-sm text-muted-foreground mb-6">Enter marks over multiple sessions to see your improvement trends.</p>
            <Link href="/dashboard/upload"><Button variant="glow" className="gap-2"><Plus className="h-4 w-4" />Enter Marks</Button></Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Header title="Progress" description="Track your improvement over time" />
      <div className="p-6 space-y-6">

        {/* Trend strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground mb-1">Latest Average</p>
              <p className="text-2xl font-bold">
                {weeklyData.length > 0 ? formatPercentage(weeklyData[weeklyData.length - 1].average) : '—'}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground mb-1">Week-over-Week</p>
              <div className="flex items-center gap-1.5">
                {improvement > 0 ? (
                  <>
                    <TrendingUp className="h-5 w-5 text-emerald-500" />
                    <p className="text-2xl font-bold text-emerald-500">+{improvement.toFixed(1)}%</p>
                  </>
                ) : improvement < 0 ? (
                  <>
                    <TrendingDown className="h-5 w-5 text-rose-500" />
                    <p className="text-2xl font-bold text-rose-500">{improvement.toFixed(1)}%</p>
                  </>
                ) : (
                  <>
                    <Minus className="h-5 w-5 text-muted-foreground" />
                    <p className="text-2xl font-bold text-muted-foreground">—</p>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground mb-1">Sessions Recorded</p>
              <p className="text-2xl font-bold">{weeklyData.length}</p>
            </CardContent>
          </Card>
        </div>

        {/* Weekly chart */}
        {weeklyData.length > 0 && <WeeklyChart data={weeklyData} />}

        {/* Subject trends table */}
        {Object.keys(subjectTrends).length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Subject History</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                <div className="grid grid-cols-12 px-5 py-3 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  <span className="col-span-4">Subject</span>
                  <span className="col-span-2 text-center">Sessions</span>
                  <span className="col-span-3 text-center">Latest Score</span>
                  <span className="col-span-3 text-center">Trend</span>
                </div>
                {Object.entries(subjectTrends).map(([subject, entries]) => {
                  const latest = entries[entries.length - 1];
                  const prev = entries.length > 1 ? entries[entries.length - 2] : null;
                  const trend = prev ? latest.percentage - prev.percentage : 0;
                  return (
                    <div key={subject} className="grid grid-cols-12 px-5 py-3.5 items-center hover:bg-accent/40 transition-colors">
                      <span className="col-span-4 text-sm font-medium">{subject}</span>
                      <span className="col-span-2 text-center text-sm text-muted-foreground">{entries.length}</span>
                      <span className="col-span-3 text-center text-sm font-semibold">{formatPercentage(latest.percentage)}</span>
                      <div className="col-span-3 flex justify-center">
                        {trend > 0 ? (
                          <span className="flex items-center gap-1 text-xs text-emerald-500">
                            <TrendingUp className="h-3 w-3" /> +{trend.toFixed(1)}%
                          </span>
                        ) : trend < 0 ? (
                          <span className="flex items-center gap-1 text-xs text-rose-500">
                            <TrendingDown className="h-3 w-3" /> {trend.toFixed(1)}%
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">New</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
