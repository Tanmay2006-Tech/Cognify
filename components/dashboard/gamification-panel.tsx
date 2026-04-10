import { Award, Flame, Zap } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import type { GamificationStats } from '@/lib/gamification';

interface GamificationPanelProps {
  stats: GamificationStats;
}

export function GamificationPanel({ stats }: GamificationPanelProps) {
  const earnedCount = stats.badges.filter((badge) => badge.earned).length;

  return (
    <Card className="premium-card h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Award className="h-4 w-4 text-brand-500" />
          Achievement Engine
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-border bg-background/70 p-3">
            <p className="text-[11px] text-muted-foreground mb-1">Level</p>
            <p className="text-lg font-semibold text-foreground">{stats.level}</p>
          </div>
          <div className="rounded-xl border border-border bg-background/70 p-3">
            <p className="text-[11px] text-muted-foreground mb-1">XP</p>
            <p className="text-lg font-semibold text-foreground">{stats.xp}</p>
          </div>
          <div className="rounded-xl border border-border bg-background/70 p-3">
            <p className="text-[11px] text-muted-foreground mb-1">Streak</p>
            <p className="text-lg font-semibold text-foreground flex items-center gap-1">
              <Flame className="h-4 w-4 text-amber-500" />
              {stats.streakWeeks}w
            </p>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
            <span>Level progress</span>
            <span>{stats.progressToNextLevel.toFixed(0)}%</span>
          </div>
          <Progress value={stats.progressToNextLevel} className="h-2" />
          <p className="mt-1 text-xs text-muted-foreground">
            Next level at {stats.nextLevelXp} XP
          </p>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Badges unlocked: {earnedCount}/{stats.badges.length}</p>
          <div className="flex flex-wrap gap-2">
            {stats.badges.map((badge) => (
              <Badge
                key={badge.id}
                className={badge.earned ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/25' : 'bg-muted text-muted-foreground'}
              >
                <Zap className="h-3 w-3 mr-1" />
                {badge.title}
              </Badge>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}