import type { Category } from '@prisma/client';

interface SubjectSnapshot {
  subject: string;
  percentage: number;
  category: Category;
}

interface GamificationInput {
  subjects: SubjectSnapshot[];
  completedRecommendations: number;
  totalRecommendations: number;
  weeklyImprovement: number;
  consistencyWeeks: number;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  earned: boolean;
}

export interface GamificationStats {
  xp: number;
  level: number;
  progressToNextLevel: number;
  nextLevelXp: number;
  streakWeeks: number;
  badges: AchievementBadge[];
}

const LEVEL_STEP = 120;

export function generateGamificationStats(input: GamificationInput): GamificationStats {
  const weakCount = input.subjects.filter((s) => s.category === 'WEAK').length;
  const strongCount = input.subjects.filter((s) => s.category === 'STRONG').length;
  const avgScore = input.subjects.length
    ? input.subjects.reduce((sum, s) => sum + s.percentage, 0) / input.subjects.length
    : 0;
  const completionRatio = input.totalRecommendations > 0
    ? input.completedRecommendations / input.totalRecommendations
    : 0;

  const xpFromPerformance = Math.round(avgScore * 2.8);
  const xpFromConsistency = Math.max(0, input.consistencyWeeks) * 18;
  const xpFromExecution = Math.round(completionRatio * 220);
  const xpFromMomentum = Math.max(0, Math.round(input.weeklyImprovement * 10));
  const penaltyFromWeakSubjects = weakCount * 14;

  const xp = Math.max(
    0,
    xpFromPerformance + xpFromConsistency + xpFromExecution + xpFromMomentum - penaltyFromWeakSubjects
  );

  const level = Math.floor(xp / LEVEL_STEP) + 1;
  const currentLevelStart = (level - 1) * LEVEL_STEP;
  const nextLevelXp = level * LEVEL_STEP;
  const progressToNextLevel = Math.min(
    100,
    Math.max(0, ((xp - currentLevelStart) / LEVEL_STEP) * 100)
  );

  const badges: AchievementBadge[] = [
    {
      id: 'consistency-starter',
      title: 'Consistency Starter',
      description: 'Track progress for 2+ weeks.',
      earned: input.consistencyWeeks >= 2,
    },
    {
      id: 'execution-engine',
      title: 'Execution Engine',
      description: 'Complete 60%+ recommendations.',
      earned: completionRatio >= 0.6,
    },
    {
      id: 'strong-core',
      title: 'Strong Core',
      description: 'Maintain 2+ strong subjects.',
      earned: strongCount >= 2,
    },
    {
      id: 'recovery-mode',
      title: 'Recovery Mode',
      description: 'No weak subjects in current snapshot.',
      earned: input.subjects.length > 0 && weakCount === 0,
    },
    {
      id: 'momentum-builder',
      title: 'Momentum Builder',
      description: 'Improve week-over-week by at least 1 point.',
      earned: input.weeklyImprovement >= 1,
    },
  ];

  return {
    xp,
    level,
    progressToNextLevel,
    nextLevelXp,
    streakWeeks: input.consistencyWeeks,
    badges,
  };
}