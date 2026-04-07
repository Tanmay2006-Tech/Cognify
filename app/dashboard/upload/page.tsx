// app/dashboard/upload/page.tsx
import { Header } from '@/components/layout/header';
import { MarksForm } from '@/components/dashboard/marks-form';
import { Card, CardContent } from '@/components/ui/card';
import { FileSpreadsheet, Keyboard, BarChart3, Lightbulb } from 'lucide-react';

const steps = [
  { icon: Keyboard, label: 'Enter marks', desc: 'Manual or CSV upload' },
  { icon: BarChart3, label: 'Get analysis', desc: 'Instant categorization' },
  { icon: Lightbulb, label: 'Study smarter', desc: 'AI recommendations' },
];

export default function UploadPage() {
  return (
    <div>
      <Header title="Enter Marks" description="Add your subject scores to get personalized recommendations" />
      <div className="p-6">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* How it works */}
          <div className="grid grid-cols-3 gap-3">
            {steps.map(({ icon: Icon, label, desc }, i) => (
              <Card key={label} className="border-dashed">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-500/10">
                    <Icon className="h-4 w-4 text-brand-500" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">{label}</p>
                    <p className="text-xs text-muted-foreground">{desc}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Main form */}
          <MarksForm />
        </div>
      </div>
    </div>
  );
}
