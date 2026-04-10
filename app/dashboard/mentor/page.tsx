import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export const dynamic = 'force-dynamic';

export default async function MentorPage() {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  const mentor = await prisma.user.findUnique({ where: { clerkId: userId } });
  if (!mentor || mentor.role !== 'MENTOR') {
    return (
      <div>
        <Header title="Mentor Workspace" description="Role-restricted analytics workspace" />
        <div className="p-6">
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">
              Mentor role required. Switch your account role to MENTOR to access student analytics.
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const students = await prisma.user.findMany({
    where: { mentorId: mentor.id },
    orderBy: { createdAt: 'desc' },
    include: {
      marksEntries: {
        orderBy: { createdAt: 'desc' },
        take: 24,
      },
    },
  });

  return (
    <div>
      <Header title="Mentor Workspace" description="Review your assigned students and performance trends" />
      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        {students.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-sm text-muted-foreground">No students assigned yet.</CardContent>
          </Card>
        ) : (
          students.map((student) => {
            const subjectMap = new Map<string, (typeof student.marksEntries)[number]>();
            for (const entry of student.marksEntries) {
              if (!subjectMap.has(entry.subject)) subjectMap.set(entry.subject, entry);
            }
            const latest = Array.from(subjectMap.values());
            const avg = latest.length > 0
              ? latest.reduce((sum, item) => sum + item.percentage, 0) / latest.length
              : 0;

            return (
              <Card key={student.id} className="premium-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{student.name || student.email}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-xs text-muted-foreground">Average: {avg.toFixed(1)}%</p>
                  <p className="text-xs text-muted-foreground">Subjects tracked: {latest.length}</p>
                  <Link href={`/dashboard/mentor/${student.id}`}>
                    <Button variant="outline" size="sm">Open Student View</Button>
                  </Link>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}