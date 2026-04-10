// app/dashboard/page.tsx
import { auth } from '@clerk/nextjs/server';
import { currentUser } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { Header } from '@/components/layout/header';
import { StatsCard } from '@/components/dashboard/stats-card';
import { PerformanceChart } from '@/components/charts/performance-chart';
import { WeeklyChart } from '@/components/charts/weekly-chart';
import { RecommendationCard } from '@/components/dashboard/recommendation-card';
import { WhatIfSimulator } from '@/components/dashboard/what-if-simulator';
import { AiCoach } from '@/components/dashboard/ai-coach';
import { FocusMode } from '@/components/dashboard/focus-mode';
import { GamificationPanel } from '@/components/dashboard/gamification-panel';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { generateSummaryStats } from '@/lib/analysis';
import { generateStudyPrediction } from '@/lib/ai/predictor';
import { generateGamificationStats } from '@/lib/gamification';
import { generateSmartInsights } from '@/lib/insights';
import { getCategoryBg, getCategoryLabel, formatPercentage } from '@/lib/utils';
import {
  BarChart3, BookOpen, AlertTriangle, TrendingUp,
  ArrowRight, Plus, BrainCircuit, TrendingDown, FileSpreadsheet, Signal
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
  const [allEntries, weeklyProgress, topRecs, highPriorityOpenCount, totalRecCount, completedRecCount] = await Promise.all([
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
    user ? prisma.recommendation.count({
      where: {
        marksEntry: { userId: user.id },
        completed: false,
        priority: 'HIGH',
      },
    }) : 0,
    user ? prisma.recommendation.count({
      where: {
        marksEntry: { userId: user.id },
      },
    }) : 0,
    user ? prisma.recommendation.count({
      where: {
        marksEntry: { userId: user.id },
        completed: true,
      },
    }) : 0,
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
  const prediction = latestEntries.length > 0
    ? generateStudyPrediction({
      subjectResults: analysisResults.map((entry) => ({
        subject: entry.subject,
        percentage: entry.percentage,
        category: entry.category,
      })),
      weeklyAverages: weeklyProgress.map((entry) => entry.avgScore),
      weeklyImprovements: weeklyProgress.map((entry) => entry.improvement),
      incompleteHighPriorityCount: highPriorityOpenCount,
    })
    : null;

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

  const weekOverWeekDelta = weeklyData.length >= 2
    ? weeklyData[weeklyData.length - 1].average - weeklyData[weeklyData.length - 2].average
    : 0;

  const smartInsights = generateSmartInsights(
    weeklyProgress.map((entry) => ({ avgScore: entry.avgScore, weekStart: entry.weekStart })),
    allEntries.map((entry) => ({
      subject: entry.subject,
      percentage: entry.percentage,
      createdAt: entry.createdAt,
    }))
  );

  const weakestSubject = latestEntries
    .slice()
    .sort((a, b) => a.percentage - b.percentage)[0];

  const firstName = clerkUser?.firstName || 'Student';
  const gamification = generateGamificationStats({
    subjects: analysisResults.map((entry) => ({
      subject: entry.subject,
      percentage: entry.percentage,
      category: entry.category,
    })),
    completedRecommendations: completedRecCount,
    totalRecommendations: totalRecCount,
    weeklyImprovement: weekOverWeekDelta,
    consistencyWeeks: weeklyData.length,
  });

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
                icon="trending"
                color="brand"
                delay={0}
              />
              <StatsCard
                title="Needs Attention"
                value={stats.weak}
                subtitle={`${stats.weak} subject${stats.weak !== 1 ? 's' : ''} below 50%`}
                icon="alert"
                color="weak"
                delay={0.05}
              />
              <StatsCard
                title="On Track"
                value={stats.average}
                subtitle="Subjects 50–75%"
                icon="book"
                color="average"
                delay={0.1}
              />
              <StatsCard
                title="Strong Subjects"
                value={stats.strong}
                subtitle="Subjects above 75%"
                icon="sparkles"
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

            {/* AI prediction panel */}
            {prediction && (
              <>
                <Card className="border-brand-500/20 bg-brand-500/[0.04]">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <BrainCircuit className="h-4 w-4 text-brand-500" />
                      AI Forecast
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Recommended Hours/Week</p>
                      <p className="text-xl font-semibold tabular-nums text-foreground">{prediction.recommendedHoursPerWeek}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Expected Improvement</p>
                      <p className="text-xl font-semibold tabular-nums text-foreground">+{prediction.expectedScoreImprovement.toFixed(1)} pts</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Risk / Confidence</p>
                      <p className="text-xl font-semibold tabular-nums text-foreground">
                        {(prediction.riskProbability * 100).toFixed(0)}% / {(prediction.confidence * 100).toFixed(0)}%
                      </p>
                    </div>
                    <p className="sm:col-span-3 text-xs text-muted-foreground leading-relaxed">
                      {prediction.explainability}
                    </p>
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <Card className="premium-card border-border/70">
                    <CardContent className="p-4">
                      <p className="text-xs text-muted-foreground mb-1">Key Insight</p>
                      <p className="text-sm font-semibold text-foreground">
                        {weakestSubject
                          ? `${weakestSubject.subject} is your biggest drag at ${weakestSubject.percentage.toFixed(1)}%`
                          : 'No weak subject trend yet'}
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="premium-card border-border/70">
                    <CardContent className="p-4">
                      <p className="text-xs text-muted-foreground mb-1">Momentum</p>
                      <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                        {weekOverWeekDelta >= 0 ? (
                          <TrendingUp className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <TrendingDown className="h-4 w-4 text-rose-500" />
                        )}
                        {weekOverWeekDelta >= 0 ? '+' : ''}{weekOverWeekDelta.toFixed(1)}% WoW
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="premium-card border-border/70">
                    <CardContent className="p-4">
                      <p className="text-xs text-muted-foreground mb-1">Next Best Action</p>
                      <p className="text-sm font-semibold text-foreground">
                        Complete {highPriorityOpenCount} high-priority action{highPriorityOpenCount === 1 ? '' : 's'} this week.
                      </p>
                    </CardContent>
                  </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <Card className="premium-card border-border/70">
                    <CardContent className="p-4">
                      <p className="text-xs text-muted-foreground mb-1">You vs Last Week</p>
                      <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                        <Signal className="h-4 w-4 text-brand-500" />
                        {smartInsights.improvementPercent >= 0 ? '+' : ''}{smartInsights.improvementPercent.toFixed(1)}%
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="premium-card border-border/70">
                    <CardContent className="p-4">
                      <p className="text-xs text-muted-foreground mb-1">Top Improving Subject</p>
                      <p className="text-sm font-semibold text-foreground">
                        {smartInsights.topImprovingSubject
                          ? `${smartInsights.topImprovingSubject} (${smartInsights.topImprovingDelta >= 0 ? '+' : ''}${smartInsights.topImprovingDelta.toFixed(1)} pts)`
                          : 'Need more history'}
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="premium-card border-border/70">
                    <CardContent className="p-4">
                      <p className="text-xs text-muted-foreground mb-1">Risk Subject Alert</p>
                      <p className="text-sm font-semibold text-foreground">
                        {smartInsights.droppingSubject && smartInsights.droppingDelta < 0
                          ? `${smartInsights.droppingSubject} (${smartInsights.droppingDelta.toFixed(1)} pts)`
                          : 'No critical drop detected'}
                      </p>
                    </CardContent>
                  </Card>
                </div>

                <Card className="premium-card border-border/70">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">AI Insights</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {smartInsights.narrative.map((line, index) => (
                      <p key={`${line}-${index}`} className="text-xs text-muted-foreground leading-relaxed">{line}</p>
                    ))}
                  </CardContent>
                </Card>

                <WhatIfSimulator baseline={prediction} />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <GamificationPanel stats={gamification} />
                  <FocusMode />
                  <AiCoach
                    weakestSubject={weakestSubject?.subject ?? null}
                    averageScore={stats.avgPercentage}
                  />
                </div>

                <Card className="premium-card border-border/70">
                  <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-foreground">Performance Report Center</p>
                      <p className="text-xs text-muted-foreground">Export your Cognify report as structured JSON for portfolio and analytics use.</p>
                    </div>
                    <Link href="/dashboard/report">
                      <Button variant="outline" className="gap-2">
                        <FileSpreadsheet className="h-4 w-4" />
                        Open Report Hub
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              </>
            )}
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
