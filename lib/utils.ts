// lib/utils.ts
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { Category } from '@prisma/client';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getCategoryColor(category: Category): string {
  switch (category) {
    case Category.WEAK:
      return 'text-rose-500';
    case Category.AVERAGE:
      return 'text-amber-500';
    case Category.STRONG:
      return 'text-emerald-500';
  }
}

export function getCategoryBg(category: Category): string {
  switch (category) {
    case Category.WEAK:
      return 'bg-rose-500/10 text-rose-500 border-rose-500/20';
    case Category.AVERAGE:
      return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
    case Category.STRONG:
      return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
  }
}

export function getCategoryLabel(category: Category): string {
  switch (category) {
    case Category.WEAK:
      return 'Needs Work';
    case Category.AVERAGE:
      return 'Average';
    case Category.STRONG:
      return 'Strong';
  }
}

export function formatPercentage(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function getGradeFromPercentage(percentage: number): string {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B+';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C';
  if (percentage >= 40) return 'D';
  return 'F';
}

export function parseCSV(text: string): Array<{ subject: string; marks: number; maxMarks?: number }> {
  const lines = text.trim().split('\n');
  const results = [];

  // Skip header if present
  const startIdx = lines[0].toLowerCase().includes('subject') ? 1 : 0;

  for (let i = startIdx; i < lines.length; i++) {
    const parts = lines[i].split(',').map(p => p.trim());
    if (parts.length >= 2) {
      const subject = parts[0];
      const marks = parseFloat(parts[1]);
      const maxMarks = parts[2] ? parseFloat(parts[2]) : 100;

      if (subject && !isNaN(marks)) {
        results.push({ subject, marks, maxMarks });
      }
    }
  }

  return results;
}

export function generateCSVTemplate(): string {
  return `Subject,Marks,Max Marks
Mathematics,72,100
Physics,45,100
Chemistry,83,100
English,65,100
History,55,100`;
}
