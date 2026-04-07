// app/api/marks/route.ts
import { auth } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { analyzeSubjects, generateRecommendations, classifySubject } from '@/lib/analysis';
import { z } from 'zod';

const marksSchema = z.object({
  subjects: z.array(
    z.object({
      subject: z.string().min(1),
      marks: z.number().min(0).max(1000),
      maxMarks: z.number().min(1).default(100),
    })
  ).min(1),
  exam: z.string().optional(),
  semester: z.string().optional(),
});

// ─── GET: Fetch user's marks history ─────────────────────
export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // Ensure user exists in DB
    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    if (!user) {
      return NextResponse.json({ success: false, data: [] });
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50');
    const exam = searchParams.get('exam');

    const entries = await prisma.marksEntry.findMany({
      where: {
        userId: user.id,
        ...(exam && { exam }),
      },
      include: {
        recommendations: true,
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return NextResponse.json({ success: true, data: entries });
  } catch (error) {
    console.error('[GET /api/marks]', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

// ─── POST: Submit new marks ───────────────────────────────
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { subjects, exam, semester } = marksSchema.parse(body);

    // Upsert user
    let user = await prisma.user.findUnique({ where: { clerkId: userId } });
    if (!user) {
      user = await prisma.user.create({
        data: { clerkId: userId, email: `${userId}@temp.com` },
      });
    }

    // Analyze all subjects
    const analysisResults = analyzeSubjects(subjects);

    // Store in DB with recommendations
    const entries = await prisma.$transaction(
      analysisResults.map(result =>
        prisma.marksEntry.create({
          data: {
            userId: user!.id,
            subject: result.subject,
            marks: result.marks,
            maxMarks: result.maxMarks,
            percentage: result.percentage,
            category: result.category,
            exam: exam || null,
            semester: semester || null,
            recommendations: {
              create: result.recommendations.map(rec => ({
                type: rec.type,
                title: rec.title,
                description: rec.description,
                priority: rec.priority,
                estimatedTime: rec.estimatedTime,
                resources: rec.resources as object,
              })),
            },
          },
          include: { recommendations: true },
        })
      )
    );

    // Update weekly progress
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    const avgScore = analysisResults.reduce((sum, r) => sum + r.percentage, 0) / analysisResults.length;

    await prisma.weeklyProgress.upsert({
      where: {
        id: `${user.id}-${weekStart.toISOString().split('T')[0]}`,
      },
      update: {
        avgScore,
        subjects: analysisResults.map(r => ({
          subject: r.subject,
          percentage: r.percentage,
          category: r.category,
        })),
      },
      create: {
        id: `${user.id}-${weekStart.toISOString().split('T')[0]}`,
        userId: user.id,
        weekStart,
        weekEnd,
        avgScore,
        subjects: analysisResults.map(r => ({
          subject: r.subject,
          percentage: r.percentage,
          category: r.category,
        })),
      },
    });

    return NextResponse.json({
      success: true,
      data: entries,
      message: `Analyzed ${entries.length} subjects successfully`,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Invalid data', details: error.errors },
        { status: 400 }
      );
    }
    console.error('[POST /api/marks]', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
