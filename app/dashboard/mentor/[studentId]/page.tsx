import { auth } from '@clerk/nextjs/server';
import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const dynamic = 'force-dynamic';

export default async function MentorStudentPage({ params }: { params: { studentId: string } }) {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  const mentor = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!mentor || mentor.role !== 'MENTOR') notFound();

  const student = await prisma.user.findFirst({
    where: {
      id: params.studentId,
      mentorId: mentor.id,
    },
    include: {
      marksEntries: {
        orderBy: { createdAt: 'desc' },
        take: 60,
      },
      weeklyProgress: {
        orderBy: { weekStart: 'asc' },
        take: 12,
      },
    },
  });

  if (!student) notFound();

  const latestBySubject = new Map<string, (typeof student.marksEntries)[number]>();
  for (const entry of student.marksEntries) {
    if (!latestBySubject.has(entry.subject)) latestBySubject.set(entry.subject, entry);
  }
  const latest = Array.from(latestBySubject.values());
  const overall = latest.length > 0 ? latest.reduce((sum, item) => sum + item.percentage, 0) / latest.length : 0;
  const wowDelta = student.weeklyProgress.length >= 2
    ? student.weeklyProgress[student.weeklyProgress.length - 1].avgScore - student.weeklyProgress[student.weeklyProgress.length - 2].avgScore
    : 0;

  return (
    <div>
      <Header
        title={`Student Overview: ${student.name || student.email}`}
        description="Mentor view of academic trend and current weak spots"
      />
      <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Overall Average</CardTitle></CardHeader>
          <CardContent className="text-2xl font-semibold">{overall.toFixed(1)}%</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Week-over-Week</CardTitle></CardHeader>
          <CardContent className="text-2xl font-semibold">{wowDelta >= 0 ? '+' : ''}{wowDelta.toFixed(1)} pts</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Tracked Subjects</CardTitle></CardHeader>
          <CardContent className="text-2xl font-semibold">{latest.length}</CardContent>
        </Card>
      </div>
    </div>
  );
}