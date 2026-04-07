// app/api/recommendations/route.ts
import { auth } from '@clerk/nextjs/server';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// ─── GET: Fetch user recommendations ─────────────────────
export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    if (!user) {
      return NextResponse.json({ success: true, data: [] });
    }

    const { searchParams } = new URL(request.url);
    const priority = searchParams.get('priority');
    const completed = searchParams.get('completed');

    const recommendations = await prisma.recommendation.findMany({
      where: {
        marksEntry: { userId: user.id },
        ...(priority && { priority: priority as 'HIGH' | 'MEDIUM' | 'LOW' }),
        ...(completed !== null && { completed: completed === 'true' }),
      },
      include: {
        marksEntry: {
          select: { subject: true, percentage: true, category: true },
        },
      },
      orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
      take: 50,
    });

    return NextResponse.json({ success: true, data: recommendations });
  } catch (error) {
    console.error('[GET /api/recommendations]', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

// ─── PATCH: Mark recommendation as complete ───────────────
export async function PATCH(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { id, completed } = z
      .object({ id: z.string(), completed: z.boolean() })
      .parse(body);

    const user = await prisma.user.findUnique({ where: { clerkId: userId } });
    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }

    // Verify ownership
    const rec = await prisma.recommendation.findFirst({
      where: { id, marksEntry: { userId: user.id } },
    });

    if (!rec) {
      return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
    }

    const updated = await prisma.recommendation.update({
      where: { id },
      data: { completed },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('[PATCH /api/recommendations]', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
