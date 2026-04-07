// app/dashboard/page.tsx
import { auth } from '@clerk/nextjs/server';
import { currentUser } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { Header } from '@/components/layout/header';
import { StatsCard } from '@/components/dashboard/stats-card';
import { PerformanceChart } from '@/components/charts/performance-chart';
import { WeeklyChart } from '@/components/charts/weekly-chart';
import { RecommendationCard } from '@/components/dashboard/recommendation-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { generateSummaryStats } from '@/lib/analysis';
import { getCategoryBg, getCategoryLabel, formatPercentage } from '@/lib/utils';
import { Category } from '@prisma/client';
import {
  BarChart3, BookOpen, AlertTriangle, TrendingUp,
  ArrowRight, Plus, Sparkles
} from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const { userId } = await auth();
  const clerkUser = await currentUser();

  // Sync user to DB
  let user = userId ? await prisma.user.findUnique({ where: { clerkId: userId } }) : null;
  if (userId && !user && clerkUser) {
    user = await prisma.user.upsert({
      where: { clerkId: userId },
      update: {},
      create: {
        clerkId: userId,
        email: clerkUser.emailAddresses[0]?.emailAddress || '',
        name: `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || null,
        imageUrl: clerkUser.imageUrl || null,
      },
    });
  }

  // Fetch data
  const [allEntries, weeklyProgress, topRecs] = await Promise.all([
    user ? prisma.marksEntry.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }) : [],
    user ? prisma.weeklyProgress.findMany({
      where: { userId: user.id },
      orderBy: { weekStart: 'asc' },
      take: 8,
    }) : [],
    user ? prisma.recommendation.findMany({
      where: {
        marksEntry: { userId: user.id },
        completed: false,
        priority: 'HIGH',
      },
      include: { marksEntry: { select: { subject: true, category: true } } },
      take: 4,
      orderBy: { createdAt: 'desc' },
    }) : [],
  ]);

  // Latest per subject
  const subjectMap = new Map<string, typeof allEntries[0]>();
  for (const e of allEntries) {
    if (!subjectMap.has(e.subject)) subjectMap.set(e.subject, e);
  }
  const latestEntries = Array.from(subjectMap.values());

  const analysisResults = latestEntries.map(e => ({
    subject: e.subject,
    marks: e.marks,
    maxMarks: e.maxMarks,
    percentage: e.percentage,
    category: e.category,
    recommendations: [],
  }));

  const stats = latestEntries.length > 0 ? generateSummaryStats(analysisResults) : null;

  const chartData = latestEntries.map(e => ({
    subject: e.subject.length > 10 ? e.subject.substring(0, 10) + '…' : e.subject,
    fullSubject: e.subject,
    percentage: parseFloat(e.percentage.toFixed(1)),
    category: e.category,
    marks: e.marks,
  }));

  const weeklyData = weeklyProgress.map(wp => ({
    week: wp.weekStart.toISOString().split('T')[0],
    average: wp.avgScore,
  }));

  const firstName = clerkUser?.firstName || 'Student';

  return (
    <div>
      <Header
        title={`Good ${getTimeOfDay()}, ${firstName} 👋`}
        description="Here's your study performance overview"
      />

      <div className="p-6 space-y-6">
        {/* Empty state */}
        {latestEntries.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="rounded-2xl border border-dashed border-border p-12 max-w-sm">
              <div className="rounded-xl bg-brand-500/10 p-4 w-fit mx-auto mb-5">
                <BarChart3 className="h-8 w-8 text-brand-500" />
              </div>
              <h2 className="text-lg font-semibold text-foreground mb-2">No data yet</h2>
              <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
                Start by entering your marks to get personalized study recommendations and track your progress.
              </p>
              <Link href="/dashboard/upload">
                <Button variant="glow" className="gap-2">
                  <Plus className="h-4 w-4" /> Enter Your Marks
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        {stats && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatsCard
                title="Overall Average"
                value={formatPercentage(stats.avgPercentage)}
                subtitle="Across all subjects"
                icon={TrendingUp}
                color="brand"
                delay={0}
              />
              <StatsCard
                title="Needs Attention"
                value={stats.weak}
                subtitle={`${stats.weak} subject${stats.weak !== 1 ? 's' : ''} below 50%`}
                icon={AlertTriangle}
                color="weak"
                delay={0.05}
              />
              <StatsCard
                title="On Track"
                value={stats.average}
                subtitle="Subjects 50–75%"
                icon={BookOpen}
                color="average"
                delay={0.1}
              />
              <StatsCard
                title="Strong Subjects"
                value={stats.strong}
                subtitle="Subjects above 75%"
                icon={Sparkles}
                color="strong"
                delay={0.15}
              />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
              <div className="lg:col-span-3">
                <PerformanceChart data={chartData} />
              </div>
              <div className="lg:col-span-2">
                {weeklyData.length > 0 ? (
                  <WeeklyChart data={weeklyData} />
                ) : (
                  <Card className="h-full flex flex-col">
                    <CardHeader>
                      <CardTitle className="text-base">Weekly Progress</CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 flex items-center justify-center">
                      <p className="text-sm text-muted-foreground text-center">
                        Progress chart will appear after multiple entries
                      </p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>

            {/* Subject breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Subject list */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle className="text-base">Subject Breakdown</CardTitle>
                  <Link href="/dashboard/analysis">
                    <Button variant="ghost" size="sm" className="gap-1 text-xs">
                      View all <ArrowRight className="h-3 w-3" />
                    </Button>
                  </Link>
                </CardHeader>
                <CardContent className="space-y-3">
                  {latestEntries.slice(0, 6).map(entry => (
                    <div key={entry.id} className="flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-foreground truncate">{entry.subject}</span>
                          <span className="text-sm font-semibold tabular-nums ml-2">{entry.percentage.toFixed(0)}%</span>
                        </div>
                        <Progress
                          value={entry.percentage}
                          className={`h-1.5 ${entry.category === 'WEAK' ? '[&>div]:bg-rose-500' : entry.category === 'AVERAGE' ? '[&>div]:bg-amber-500' : '[&>div]:bg-emerald-500'}`}
                        />
                      </div>
                      <Badge
                        className={`text-xs shrink-0 ${getCategoryBg(entry.category)}`}
                      >
                        {getCategoryLabel(entry.category)}
                      </Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Top recommendations */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle className="text-base">Priority Actions</CardTitle>
                  <Link href="/dashboard/recommendations">
                    <Button variant="ghost" size="sm" className="gap-1 text-xs">
                      View all <ArrowRight className="h-3 w-3" />
                    </Button>
                  </Link>
                </CardHeader>
                <CardContent className="space-y-2">
                  {topRecs.length === 0 ? (
                    <div className="py-8 text-center text-sm text-muted-foreground">
                      No pending high-priority tasks 🎉
                    </div>
                  ) : (
                    topRecs.map(rec => (
                      <div key={rec.id} className="flex items-start gap-3 rounded-lg border border-border p-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{rec.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">{rec.marksEntry.subject}</p>
                        </div>
                        <Badge className={`text-xs shrink-0 ${getCategoryBg(rec.marksEntry.category)}`}>
                          {rec.marksEntry.category}
                        </Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function getTimeOfDay(): string {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
