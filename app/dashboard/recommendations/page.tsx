// app/dashboard/recommendations/page.tsx
import { auth } from '@clerk/nextjs/server';
import { prisma } from '@/lib/prisma';
import { Header } from '@/components/layout/header';
import { RecommendationCard } from '@/components/dashboard/recommendation-card';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lightbulb, Plus, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { Priority } from '@prisma/client';

export const dynamic = 'force-dynamic';

export default async function RecommendationsPage() {
  const { userId } = await auth();
  const user = userId ? await prisma.user.findUnique({ where: { clerkId: userId } }) : null;

  const recs = user ? await prisma.recommendation.findMany({
    where: { marksEntry: { userId: user.id } },
    include: { marksEntry: { select: { subject: true, percentage: true, category: true } } },
    orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
  }) : [];

  const pending = recs.filter(r => !r.completed);
  const completed = recs.filter(r => r.completed);
  const highPriority = pending.filter(r => r.priority === Priority.HIGH);
  const medPriority = pending.filter(r => r.priority === Priority.MEDIUM);
  const lowPriority = pending.filter(r => r.priority === Priority.LOW);

  if (recs.length === 0) {
    return (
      <div>
        <Header title="Recommendations" description="Your personalized study action plan" />
        <div className="flex flex-col items-center justify-center py-20 p-6">
          <div className="rounded-2xl border border-dashed border-border p-12 max-w-sm text-center">
            <Lightbulb className="h-10 w-10 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-base font-semibold mb-2">No recommendations yet</h2>
            <p className="text-sm text-muted-foreground mb-6">Enter your marks to receive AI-powered study recommendations.</p>
            <Link href="/dashboard/upload"><Button variant="glow" className="gap-2"><Plus className="h-4 w-4" />Enter Marks</Button></Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Header title="Recommendations" description="Your personalized AI study action plan" />
      <div className="p-6 space-y-8">

        {/* Summary strip */}
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{pending.length}</span> pending
            · <span className="font-semibold text-emerald-500">{completed.length}</span> completed
          </div>
          {highPriority.length > 0 && (
            <Badge className="bg-rose-500/10 text-rose-500 border-rose-500/20">
              {highPriority.length} high priority
            </Badge>
          )}
        </div>

        {/* High Priority */}
        {highPriority.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
              <h2 className="text-sm font-semibold text-foreground">High Priority</h2>
              <Badge className="bg-rose-500/10 text-rose-500 border-rose-500/20 text-xs">{highPriority.length}</Badge>
            </div>
            <div className="space-y-3">
              {highPriority.map((rec, i) => (
                <RecommendationCard
                  key={rec.id}
                  id={rec.id}
                  type={rec.type}
                  title={rec.title}
                  description={rec.description}
                  priority={rec.priority}
                  estimatedTime={rec.estimatedTime}
                  resources={(rec.resources as any) || []}
                  completed={rec.completed}
                  subject={rec.marksEntry.subject}
                  delay={i * 0.05}
                />
              ))}
            </div>
          </section>
        )}

        {/* Medium Priority */}
        {medPriority.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <h2 className="text-sm font-semibold text-foreground">Medium Priority</h2>
              <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-xs">{medPriority.length}</Badge>
            </div>
            <div className="space-y-3">
              {medPriority.map((rec, i) => (
                <RecommendationCard
                  key={rec.id}
                  id={rec.id}
                  type={rec.type}
                  title={rec.title}
                  description={rec.description}
                  priority={rec.priority}
                  estimatedTime={rec.estimatedTime}
                  resources={(rec.resources as any) || []}
                  completed={rec.completed}
                  subject={rec.marksEntry.subject}
                  delay={i * 0.05}
                />
              ))}
            </div>
          </section>
        )}

        {/* Low Priority */}
        {lowPriority.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <h2 className="text-sm font-semibold text-foreground">Bonus Challenges</h2>
              <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-xs">{lowPriority.length}</Badge>
            </div>
            <div className="space-y-3">
              {lowPriority.map((rec, i) => (
                <RecommendationCard
                  key={rec.id}
                  id={rec.id}
                  type={rec.type}
                  title={rec.title}
                  description={rec.description}
                  priority={rec.priority}
                  estimatedTime={rec.estimatedTime}
                  resources={(rec.resources as any) || []}
                  completed={rec.completed}
                  subject={rec.marksEntry.subject}
                  delay={i * 0.05}
                />
              ))}
            </div>
          </section>
        )}

        {/* Completed */}
        {completed.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
              <h2 className="text-sm font-semibold text-muted-foreground">Completed ({completed.length})</h2>
            </div>
            <div className="space-y-3">
              {completed.slice(0, 5).map((rec, i) => (
                <RecommendationCard
                  key={rec.id}
                  id={rec.id}
                  type={rec.type}
                  title={rec.title}
                  description={rec.description}
                  priority={rec.priority}
                  estimatedTime={rec.estimatedTime}
                  resources={(rec.resources as any) || []}
                  completed={rec.completed}
                  subject={rec.marksEntry.subject}
                  delay={i * 0.03}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
