// app/dashboard/study-plan/page.tsx
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { Header } from '@/components/layout/header';
import { generateStudyPlan } from '@/lib/analysis';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, Target, BookOpen, Plus, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

const priorityColors: Record<string, string> = {
  High: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
  Medium: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  Low: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
};

const daySchedule = [
  { day: 'Monday', focus: 'Weak subjects deep-dive' },
  { day: 'Tuesday', focus: 'Practice problems' },
  { day: 'Wednesday', focus: 'Review & revision' },
  { day: 'Thursday', focus: 'Average subjects boost' },
  { day: 'Friday', focus: 'Mock tests & assessment' },
  { day: 'Saturday', focus: 'Strong subjects maintenance' },
  { day: 'Sunday', focus: 'Rest & light review' },
];

export default async function StudyPlanPage() {
  const { userId } = await auth();
  const user = userId ? await prisma.user.findUnique({ where: { clerkId: userId } }) : null;

  const entries = user ? await prisma.marksEntry.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 100,
  }) : [];

  const subjectMap = new Map<string, typeof entries[0]>();
  for (const e of entries) {
    if (!subjectMap.has(e.subject)) subjectMap.set(e.subject, e);
  }
  const latest = Array.from(subjectMap.values());

  const studyPlan = latest.length > 0 ? generateStudyPlan(
    latest.map(e => ({ subject: e.subject, marks: e.marks, maxMarks: e.maxMarks, percentage: e.percentage, category: e.category, recommendations: [] }))
  ) : [];

  const totalHours = studyPlan.reduce((s, p) => s + p.hoursPerWeek, 0);

  if (studyPlan.length === 0) {
    return (
      <div>
        <Header title="Study Plan" description="Your personalized weekly schedule" />
        <div className="flex flex-col items-center justify-center py-20 p-6">
          <div className="rounded-2xl border border-dashed border-border p-12 max-w-sm text-center">
            <Calendar className="h-10 w-10 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-base font-semibold mb-2">No plan generated yet</h2>
            <p className="text-sm text-muted-foreground mb-6">Enter your marks to auto-generate a personalized weekly study plan.</p>
            <Link href="/dashboard/upload"><Button variant="glow" className="gap-2"><Plus className="h-4 w-4" />Enter Marks</Button></Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Header title="Study Plan" description="AI-generated weekly schedule based on your performance" />
      <div className="p-6 space-y-6">

        {/* Overview cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-brand-500/10 p-2">
                <Clock className="h-5 w-5 text-brand-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total weekly hours</p>
                <p className="text-2xl font-bold">{totalHours}h</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-rose-500/10 p-2">
                <Target className="h-5 w-5 text-rose-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Priority subjects</p>
                <p className="text-2xl font-bold">{studyPlan.filter(p => p.priority === 'High').length}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-emerald-500/10 p-2">
                <BookOpen className="h-5 w-5 text-emerald-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Subjects tracked</p>
                <p className="text-2xl font-bold">{studyPlan.length}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Subject allocations */}
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-foreground">Subject Allocations</h2>
            <div className="space-y-3">
              {studyPlan.map((plan, i) => (
                <Card key={plan.subject} className="overflow-hidden">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{plan.subject}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{plan.hoursPerWeek}h/week recommended</p>
                      </div>
                      <Badge className={`text-xs ${priorityColors[plan.priority]}`}>{plan.priority}</Badge>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {plan.focusAreas.map(area => (
                        <span key={area} className="inline-flex items-center rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground">
                          {area}
                        </span>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Weekly schedule */}
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-foreground">Suggested Weekly Schedule</h2>
            <div className="space-y-2">
              {daySchedule.map(({ day, focus }) => {
                const isWeekend = day === 'Sunday';
                return (
                  <div
                    key={day}
                    className={`flex items-center gap-4 rounded-xl border border-border p-3.5 ${isWeekend ? 'opacity-60' : ''}`}
                  >
                    <div className="w-24 shrink-0">
                      <p className="text-xs font-semibold text-foreground">{day}</p>
                    </div>
                    <p className="text-xs text-muted-foreground flex-1">{focus}</p>
                    {!isWeekend && (
                      <span className="text-xs font-medium text-brand-500">
                        {Math.round(totalHours / 6)}h
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <Card className="border-brand-500/20 bg-brand-500/5">
              <CardContent className="p-4">
                <p className="text-xs font-semibold text-brand-600 dark:text-brand-400 mb-1">💡 Pro Tip</p>
                <p className="text-xs text-muted-foreground">
                  Spend the first 15 minutes of each session reviewing yesterday's notes before diving into new material.
                  Spaced repetition improves retention by up to 80%.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="flex justify-end">
          <Link href="/dashboard/recommendations">
            <Button variant="glow" className="gap-2">
              View all recommendations <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
