'use client';

import { useMemo, useState } from 'react';
import { Download, FileJson, FileText, LineChart, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';

interface ReportMetrics {
  overallAverage: number;
  trackedSubjects: number;
  weeklyDataPoints: number;
  recommendationsTotal: number;
  recommendationsCompleted: number;
  recommendationCompletionRate: number;
}

interface ReportPayload {
  generatedAt: string;
  metrics: ReportMetrics;
}

interface ReportHubProps {
  initialReport: ReportPayload | null;
}

export function ReportHub({ initialReport }: ReportHubProps) {
  const { toast } = useToast();
  const [isDownloadingJson, setIsDownloadingJson] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const generatedLabel = useMemo(() => {
    if (!initialReport) return 'No report generated yet';
    return `Last generated ${new Date(initialReport.generatedAt).toLocaleString()}`;
  }, [initialReport]);

  async function downloadJsonReport() {
    setIsDownloadingJson(true);
    try {
      const response = await fetch('/api/report', { method: 'GET' });
      const payload = await response.json();
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error || 'Unable to export report');
      }

      const json = JSON.stringify(payload.data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `cognify-report-${new Date().toISOString().split('T')[0]}.json`;
      anchor.click();
      URL.revokeObjectURL(url);

      toast({
        title: 'JSON exported',
        description: 'Your JSON performance report was downloaded.',
      });
    } catch (error) {
      toast({
        title: 'JSON export failed',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsDownloadingJson(false);
    }
  }

  async function downloadPdfReport() {
    setIsDownloadingPdf(true);
    try {
      const response = await fetch('/api/report/pdf', { method: 'GET' });
      if (!response.ok) {
        let message = 'Unable to export PDF report';
        try {
          const payload = await response.json();
          message = payload?.error || message;
        } catch {
          // noop
        }
        throw new Error(message);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `cognify-report-${new Date().toISOString().split('T')[0]}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);

      toast({
        title: 'PDF exported',
        description: 'Your advisor-ready PDF report was downloaded.',
      });
    } catch (error) {
      toast({
        title: 'PDF export failed',
        description: error instanceof Error ? error.message : 'Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="premium-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <FileJson className="h-4 w-4 text-brand-500" />
            Report Hub
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">Export your complete Cognify performance snapshot as structured JSON or an advisor-ready PDF.</p>

          <div className="grid gap-2 sm:grid-cols-2">
            <Button onClick={downloadJsonReport} disabled={isDownloadingJson} className="gap-2" variant="outline">
              {isDownloadingJson ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileJson className="h-4 w-4" />}
              Download JSON
            </Button>
            <Button onClick={downloadPdfReport} disabled={isDownloadingPdf} className="gap-2" variant="glow">
              {isDownloadingPdf ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              Download PDF
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">{generatedLabel}</p>
        </CardContent>
      </Card>

      {initialReport && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <LineChart className="h-4 w-4 text-brand-500" />
              Snapshot Metrics
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            <Metric label="Overall Average" value={`${initialReport.metrics.overallAverage.toFixed(1)}%`} />
            <Metric label="Tracked Subjects" value={String(initialReport.metrics.trackedSubjects)} />
            <Metric label="Weekly Points" value={String(initialReport.metrics.weeklyDataPoints)} />
            <Metric label="Recommendations" value={String(initialReport.metrics.recommendationsTotal)} />
            <Metric label="Completed" value={String(initialReport.metrics.recommendationsCompleted)} />
            <Metric label="Completion Rate" value={`${initialReport.metrics.recommendationCompletionRate.toFixed(1)}%`} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-background/70 p-3">
      <p className="text-[11px] text-muted-foreground mb-1">{label}</p>
      <p className="text-lg font-semibold text-foreground">{value}</p>
    </div>
  );
}