type WeeklyPoint = {
  avgScore: number;
  weekStart: Date;
};

type SubjectPoint = {
  subject: string;
  percentage: number;
  createdAt: Date;
};

export interface SmartInsightsPayload {
  trendDelta: number;
  improvementPercent: number;
  topImprovingSubject: string | null;
  topImprovingDelta: number;
  droppingSubject: string | null;
  droppingDelta: number;
  narrative: string[];
}

export function generateSmartInsights(
  weekly: WeeklyPoint[],
  subjectEntries: SubjectPoint[]
): SmartInsightsPayload {
  const trendDelta = weekly.length >= 2
    ? weekly[weekly.length - 1].avgScore - weekly[weekly.length - 2].avgScore
    : 0;

  const baseline = weekly.length >= 2 ? weekly[weekly.length - 2].avgScore : 0;
  const improvementPercent = baseline > 0 ? (trendDelta / baseline) * 100 : 0;

  const grouped = new Map<string, SubjectPoint[]>();
  for (const entry of subjectEntries) {
    if (!grouped.has(entry.subject)) grouped.set(entry.subject, []);
    grouped.get(entry.subject)?.push(entry);
  }

  let topImprovingSubject: string | null = null;
  let topImprovingDelta = Number.NEGATIVE_INFINITY;
  let droppingSubject: string | null = null;
  let droppingDelta = Number.POSITIVE_INFINITY;

  grouped.forEach((points: SubjectPoint[], subject: string) => {
    const sorted = points
      .slice()
      .sort((a: SubjectPoint, b: SubjectPoint) => b.createdAt.getTime() - a.createdAt.getTime());
    if (sorted.length < 2) return;
    const delta = sorted[0].percentage - sorted[1].percentage;

    if (delta > topImprovingDelta) {
      topImprovingDelta = delta;
      topImprovingSubject = subject;
    }
    if (delta < droppingDelta) {
      droppingDelta = delta;
      droppingSubject = subject;
    }
  });

  if (!Number.isFinite(topImprovingDelta)) topImprovingDelta = 0;
  if (!Number.isFinite(droppingDelta)) droppingDelta = 0;

  const narrative = [
    topImprovingSubject
      ? `${topImprovingSubject} is your best momentum subject (${topImprovingDelta >= 0 ? '+' : ''}${topImprovingDelta.toFixed(1)} pts).`
      : 'Not enough subject history yet to determine top momentum.',
    droppingSubject && droppingDelta < 0
      ? `${droppingSubject} is trending down (${droppingDelta.toFixed(1)} pts). Add an extra focused session.`
      : 'No major subject drop detected in your latest cycle.',
    Math.abs(trendDelta) < 0.5
      ? 'Overall score is stable week-over-week; increase intensity slightly for visible gains.'
      : `Your week-over-week overall shift is ${trendDelta >= 0 ? '+' : ''}${trendDelta.toFixed(1)} points.`,
  ];

  return {
    trendDelta: Number(trendDelta.toFixed(2)),
    improvementPercent: Number(improvementPercent.toFixed(2)),
    topImprovingSubject,
    topImprovingDelta: Number(topImprovingDelta.toFixed(2)),
    droppingSubject,
    droppingDelta: Number(droppingDelta.toFixed(2)),
    narrative,
  };
}