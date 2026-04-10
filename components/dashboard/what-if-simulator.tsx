'use client';

import { useMemo, useState } from 'react';
import { BrainCircuit, Loader2, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import type { StudyPrediction } from '@/lib/ai/predictor';

interface SimulationPayload {
  baseline: StudyPrediction;
  simulated: StudyPrediction;
  delta: {
    expectedScoreImprovement: number;
    riskProbability: number;
    recommendedHoursPerWeek: number;
    confidence: number;
  };
}

export function WhatIfSimulator({ baseline }: { baseline: StudyPrediction }) {
  const { toast } = useToast();
  const [extraHours, setExtraHours] = useState(3);
  const [completionBoost, setCompletionBoost] = useState(0.35);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SimulationPayload | null>(null);

  const active = result?.simulated ?? baseline;

  const riskDeltaLabel = useMemo(() => {
    const delta = result?.delta.riskProbability ?? 0;
    const percent = Math.abs(delta * 100).toFixed(0);
    if (delta < 0) return `${percent}% lower risk`;
    if (delta > 0) return `${percent}% higher risk`;
    return 'No risk change';
  }, [result]);

  async function runSimulation() {
    setLoading(true);
    try {
      const query = new URLSearchParams({
        extraHours: String(extraHours),
        weeklyCompletionBoost: String(completionBoost),
      });
      const response = await fetch(`/api/ai/simulate?${query.toString()}`);
      const payload = await response.json();

      if (!response.ok || !payload?.success || !payload?.data?.simulated) {
        throw new Error(payload?.error || 'Simulation failed');
      }

      setResult(payload.data as SimulationPayload);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Simulation failed',
        description: error instanceof Error ? error.message : 'Try again in a moment.',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="premium-card border-brand-500/25 bg-brand-500/[0.04]">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-brand-500" />
          What-If Simulator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-muted-foreground">Extra study hours this week: {extraHours}</label>
            <input
              type="range"
              min={0}
              max={12}
              step={1}
              value={extraHours}
              onChange={(event) => setExtraHours(Number(event.target.value))}
              className="w-full mt-2 accent-[hsl(var(--primary))]"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">
              Priority task completion boost: {(completionBoost * 100).toFixed(0)}%
            </label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={completionBoost}
              onChange={(event) => setCompletionBoost(Number(event.target.value))}
              className="w-full mt-2 accent-[hsl(var(--primary))]"
            />
          </div>
        </div>

        <Button onClick={runSimulation} disabled={loading} variant="glow" className="gap-2">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <BrainCircuit className="h-4 w-4" />}
          Run simulation
        </Button>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground mb-1">Projected Improvement</p>
            <p className="font-semibold text-foreground">+{active.expectedScoreImprovement.toFixed(1)} pts</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground mb-1">Projected Risk</p>
            <p className="font-semibold text-foreground">{(active.riskProbability * 100).toFixed(0)}%</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground mb-1">Risk Delta</p>
            <p className="font-semibold text-foreground">{riskDeltaLabel}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
