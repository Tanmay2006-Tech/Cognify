// components/charts/performance-chart.tsx
'use client';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Cell, ReferenceLine,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Category } from '@prisma/client';

interface ChartDataPoint {
  subject: string;
  fullSubject?: string;
  percentage: number;
  category: Category;
}

interface PerformanceChartProps {
  data: ChartDataPoint[];
}

const categoryColors: Record<Category, string> = {
  WEAK: '#f43f5e',
  AVERAGE: '#f59e0b',
  STRONG: '#10b981',
};

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const d = payload[0].payload;
    const color = categoryColors[d.category as Category];
    return (
      <div className="rounded-xl border border-border bg-card px-4 py-3 shadow-xl">
        <p className="text-sm font-semibold text-foreground mb-1">{d.fullSubject || d.subject}</p>
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
          <span className="text-xs text-muted-foreground">Score:</span>
          <span className="text-xs font-bold" style={{ color }}>{d.percentage.toFixed(1)}%</span>
        </div>
        <p className="text-xs text-muted-foreground mt-1 capitalize">
          {d.category === 'WEAK' ? '⚠ Needs attention' : d.category === 'AVERAGE' ? '📈 On track' : '✅ Excellent'}
        </p>
      </div>
    );
  }
  return null;
};

export function PerformanceChart({ data }: PerformanceChartProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
    >
      <Card className="premium-card border-border/70 transition-all duration-300 hover:border-brand-500/30">
        <CardHeader>
          <CardTitle className="text-base">Subject Performance</CardTitle>
          <CardDescription>Score distribution across all subjects</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 5 }} barCategoryGap="30%">
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="subject"
                tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(var(--accent))', radius: 6 }} />
              {/* Reference lines for category boundaries */}
              <ReferenceLine y={50} stroke="#f43f5e" strokeDasharray="4 4" strokeWidth={1} label={{ value: '50%', position: 'right', fontSize: 10, fill: '#f43f5e' }} />
              <ReferenceLine y={75} stroke="#10b981" strokeDasharray="4 4" strokeWidth={1} label={{ value: '75%', position: 'right', fontSize: 10, fill: '#10b981' }} />
              <Bar dataKey="percentage" radius={[6, 6, 0, 0]} maxBarSize={48}>
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={categoryColors[entry.category]} fillOpacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          {/* Legend */}
          <div className="flex items-center justify-center gap-6 mt-3">
            {[
              { label: 'Weak (<50%)', color: '#f43f5e' },
              { label: 'Average (50–75%)', color: '#f59e0b' },
              { label: 'Strong (>75%)', color: '#10b981' },
            ].map(({ label, color }) => (
              <div key={label} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: color }} />
                <span className="text-xs text-muted-foreground">{label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
