export type GoalPeriod = 'daily' | 'milestone' | 'monthly' | 'annually';

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
  createdAt: number;
}

export interface Identity {
  id: string;
  name: string;           // e.g. "Software Architect"
  role: string;           // e.g. "Master Systems Engineer"
  motto: string;          // e.g. "I am someone who builds reliable, high-impact software every day."
  color: string;          // Hex / CSS color class
  icon: string;           // Icon identifier
  createdAt: string;
}

export interface Goal {
  id: string;
  identityId: string;
  title: string;
  period: GoalPeriod;
  targetMinutes: number;   // Daily focus target minutes (0 for non-daily goals; non-daily tracks prep minutes)
  currentMinutes: number;
  targetSessions: number;  // Daily focus target sessions (0 for non-daily goals)
  currentSessions: number;
  targetValue?: number;    // Optional outcome metric target, e.g. 100 for exam score 100
  currentValue?: number;   // Optional current/final outcome value, e.g. 85 -> 100
  valueUnit?: string;      // Optional unit label, e.g. "Skor", "Poin", "%"
  deadlineDate?: string;   // Optional target/exam date YYYY-MM-DD
  year?: number;           // For annually/monthly goals, e.g. 2026
  month?: number;          // For monthly goals, e.g. 11
  date?: string;           // For daily goals, YYYY-MM-DD
  completed: boolean;
  completedAt?: string;    // ISO timestamp when goal was achieved
  achievementNote?: string;// Final result/reflection note when completed
  notes?: string;
  subtasks?: SubTask[];
  createdAt: string;
}

export interface AchievedGoalRecord {
  id: string;
  goalId: string;
  identityId: string;
  title: string;
  period: GoalPeriod;
  targetMinutes: number;
  achievedMinutes: number;
  targetSessions: number;
  achievedSessions: number;
  targetValue?: number;
  achievedValue?: number;
  valueUnit?: string;
  achievementNote?: string;
  dateStr: string;         // Effective YYYY-MM-DD (daily cycle) or YYYY-MM / YYYY
  completedAt: string;     // ISO timestamp
  notes?: string;
  xpBonusAwarded: number;
  goldBonusAwarded: number;
}
