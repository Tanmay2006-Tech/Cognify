// lib/analysis.ts
import { Category, RecommendationType, Priority } from '@prisma/client';

export interface SubjectMark {
  subject: string;
  marks: number;
  maxMarks?: number;
}

export interface AnalysisResult {
  subject: string;
  marks: number;
  maxMarks: number;
  percentage: number;
  category: Category;
  recommendations: RecommendationItem[];
}

export interface RecommendationItem {
  type: RecommendationType;
  title: string;
  description: string;
  priority: Priority;
  estimatedTime: string;
  resources: ResourceLink[];
}

export interface ResourceLink {
  title: string;
  url: string;
  type: 'video' | 'article' | 'practice';
}

// ─── Category Classification ──────────────────────────────
export function classifySubject(percentage: number): Category {
  if (percentage < 50) return Category.WEAK;
  if (percentage <= 75) return Category.AVERAGE;
  return Category.STRONG;
}

// ─── Rule-Based Recommendation Engine ────────────────────
const SUBJECT_RESOURCES: Record<string, ResourceLink[]> = {
  mathematics: [
    { title: 'Khan Academy Math', url: 'https://khanacademy.org/math', type: 'video' },
    { title: 'Paul\'s Online Math Notes', url: 'https://tutorial.math.lamar.edu', type: 'article' },
    { title: 'Brilliant.org Problems', url: 'https://brilliant.org/mathematics', type: 'practice' },
  ],
  physics: [
    { title: 'Physics Classroom', url: 'https://physicsclassroom.com', type: 'article' },
    { title: 'MIT OpenCourseWare Physics', url: 'https://ocw.mit.edu/physics', type: 'video' },
    { title: 'PhET Simulations', url: 'https://phet.colorado.edu', type: 'practice' },
  ],
  chemistry: [
    { title: 'Khan Academy Chemistry', url: 'https://khanacademy.org/chemistry', type: 'video' },
    { title: 'ChemLibreTexts', url: 'https://chem.libretexts.org', type: 'article' },
    { title: 'Royal Society of Chemistry', url: 'https://learn.rsc.org', type: 'practice' },
  ],
  biology: [
    { title: 'Khan Academy Biology', url: 'https://khanacademy.org/biology', type: 'video' },
    { title: 'Biology Online', url: 'https://biologyonline.com', type: 'article' },
    { title: 'CrashCourse Biology', url: 'https://youtube.com/crashcourse', type: 'video' },
  ],
  english: [
    { title: 'Purdue OWL Writing Lab', url: 'https://owl.purdue.edu', type: 'article' },
    { title: 'Grammarly Handbook', url: 'https://grammarly.com/handbook', type: 'article' },
    { title: 'ReadTheory Reading Practice', url: 'https://readtheory.org', type: 'practice' },
  ],
  history: [
    { title: 'Khan Academy History', url: 'https://khanacademy.org/history', type: 'video' },
    { title: 'Crash Course History', url: 'https://youtube.com/crashcourse', type: 'video' },
    { title: 'JSTOR Open Access', url: 'https://jstor.org', type: 'article' },
  ],
  computer_science: [
    { title: 'CS50 by Harvard', url: 'https://cs50.harvard.edu', type: 'video' },
    { title: 'freeCodeCamp', url: 'https://freecodecamp.org', type: 'practice' },
    { title: 'GeeksforGeeks', url: 'https://geeksforgeeks.org', type: 'article' },
  ],
};

function getResources(subject: string): ResourceLink[] {
  const normalized = subject.toLowerCase().replace(/\s+/g, '_');
  for (const [key, resources] of Object.entries(SUBJECT_RESOURCES)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return resources;
    }
  }
  // Generic fallback resources
  return [
    { title: 'Khan Academy', url: `https://khanacademy.org`, type: 'video' },
    { title: 'Coursera Free Courses', url: 'https://coursera.org', type: 'video' },
    { title: 'MIT OpenCourseWare', url: 'https://ocw.mit.edu', type: 'article' },
  ];
}

export function generateRecommendations(
  subject: string,
  percentage: number,
  category: Category
): RecommendationItem[] {
  const resources = getResources(subject);
  const recommendations: RecommendationItem[] = [];

  if (category === Category.WEAK) {
    recommendations.push(
      {
        type: RecommendationType.VIDEO,
        title: `${subject} Fundamentals Crash Course`,
        description: `Your score of ${percentage.toFixed(1)}% indicates gaps in core concepts. Start with foundational video lectures to rebuild understanding from the ground up.`,
        priority: Priority.HIGH,
        estimatedTime: '3-4 hours/week',
        resources: resources.filter(r => r.type === 'video'),
      },
      {
        type: RecommendationType.EXERCISE,
        title: 'Daily Practice Problems',
        description: `Consistent daily practice is critical. Aim for 20-30 problems daily focusing on basic to intermediate difficulty to build confidence and fluency.`,
        priority: Priority.HIGH,
        estimatedTime: '45 min/day',
        resources: resources.filter(r => r.type === 'practice'),
      },
      {
        type: RecommendationType.REVISION,
        title: 'Concept Map & Notes Review',
        description: 'Create a visual concept map linking all major topics. Identify which specific chapters need the most attention and schedule focused revision sessions.',
        priority: Priority.MEDIUM,
        estimatedTime: '2 hours/week',
        resources: resources.filter(r => r.type === 'article'),
      },
      {
        type: RecommendationType.ASSESSMENT,
        title: 'Weekly Self-Assessment Tests',
        description: 'Take a timed practice test every week to track improvement. Review all mistakes immediately and note recurring error patterns.',
        priority: Priority.MEDIUM,
        estimatedTime: '1.5 hours/week',
        resources: [],
      }
    );
  } else if (category === Category.AVERAGE) {
    recommendations.push(
      {
        type: RecommendationType.PRACTICE,
        title: 'Advanced Problem Solving',
        description: `You have a solid foundation at ${percentage.toFixed(1)}%. Focus on higher-difficulty problems and exam-style questions to push past the 75% threshold.`,
        priority: Priority.HIGH,
        estimatedTime: '2-3 hours/week',
        resources: resources.filter(r => r.type === 'practice'),
      },
      {
        type: RecommendationType.READING,
        title: 'Deep Dive into Weak Sub-topics',
        description: 'Identify which specific sub-topics within the subject pull your score down. Use targeted readings and exercises to strengthen these areas.',
        priority: Priority.MEDIUM,
        estimatedTime: '2 hours/week',
        resources: resources.filter(r => r.type === 'article'),
      },
      {
        type: RecommendationType.VIDEO,
        title: 'Exam Strategy & Time Management',
        description: 'Watch lectures on effective exam techniques and time allocation strategies. Learning when to move on is as important as knowing the material.',
        priority: Priority.LOW,
        estimatedTime: '1 hour/week',
        resources: resources.filter(r => r.type === 'video'),
      }
    );
  } else {
    recommendations.push(
      {
        type: RecommendationType.PRACTICE,
        title: 'Olympiad & Competition Problems',
        description: `Excellent work at ${percentage.toFixed(1)}%! Challenge yourself with competition-level problems to reach mastery and maintain your edge.`,
        priority: Priority.MEDIUM,
        estimatedTime: '2 hours/week',
        resources: resources.filter(r => r.type === 'practice'),
      },
      {
        type: RecommendationType.READING,
        title: 'Explore Advanced Topics',
        description: 'Go beyond the curriculum. Explore advanced topics and real-world applications to develop a deeper, more nuanced understanding of the subject.',
        priority: Priority.LOW,
        estimatedTime: '1-2 hours/week',
        resources: resources.filter(r => r.type === 'article'),
      }
    );
  }

  return recommendations;
}

// ─── Full Analysis ────────────────────────────────────────
export function analyzeSubjects(subjects: SubjectMark[]): AnalysisResult[] {
  return subjects.map(({ subject, marks, maxMarks = 100 }) => {
    const percentage = (marks / maxMarks) * 100;
    const category = classifySubject(percentage);
    const recommendations = generateRecommendations(subject, percentage, category);

    return {
      subject,
      marks,
      maxMarks,
      percentage,
      category,
      recommendations,
    };
  });
}

// ─── Summary Stats ────────────────────────────────────────
export function generateSummaryStats(results: AnalysisResult[]) {
  const total = results.length;
  const weak = results.filter(r => r.category === Category.WEAK).length;
  const average = results.filter(r => r.category === Category.AVERAGE).length;
  const strong = results.filter(r => r.category === Category.STRONG).length;
  const avgPercentage = results.reduce((sum, r) => sum + r.percentage, 0) / total;

  return {
    total,
    weak,
    average,
    strong,
    avgPercentage,
    overallCategory: classifySubject(avgPercentage),
    highPriorityCount: results.filter(r => r.category === Category.WEAK).length,
  };
}

// ─── Study Plan Generator ─────────────────────────────────
export interface StudyPlanItem {
  subject: string;
  hoursPerWeek: number;
  priority: string;
  focusAreas: string[];
}

export function generateStudyPlan(results: AnalysisResult[]): StudyPlanItem[] {
  const sorted = [...results].sort((a, b) => a.percentage - b.percentage);

  return sorted.map(result => {
    let hoursPerWeek: number;
    let focusAreas: string[];

    if (result.category === Category.WEAK) {
      hoursPerWeek = 8;
      focusAreas = ['Concept fundamentals', 'Basic problem solving', 'Formula memorization', 'Past exam review'];
    } else if (result.category === Category.AVERAGE) {
      hoursPerWeek = 5;
      focusAreas = ['Advanced problems', 'Speed improvement', 'Weak chapter focus', 'Mock tests'];
    } else {
      hoursPerWeek = 2;
      focusAreas = ['Maintenance practice', 'Competition problems', 'Peer teaching'];
    }

    return {
      subject: result.subject,
      hoursPerWeek,
      priority: result.category === Category.WEAK ? 'High' : result.category === Category.AVERAGE ? 'Medium' : 'Low',
      focusAreas,
    };
  });
}
