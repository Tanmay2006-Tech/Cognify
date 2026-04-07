// app/api/analysis/route.ts
import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateSummaryStats, generateStudyPlan } from '@/lib/analysis';
import { Category } from '@prisma/client';

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    if (!user) {
      return NextResponse.json({
        success: true,
        data: {
          summary: null,
          studyPlan: [],
          recentEntries: [],
          weeklyProgress: [],
          subjectTrends: [],
        },
      });
    }

    // Latest entries per subject (most recent exam)
    const latestEntries = await prisma.marksEntry.findMany({
      where: { userId: user.id },
      include: { recommendations: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    // Get unique subjects with latest score
    const subjectMap = new Map<string, typeof latestEntries[0]>();
    for (const entry of latestEntries) {
      if (!subjectMap.has(entry.subject)) {
        subjectMap.set(entry.subject, entry);
      }
    }
    const latestPerSubject = Array.from(subjectMap.values());

    // Generate summary & study plan
    const analysisResults = latestPerSubject.map(e => ({
      subject: e.subject,
      marks: e.marks,
      maxMarks: e.maxMarks,
      percentage: e.percentage,
      category: e.category,
      recommendations: [],
    }));

    const summary = generateSummaryStats(analysisResults);
    const studyPlan = generateStudyPlan(analysisResults);

    // Weekly progress for chart
    const weeklyProgress = await prisma.weeklyProgress.findMany({
      where: { userId: user.id },
      orderBy: { weekStart: 'asc' },
      take: 12,
    });

    // Subject performance history for trends
    const subjectTrends = await prisma.marksEntry.groupBy({
      by: ['subject', 'category'],
      where: { userId: user.id },
      _avg: { percentage: true },
      _count: true,
    });

    return NextResponse.json({
      success: true,
      data: {
        summary,
        studyPlan,
        recentEntries: latestPerSubject.slice(0, 10),
        weeklyProgress: weeklyProgress.map(wp => ({
          week: wp.weekStart.toISOString().split('T')[0],
          average: wp.avgScore,
          improvement: wp.improvement,
        })),
        subjectTrends: subjectTrends.map(st => ({
          subject: st.subject,
          category: st.category,
          avgPercentage: st._avg.percentage || 0,
          count: st._count,
        })),
        chartData: latestPerSubject.map(e => ({
          subject: e.subject.length > 12 ? e.subject.substring(0, 12) + '…' : e.subject,
          fullSubject: e.subject,
          marks: e.marks,
          percentage: parseFloat(e.percentage.toFixed(1)),
          category: e.category,
          maxMarks: e.maxMarks,
        })),
      },
    });
  } catch (error) {
    console.error('[GET /api/analysis]', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
