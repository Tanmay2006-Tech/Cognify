// types/index.ts
import { Category, RecommendationType, Priority } from '@prisma/client';

export type { Category, RecommendationType, Priority };

export interface MarksEntryWithRecommendations {
  id: string;
  subject: string;
  marks: number;
  maxMarks: number;
  percentage: number;
  category: Category;
  exam?: string | null;
  semester?: string | null;
  createdAt: Date;
  recommendations: RecommendationData[];
}

export interface RecommendationData {
  id: string;
  type: RecommendationType;
  title: string;
  description: string;
  priority: Priority;
  estimatedTime?: string | null;
  resources?: ResourceLink[] | null;
  completed: boolean;
}

export interface ResourceLink {
  title: string;
  url: string;
  type: 'video' | 'article' | 'practice';
}

export interface DashboardStats {
  totalSubjects: number;
  weakCount: number;
  averageCount: number;
  strongCount: number;
  overallAverage: number;
  improvement: number;
  studyStreak: number;
}

export interface ChartDataPoint {
  subject: string;
  marks: number;
  percentage: number;
  category: Category;
}

export interface WeeklyData {
  week: string;
  average: number;
  weak: number;
  strong: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PredictionFactor {
  name: string;
  impact: number;
  direction: 'up' | 'down';
}

export interface StudyPredictionPayload {
  recommendedHoursPerWeek: number;
  expectedScoreImprovement: number;
  riskProbability: number;
  confidence: number;
  riskLevel: 'low' | 'medium' | 'high';
  priority: Priority;
  factors: PredictionFactor[];
  explainability: string;
}
