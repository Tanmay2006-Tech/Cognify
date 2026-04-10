// components/dashboard/stats-card.tsx
'use client';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus, AlertTriangle, BookOpen, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const iconMap = {
  trending: TrendingUp,
  alert: AlertTriangle,
  book: BookOpen,
  sparkles: Sparkles,
} as const;

type IconName = keyof typeof iconMap;

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: IconName;
  trend?: number;
  color?: 'default' | 'weak' | 'average' | 'strong' | 'brand';
  delay?: number;
}

const colorMap = {
  default: { icon: 'text-muted-foreground', bg: 'bg-muted', glow: '' },
  weak: { icon: 'text-rose-500', bg: 'bg-rose-500/10', glow: 'shadow-rose-500/10' },
  average: { icon: 'text-amber-500', bg: 'bg-amber-500/10', glow: 'shadow-amber-500/10' },
  strong: { icon: 'text-emerald-500', bg: 'bg-emerald-500/10', glow: 'shadow-emerald-500/10' },
  brand: { icon: 'text-brand-500', bg: 'bg-brand-500/10', glow: 'shadow-brand-500/10' },
};

export function StatsCard({ title, value, subtitle, icon, trend, color = 'default', delay = 0 }: StatsCardProps) {
  const colors = colorMap[color];
  const Icon = iconMap[icon];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
      whileHover={{ y: -4, scale: 1.01 }}
    >
      <Card className={cn('premium-card overflow-hidden border-border/70 transition-all duration-300 hover:border-brand-500/40', colors.glow && `shadow-lg ${colors.glow}`)}>
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">{title}</p>
              <div className="flex items-end gap-2">
                <span className="text-2xl font-bold text-foreground tabular-nums">{value}</span>
                {trend !== undefined && (
                  <span
                    className={cn(
                      'flex items-center gap-0.5 text-xs font-medium mb-0.5',
                      trend > 0 ? 'text-emerald-500' : trend < 0 ? 'text-rose-500' : 'text-muted-foreground'
                    )}
                  >
                    {trend > 0 ? <TrendingUp className="h-3 w-3" /> : trend < 0 ? <TrendingDown className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                    {Math.abs(trend)}%
                  </span>
                )}
              </div>
              {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
            </div>
            <div className={cn('rounded-xl p-2.5 transition-transform duration-300 hover:scale-105', colors.bg)}>
              <Icon className={cn('h-5 w-5', colors.icon)} />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
