// components/dashboard/recommendation-card.tsx
'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Video, BookOpen, Dumbbell, FileText, RefreshCw, ClipboardCheck,
  ExternalLink, CheckCircle2, Circle, Clock,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/use-toast';
import { RecommendationType, Priority } from '@prisma/client';

const typeIcons: Record<RecommendationType, typeof Video> = {
  VIDEO: Video,
  READING: BookOpen,
  EXERCISE: Dumbbell,
  PRACTICE: FileText,
  REVISION: RefreshCw,
  ASSESSMENT: ClipboardCheck,
};

const typeColors: Record<RecommendationType, string> = {
  VIDEO: 'bg-rose-500/10 text-rose-500',
  READING: 'bg-blue-500/10 text-blue-500',
  EXERCISE: 'bg-orange-500/10 text-orange-500',
  PRACTICE: 'bg-violet-500/10 text-violet-500',
  REVISION: 'bg-amber-500/10 text-amber-500',
  ASSESSMENT: 'bg-teal-500/10 text-teal-500',
};

const priorityStyles: Record<Priority, string> = {
  HIGH: 'strong',
  MEDIUM: 'average',
  LOW: 'weak',
};

interface RecommendationCardProps {
  id: string;
  type: RecommendationType;
  title: string;
  description: string;
  priority: Priority;
  estimatedTime?: string | null;
  resources?: Array<{ title: string; url: string; type: string }> | null;
  completed: boolean;
  subject?: string;
  onToggleComplete?: (id: string, completed: boolean) => void;
  delay?: number;
}

export function RecommendationCard({
  id, type, title, description, priority, estimatedTime,
  resources, completed, subject, onToggleComplete, delay = 0,
}: RecommendationCardProps) {
  const { toast } = useToast();
  const [isCompleted, setIsCompleted] = useState(completed);
  const [loading, setLoading] = useState(false);
  const Icon = typeIcons[type];

  const handleToggle = async () => {
    setLoading(true);
    const newValue = !isCompleted;
    try {
      const response = await fetch('/api/recommendations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, completed: newValue }),
      });

      if (!response.ok) {
        throw new Error('Failed to update recommendation state');
      }

      setIsCompleted(newValue);
      onToggleComplete?.(id, newValue);
      toast({
        variant: 'success',
        title: newValue ? 'Marked complete' : 'Marked pending',
        description: title,
      });
    } catch {
      toast({
        variant: 'destructive',
        title: 'Update failed',
        description: 'Please try again. Your recommendation was not changed.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      whileHover={{ y: -2 }}
    >
      <Card className={cn('premium-card border-border/70 transition-all duration-300 hover:border-brand-500/35', isCompleted && 'opacity-60')}>
        <CardContent className="p-5">
          <div className="flex items-start gap-4">
            {/* Type Icon */}
            <div className={cn('rounded-xl p-2.5 shrink-0', typeColors[type])}>
              <Icon className="h-4 w-4" />
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className={cn('text-sm font-semibold text-foreground', isCompleted && 'line-through')}>
                    {title}
                  </h3>
                  {subject && (
                    <Badge variant="outline" className="text-xs">{subject}</Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge
                    variant={priorityStyles[priority] as any}
                    className="text-xs capitalize"
                  >
                    {priority.toLowerCase()}
                  </Badge>
                </div>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed mb-3">{description}</p>

              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-3">
                  {estimatedTime && (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {estimatedTime}
                    </span>
                  )}
                  {resources && resources.length > 0 && (
                    <div className="flex items-center gap-1">
                      {resources.slice(0, 2).map((r, i) => (
                        <a
                          key={i}
                          href={r.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-xs text-brand-500 hover:text-brand-600 transition-colors"
                        >
                          {r.title}
                          <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleToggle}
                  disabled={loading}
                  className={cn(
                    'h-7 gap-1.5 text-xs',
                    isCompleted ? 'text-emerald-500 hover:text-emerald-600' : 'text-muted-foreground'
                  )}
                >
                  {isCompleted
                    ? <CheckCircle2 className="h-3.5 w-3.5" />
                    : <Circle className="h-3.5 w-3.5" />
                  }
                  {isCompleted ? 'Completed' : 'Mark done'}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
