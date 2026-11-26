export type UserRole = 'teacher' | 'student';
export type QuestionType = 'multiple_choice' | 'true_false';
export type StudyMode = 'exam' | 'true_false_game' | 'flashcards';
export type AppView =
  | 'home'
  | 'scanner'
  | 'builder'
  | 'exam'
  | 'games'
  | 'subjects'
  | 'agenda'
  | 'community'
  | 'progress';

export const BLUEPRINT_LIMITS = {
  MIN_TITLE_LENGTH: 2,
  MAX_TITLE_LENGTH: 120,
  MIN_SUBJECT_LENGTH: 2,
  MAX_SUBJECT_LENGTH: 60,
  MAX_DESC_LENGTH: 400,
  MAX_AUTHOR_NAME_LENGTH: 80,
  MAX_QUESTIONS: 50,
  MAX_COMMENT_LENGTH: 500,
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  SHARE_CODE_REGEX: /^[A-Z0-9]+$/,
} as const;

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Quiz {
  id: string;
  title: string;
  subject: string;
  description: string;
  authorId: string;
  authorName: string;
  shareCode: string;
  isPublic: boolean;
  questionCount: number;
  questions: QuizQuestion[];
  likesCount: number;
  playsCount: number;
  createdAtMs: number;
  updatedAtMs: number;
  isStarterSample?: boolean;
}

export interface QuizInput {
  title: string;
  subject: string;
  description: string;
  isPublic: boolean;
  questions: QuizQuestion[];
}

export interface QuizComment {
  id: string;
  quizId: string;
  quizIsPublic: boolean;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  text: string;
  createdAtMs: number;
}

export interface Attempt {
  id: string;
  quizId: string;
  quizTitle: string;
  quizSubject: string;
  quizIsPublic: boolean;
  userId: string;
  userName: string;
  mode: StudyMode;
  score: number;
  correctCount: number;
  totalCount: number;
  streakMax: number;
  durationSeconds: number;
  createdAtMs: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
}

export type ReminderLeadMinutes = 0 | 10 | 30 | 60 | 1440;

export interface AgendaItem {
  id: string;
  userId: string;
  title: string;
  description: string;
  scheduledAtMs: number;
  reminderEnabled: boolean;
  reminderMinutesBefore: ReminderLeadMinutes;
  completed: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AgendaItemInput {
  title: string;
  description: string;
  scheduledAtMs: number;
  reminderEnabled: boolean;
  reminderMinutesBefore: ReminderLeadMinutes;
  completed?: boolean;
}

export interface MonthlySubjectScore {
  monthKey: string;
  monthLabel: string;
  scorePct: number;
  evaluatedAtMs: number;
}

export interface SubjectPlanRecord {
  id: string;
  userId: string;
  subject: string;
  knowledgePct: number;
  streakDays: number;
  lastStudiedDate: string;
  studyGoalMinutes: number;
  reminderEnabled: boolean;
  reminderTime: string;
  lastMonthlyEvalAtMs: number;
  monthlyHistory: MonthlySubjectScore[];
  updatedAtMs: number;
}
