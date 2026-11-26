/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { BellRing, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AgendaView } from './components/AgendaView';
import { CommunityView } from './components/CommunityView';
import { CompanionRoamer } from './components/CompanionRoamer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExamPlayer } from './components/ExamPlayer';
import { Header } from './components/Header';
import { HomeDashboard } from './components/HomeDashboard';
import { NoteScannerView } from './components/NoteScannerView';
import { ProgressView } from './components/ProgressView';
import { QuizBuilder } from './components/QuizBuilder';
import { StudyGamesView } from './components/StudyGamesView';
import { SubjectsView } from './components/SubjectsView';
import {
  CompanionId,
  CompanionMood,
  CompanionSituation,
  getCompanionById,
  getPhraseForSituation,
} from './data/companions';
import { STARTER_QUIZZES } from './data/starterQuizzes';
import { buildSubjectQuiz, normalizeSubjectKey } from './data/subjectBank';
import { auth, googleProvider } from './lib/firebase';
import {
  cloneQuizToAccount,
  deleteAgendaItem,
  deleteQuiz,
  ensureUserProfile,
  incrementQuizPlays,
  makeSubjectPlanDocId,
  recordAttempt,
  saveAgendaItem,
  saveAgendaTitle,
  saveQuiz,
  subscribeAgendaItems,
  subscribeAgendaTitle,
  subscribeMyAttempts,
  subscribeMyQuizzes,
  subscribePublicAttempts,
  subscribePublicQuizzes,
  subscribeSubjectPlans,
  toggleAgendaItemCompleted,
  updateUserRole,
  upsertSubjectPlan,
} from './services/firestoreService';
import {
  AgendaItem,
  AgendaItemInput,
  AppView,
  Attempt,
  Quiz,
  QuizInput,
  QuizQuestion,
  StudyMode,
  SubjectPlanRecord,
  UserProfile,
  UserRole,
} from './types/quiz';

const COMPANION_STORAGE_KEY = 'eduquiz_companion_id';
const LOCAL_AGENDA_TITLE_KEY = 'eduquiz_agenda_title';
const LOCAL_AGENDA_ITEMS_KEY = 'eduquiz_agenda_items';
const LOCAL_SUBJECT_PLANS_KEY = 'eduquiz_subject_plans';
const LOCAL_CUSTOM_SUBJECTS_KEY = 'eduquiz_custom_subjects';

function readStoredCompanionId(): CompanionId {
  try {
    const val = window.localStorage.getItem(COMPANION_STORAGE_KEY);
    if (val === 'kira' || val === 'pati' || val === 'pokitoski') {
      return val;
    }
  } catch {
    // ignore storage errors
  }
  return 'kira';
}

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

function getTodayDateString(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function getYesterdayDateString(): string {
  const d = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function computeNextStreak(currentStreak: number, lastStudiedDate: string): number {
  const today = getTodayDateString();
  if (lastStudiedDate === today) {
    return Math.max(1, currentStreak);
  }
  if (lastStudiedDate === getYesterdayDateString()) {
    return Math.max(1, currentStreak + 1);
  }
  return 1;
}

function moodForSituation(situation: CompanionSituation): CompanionMood {
  switch (situation) {
    case 'correct':
    case 'streak':
    case 'exam_pass':
    case 'game_win':
    case 'scan_done':
    case 'saved':
      return 'celebrate';
    case 'mistake':
    case 'exam_retry':
      return 'encourage';
    case 'scanning':
      return 'curious';
    default:
      return 'idle';
  }
}

function EduQuizApp() {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [currentView, setCurrentView] = useState<AppView>('home');
  const [myQuizzes, setMyQuizzes] = useState<Quiz[]>([]);
  const [publicQuizzes, setPublicQuizzes] = useState<Quiz[]>([]);
  const [scannedLocalQuizzes, setScannedLocalQuizzes] = useState<Quiz[]>([]);
  const [myAttempts, setMyAttempts] = useState<Attempt[]>([]);
  const [publicAttempts, setPublicAttempts] = useState<Attempt[]>([]);

  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [examPlayerMode, setExamPlayerMode] = useState<'practice' | 'evaluation'>('practice');
  const [gameQuiz, setGameQuiz] = useState<Quiz | null>(null);
  const [gameInitialMode, setGameInitialMode] = useState<'true_false_game' | 'flashcards'>(
    'true_false_game'
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Integrated Study Companion State
  const [companionId, setCompanionId] = useState<CompanionId>(() => readStoredCompanionId());
  const [companionMood, setCompanionMood] = useState<CompanionMood>('idle');
  const [companionMessage, setCompanionMessage] = useState<string>(
    () => getCompanionById(readStoredCompanionId()).greeting
  );
  const [reactionKey, setReactionKey] = useState(0);
  const [celebrationSignal, setCelebrationSignal] = useState(0);
  const moodTimeoutRef = useRef<number | null>(null);

  // Mi Agenda State (Firestore when signed in, localStorage when guest)
  const [agendaTitle, setAgendaTitle] = useState<string>(() => {
    try {
      return window.localStorage.getItem(LOCAL_AGENDA_TITLE_KEY) || 'Mi Agenda';
    } catch {
      return 'Mi Agenda';
    }
  });
  const [localAgendaItems, setLocalAgendaItems] = useState<AgendaItem[]>(() =>
    readLocalJson<AgendaItem[]>(LOCAL_AGENDA_ITEMS_KEY, [])
  );
  const [cloudAgendaItems, setCloudAgendaItems] = useState<AgendaItem[]>([]);
  const [activeReminderBanner, setActiveReminderBanner] = useState<{
    id: string;
    title: string;
    description: string;
    timeText: string;
  } | null>(null);
  const notifiedIdsRef = useRef<Set<string>>(new Set());
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? window.Notification.permission
      : 'unsupported'
  );

  // Materias a Mejorar State
  const [localSubjectPlans, setLocalSubjectPlans] = useState<SubjectPlanRecord[]>(() =>
    readLocalJson<SubjectPlanRecord[]>(LOCAL_SUBJECT_PLANS_KEY, [])
  );
  const [cloudSubjectPlans, setCloudSubjectPlans] = useState<SubjectPlanRecord[]>([]);
  const [customSubjects, setCustomSubjects] = useState<string[]>(() =>
    readLocalJson<string[]>(LOCAL_CUSTOM_SUBJECTS_KEY, [])
  );
  const [pendingSubjectEval, setPendingSubjectEval] = useState<{
    subject: string;
    isMonthly: boolean;
    returnToSubjects: boolean;
  } | null>(null);
  const [lastEvaluatedSummary, setLastEvaluatedSummary] = useState<{
    subject: string;
    scorePct: number;
    isMonthly: boolean;
  } | null>(null);

  const activeAgendaItems = userProfile ? cloudAgendaItems : localAgendaItems;
  const activeSubjectPlans = userProfile ? cloudSubjectPlans : localSubjectPlans;

  const triggerCompanionSituation = useCallback(
    (situation: CompanionSituation, customMessage?: string) => {
      if (moodTimeoutRef.current) {
        window.clearTimeout(moodTimeoutRef.current);
      }
      const nextMood = moodForSituation(situation);
      setCompanionMood(nextMood);
      setReactionKey((prev) => prev + 1);
      setCompanionMessage((prevMsg) =>
        customMessage || getPhraseForSituation(situation, companionId, prevMsg)
      );

      // Signal rare celebration roamer only on key achievements (throttled internally to be rare)
      if (situation === 'exam_pass' || situation === 'game_win' || situation === 'streak') {
        setCelebrationSignal((prev) => prev + 1);
      }

      if (nextMood === 'celebrate' || nextMood === 'encourage') {
        moodTimeoutRef.current = window.setTimeout(() => {
          setCompanionMood('idle');
        }, 5000);
      }
    },
    [companionId]
  );

  useEffect(() => {
    return () => {
      if (moodTimeoutRef.current) {
        window.clearTimeout(moodTimeoutRef.current);
      }
    };
  }, []);

  const handleSelectCompanion = useCallback((id: CompanionId) => {
    setCompanionId(id);
    try {
      window.localStorage.setItem(COMPANION_STORAGE_KEY, id);
    } catch {
      // ignore storage errors
    }
    const chosen = getCompanionById(id);
    if (moodTimeoutRef.current) {
      window.clearTimeout(moodTimeoutRef.current);
    }
    setCompanionMood('celebrate');
    setReactionKey((prev) => prev + 1);
    setCompanionMessage(chosen.greeting);
    moodTimeoutRef.current = window.setTimeout(() => {
      setCompanionMood('idle');
    }, 4500);
  }, []);

  const handleTapCompanion = useCallback(() => {
    triggerCompanionSituation('tap');
  }, [triggerCompanionSituation]);

  const handleNavigate = useCallback(
    (view: AppView) => {
      setCurrentView(view);
      if (view !== 'games') {
        setGameQuiz(null);
        setGameInitialMode('true_false_game');
      }
      if (view !== 'exam') {
        setPendingSubjectEval(null);
      }
      if (view === 'home') triggerCompanionSituation('welcome');
      else if (view === 'games') triggerCompanionSituation('game_start');
      else if (view === 'community') triggerCompanionSituation('community');
      else if (view === 'progress') triggerCompanionSituation('progress');
      else if (view === 'builder') triggerCompanionSituation('building');
      else if (view === 'agenda') {
        triggerCompanionSituation(
          'welcome',
          'Organiza tus actividades y recordatorios aquí para que nada se te olvide.'
        );
      } else if (view === 'subjects') {
        triggerCompanionSituation(
          'welcome',
          'Elige una materia para evaluar tu nivel y fortalecer tu racha diaria.'
        );
      } else if (view === 'scanner') {
        triggerCompanionSituation(
          'welcome',
          'Sube un PDF o toma una foto de tus apuntes y los convertimos en actividades de estudio.'
        );
      }
    },
    [triggerCompanionSituation]
  );

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUserProfile(null);
        setMyQuizzes([]);
        setPublicQuizzes([]);
        setMyAttempts([]);
        setPublicAttempts([]);
        setCloudAgendaItems([]);
        setCloudSubjectPlans([]);
        setAuthLoading(false);
        return;
      }

      try {
        const profile = await ensureUserProfile(firebaseUser, 'teacher');
        setUserProfile(profile);
      } catch (err) {
        console.error('Error loading user profile:', err);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubAuth();
  }, []);

  // Only attach Firestore onSnapshot listeners when authenticated
  useEffect(() => {
    if (!userProfile) return;

    const unsubMyQuizzes = subscribeMyQuizzes(userProfile.uid, setMyQuizzes);
    const unsubPublicQuizzes = subscribePublicQuizzes(setPublicQuizzes);
    const unsubMyAttempts = subscribeMyAttempts(userProfile.uid, setMyAttempts);
    const unsubPublicAttempts = subscribePublicAttempts(setPublicAttempts);
    const unsubAgenda = subscribeAgendaItems(userProfile.uid, setCloudAgendaItems);
    const unsubAgendaTitle = subscribeAgendaTitle(userProfile.uid, setAgendaTitle);
    const unsubSubjects = subscribeSubjectPlans(userProfile.uid, setCloudSubjectPlans);

    return () => {
      unsubMyQuizzes();
      unsubPublicQuizzes();
      unsubMyAttempts();
      unsubPublicAttempts();
      unsubAgenda();
      unsubAgendaTitle();
      unsubSubjects();
    };
  }, [userProfile]);

  // Background Agenda Reminder Checker (runs every 15s)
  useEffect(() => {
    const checkReminders = () => {
      const now = Date.now();
      for (const item of activeAgendaItems) {
        if (item.completed || !item.reminderEnabled) continue;
        const triggerAt = item.scheduledAtMs - item.reminderMinutesBefore * 60_000;
        const isWithinWindow = now >= triggerAt && now <= item.scheduledAtMs + 24 * 60 * 60 * 1000;
        const notifyKey = `${item.id}_${item.scheduledAtMs}_${item.reminderMinutesBefore}`;

        if (isWithinWindow && !notifiedIdsRef.current.has(notifyKey)) {
          notifiedIdsRef.current.add(notifyKey);
          const timeText = new Date(item.scheduledAtMs).toLocaleString('es-MX', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          });

          setActiveReminderBanner({
            id: item.id,
            title: item.title,
            description: item.description,
            timeText,
          });

          if (
            typeof window !== 'undefined' &&
            'Notification' in window &&
            window.Notification.permission === 'granted'
          ) {
            try {
              new window.Notification(`Recordatorio · ${agendaTitle}`, {
                body: `${item.title} (${timeText})`,
              });
            } catch {
              // Ignore browser notification errors in restricted contexts
            }
          }
        }
      }
    };

    checkReminders();
    const timer = window.setInterval(checkReminders, 15_000);
    return () => window.clearInterval(timer);
  }, [activeAgendaItems, agendaTitle]);

  const handleRequestNotifications = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return;
    }
    try {
      const result = await window.Notification.requestPermission();
      setNotificationPermission(result);
    } catch {
      // Ignore permission rejection
    }
  }, []);

  const handleTriggerTestReminder = useCallback(() => {
    const timeText = new Date().toLocaleTimeString('es-MX', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setActiveReminderBanner({
      id: 'test',
      title: `Recordatorio de prueba (${agendaTitle})`,
      description: 'Así aparecerán tus alertas cuando llegue la hora de una actividad programada.',
      timeText,
    });
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'granted'
    ) {
      try {
        new window.Notification(`Recordatorio · ${agendaTitle}`, {
          body: 'Notificación de prueba activa correctamente.',
        });
      } catch {
        // Ignore browser notification errors
      }
    }
  }, [agendaTitle]);

  const handleUpdateAgendaTitle = useCallback(
    async (newTitle: string) => {
      const cleaned = newTitle.trim().slice(0, 80) || 'Mi Agenda';
      setAgendaTitle(cleaned);
      try {
        window.localStorage.setItem(LOCAL_AGENDA_TITLE_KEY, cleaned);
      } catch {
        // ignore
      }
      if (userProfile) {
        await saveAgendaTitle(userProfile.uid, cleaned);
      }
    },
    [userProfile]
  );

  const handleSaveAgendaItem = useCallback(
    async (input: AgendaItemInput, existingItem?: AgendaItem | null) => {
      if (userProfile) {
        await saveAgendaItem(userProfile.uid, input, existingItem);
        return;
      }

      const now = Date.now();
      setLocalAgendaItems((prev) => {
        let next: AgendaItem[];
        if (existingItem) {
          next = prev.map((item) =>
            item.id === existingItem.id
              ? {
                  ...item,
                  title: input.title,
                  description: input.description,
                  scheduledAtMs: input.scheduledAtMs,
                  reminderEnabled: input.reminderEnabled,
                  reminderMinutesBefore: input.reminderMinutesBefore,
                  updatedAtMs: now,
                }
              : item
          );
        } else {
          const created: AgendaItem = {
            id: `ag_local_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            userId: 'local-guest',
            title: input.title,
            description: input.description,
            scheduledAtMs: input.scheduledAtMs,
            reminderEnabled: input.reminderEnabled,
            reminderMinutesBefore: input.reminderMinutesBefore,
            completed: false,
            createdAtMs: now,
            updatedAtMs: now,
          };
          next = [...prev, created];
        }
        next.sort((a, b) => a.scheduledAtMs - b.scheduledAtMs);
        writeLocalJson(LOCAL_AGENDA_ITEMS_KEY, next);
        return next;
      });
    },
    [userProfile]
  );

  const handleToggleAgendaCompleted = useCallback(
    async (item: AgendaItem, completed: boolean) => {
      if (userProfile) {
        await toggleAgendaItemCompleted(item, completed);
        return;
      }
      setLocalAgendaItems((prev) => {
        const next = prev.map((el) =>
          el.id === item.id ? { ...el, completed, updatedAtMs: Date.now() } : el
        );
        writeLocalJson(LOCAL_AGENDA_ITEMS_KEY, next);
        return next;
      });
    },
    [userProfile]
  );

  const handleDeleteAgendaItem = useCallback(
    async (itemId: string) => {
      if (userProfile) {
        await deleteAgendaItem(itemId);
        return;
      }
      setLocalAgendaItems((prev) => {
        const next = prev.filter((el) => el.id !== itemId);
        writeLocalJson(LOCAL_AGENDA_ITEMS_KEY, next);
        return next;
      });
    },
    [userProfile]
  );

  const handleSaveSubjectPlan = useCallback(
    async (
      subject: string,
      patch: Partial<Omit<SubjectPlanRecord, 'id' | 'userId' | 'subject' | 'updatedAtMs'>>
    ) => {
      const targetKey = normalizeSubjectKey(subject);
      const current = activeSubjectPlans.find(
        (p) => normalizeSubjectKey(p.subject) === targetKey
      );
      const merged: Omit<SubjectPlanRecord, 'id' | 'userId' | 'updatedAtMs'> = {
        subject,
        knowledgePct: patch.knowledgePct ?? current?.knowledgePct ?? 0,
        streakDays: patch.streakDays ?? current?.streakDays ?? 0,
        lastStudiedDate: patch.lastStudiedDate ?? current?.lastStudiedDate ?? '',
        studyGoalMinutes: patch.studyGoalMinutes ?? current?.studyGoalMinutes ?? 15,
        reminderEnabled: patch.reminderEnabled ?? current?.reminderEnabled ?? false,
        reminderTime: patch.reminderTime ?? current?.reminderTime ?? '17:00',
        lastMonthlyEvalAtMs: patch.lastMonthlyEvalAtMs ?? current?.lastMonthlyEvalAtMs ?? 0,
        monthlyHistory: patch.monthlyHistory ?? current?.monthlyHistory ?? [],
      };

      if (userProfile) {
        await upsertSubjectPlan(userProfile.uid, merged);
        return;
      }

      setLocalSubjectPlans((prev) => {
        const idx = prev.findIndex((p) => normalizeSubjectKey(p.subject) === targetKey);
        const record: SubjectPlanRecord = {
          id: makeSubjectPlanDocId('local', subject),
          userId: 'local-guest',
          updatedAtMs: Date.now(),
          ...merged,
        };
        const next = idx >= 0 ? prev.map((p, i) => (i === idx ? record : p)) : [...prev, record];
        writeLocalJson(LOCAL_SUBJECT_PLANS_KEY, next);
        return next;
      });
    },
    [activeSubjectPlans, userProfile]
  );

  const handleAddCustomSubject = useCallback((subjectName: string) => {
    const clean = subjectName.trim().slice(0, 60);
    if (!clean) return;
    setCustomSubjects((prev) => {
      const exists = prev.some((s) => normalizeSubjectKey(s) === normalizeSubjectKey(clean));
      if (exists) return prev;
      const next = [...prev, clean];
      writeLocalJson(LOCAL_CUSTOM_SUBJECTS_KEY, next);
      return next;
    });
  }, []);

  const handleCompleteStudyTimer = useCallback(
    async (subject: string, minutesCompleted: number) => {
      const targetKey = normalizeSubjectKey(subject);
      const existing = activeSubjectPlans.find(
        (p) => normalizeSubjectKey(p.subject) === targetKey
      );
      const nextStreak = computeNextStreak(
        existing?.streakDays ?? 0,
        existing?.lastStudiedDate ?? ''
      );
      await handleSaveSubjectPlan(subject, {
        studyGoalMinutes: minutesCompleted,
        streakDays: nextStreak,
        lastStudiedDate: getTodayDateString(),
      });
    },
    [activeSubjectPlans, handleSaveSubjectPlan]
  );

  const handleSignIn = useCallback(async () => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await ensureUserProfile(cred.user, 'teacher');
      setUserProfile(profile);
      setStatusMessage(`Sesión iniciada como ${profile.displayName}.`);
      triggerCompanionSituation('correct', `¡Bienvenido, ${profile.displayName}! Vamos a estudiar.`);
    } catch (err) {
      console.error('Sign in cancelled or failed:', err);
    }
  }, [triggerCompanionSituation]);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
    setCurrentView('home');
    setStatusMessage('Has cerrado sesión correctamente.');
  }, []);

  const handleChangeRole = useCallback(
    async (role: UserRole) => {
      if (!userProfile || userProfile.role === role) return;
      const updated = await updateUserRole(userProfile, role);
      setUserProfile(updated);
      setStatusMessage(
        role === 'teacher' ? 'Modo Profesor activado.' : 'Modo Estudiante activado.'
      );
    },
    [userProfile]
  );

  const handleCreateExam = useCallback(() => {
    setEditingQuiz(null);
    setCurrentView('builder');
    triggerCompanionSituation('building');
  }, [triggerCompanionSituation]);

  const handleEditExam = useCallback(
    (quiz: Quiz) => {
      setEditingQuiz(quiz);
      setCurrentView('builder');
      triggerCompanionSituation('building');
    },
    [triggerCompanionSituation]
  );

  const handleSaveQuiz = useCallback(
    async (input: QuizInput) => {
      let activeUser = userProfile;
      if (!activeUser) {
        const cred = await signInWithPopup(auth, googleProvider);
        activeUser = await ensureUserProfile(cred.user, 'teacher');
        setUserProfile(activeUser);
      }
      await saveQuiz(input, activeUser, editingQuiz);
      setEditingQuiz(null);
      setCurrentView('home');
      setStatusMessage(
        editingQuiz && !editingQuiz.isStarterSample
          ? `Examen "${input.title}" actualizado correctamente.`
          : `Examen "${input.title}" guardado en tu historial.`
      );
      triggerCompanionSituation('saved');
    },
    [userProfile, editingQuiz, triggerCompanionSituation]
  );

  const handleDeleteExam = useCallback(async (quizId: string) => {
    await deleteQuiz(quizId);
    setStatusMessage('Examen eliminado de tu historial.');
  }, []);

  const handlePlayExam = useCallback(
    (quiz: Quiz, mode: 'practice' | 'evaluation' = 'practice') => {
      setPendingSubjectEval(null);
      setActiveQuiz(quiz);
      setExamPlayerMode(mode);
      setCurrentView('exam');
      triggerCompanionSituation('exam_start');
    },
    [triggerCompanionSituation]
  );

  const handlePlayTrueFalse = useCallback(
    (quiz: Quiz, mode: 'true_false_game' | 'flashcards' = 'true_false_game') => {
      setGameQuiz(quiz);
      setGameInitialMode(mode);
      setCurrentView('games');
      triggerCompanionSituation('game_start');
    },
    [triggerCompanionSituation]
  );

  const handleQuizGeneratedFromNotes = useCallback(
    async (generated: {
      title: string;
      subject: string;
      description: string;
      questions: QuizQuestion[];
    }): Promise<Quiz> => {
      if (userProfile) {
        const newId = await saveQuiz(
          {
            title: generated.title,
            subject: generated.subject,
            description: generated.description,
            isPublic: false,
            questions: generated.questions,
          },
          userProfile
        );
        return {
          id: newId,
          title: generated.title,
          subject: generated.subject,
          description: generated.description,
          authorId: userProfile.uid,
          authorName: userProfile.displayName,
          shareCode: 'APUNTE',
          isPublic: false,
          questionCount: generated.questions.length,
          questions: generated.questions,
          likesCount: 0,
          playsCount: 0,
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        };
      }

      const localQuiz: Quiz = {
        id: `scan_local_${Date.now().toString(36)}`,
        title: generated.title,
        subject: generated.subject,
        description: generated.description,
        authorId: 'local-guest',
        authorName: 'Mis Apuntes',
        shareCode: 'APUNTE',
        isPublic: false,
        questionCount: generated.questions.length,
        questions: generated.questions,
        likesCount: 0,
        playsCount: 0,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
        isStarterSample: true,
      };
      setScannedLocalQuizzes((prev) => [localQuiz, ...prev]);
      return localQuiz;
    },
    [userProfile]
  );

  const combinedGameQuizzes = useMemo(() => {
    const map = new Map<string, Quiz>();
    for (const q of scannedLocalQuizzes) map.set(q.id, q);
    for (const q of myQuizzes) map.set(q.id, q);
    for (const q of publicQuizzes) {
      if (!map.has(q.id)) map.set(q.id, q);
    }
    if (map.size === 0) {
      for (const q of STARTER_QUIZZES) map.set(q.id, q);
    }
    return Array.from(map.values());
  }, [scannedLocalQuizzes, myQuizzes, publicQuizzes]);

  const combinedCommunityQuizzes = useMemo(() => {
    const ids = new Set(publicQuizzes.map((q) => q.id));
    return [...publicQuizzes, ...STARTER_QUIZZES.filter((s) => !ids.has(s.id))];
  }, [publicQuizzes]);

  const allAvailableQuizzes = useMemo(() => {
    const map = new Map<string, Quiz>();
    for (const q of combinedGameQuizzes) map.set(q.id, q);
    for (const q of STARTER_QUIZZES) {
      if (!map.has(q.id)) map.set(q.id, q);
    }
    return Array.from(map.values());
  }, [combinedGameQuizzes]);

  const handleStartSubjectExam = useCallback(
    (subject: string, variant: 'evaluation' | 'monthly' | 'practice') => {
      const subjectQuiz = buildSubjectQuiz(subject, allAvailableQuizzes, variant);
      setPendingSubjectEval({
        subject,
        isMonthly: variant === 'monthly',
        returnToSubjects: true,
      });
      setActiveQuiz(subjectQuiz);
      setExamPlayerMode(variant === 'practice' ? 'practice' : 'evaluation');
      setCurrentView('exam');
      triggerCompanionSituation('exam_start');
    },
    [allAvailableQuizzes, triggerCompanionSituation]
  );

  const handleStartSubjectGame = useCallback(
    (subject: string, mode: 'true_false_game' | 'flashcards') => {
      const subjectQuiz = buildSubjectQuiz(subject, allAvailableQuizzes, 'practice');
      setScannedLocalQuizzes((prev) => {
        const filtered = prev.filter((q) => q.id !== subjectQuiz.id);
        return [subjectQuiz, ...filtered];
      });
      setGameQuiz(subjectQuiz);
      setGameInitialMode(mode);
      setCurrentView('games');
      triggerCompanionSituation('game_start');
    },
    [allAvailableQuizzes, triggerCompanionSituation]
  );

  const handleCompleteExam = useCallback(
    async (result: {
      correctCount: number;
      totalCount: number;
      streakMax: number;
      durationSeconds: number;
      scorePct: number;
    }) => {
      if (pendingSubjectEval) {
        const { subject, isMonthly } = pendingSubjectEval;
        const targetKey = normalizeSubjectKey(subject);
        const existing = activeSubjectPlans.find(
          (p) => normalizeSubjectKey(p.subject) === targetKey
        );
        const nextStreak = computeNextStreak(
          existing?.streakDays ?? 0,
          existing?.lastStudiedDate ?? ''
        );
        const nowMs = Date.now();
        const nowDate = new Date(nowMs);
        const monthKey = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}`;
        const monthLabel = nowDate.toLocaleDateString('es-MX', {
          month: 'short',
          year: 'numeric',
        });

        const existingHistory = existing?.monthlyHistory || [];
        const updatedHistory = [
          ...existingHistory.filter((h) => h.monthKey !== monthKey),
          {
            monthKey,
            monthLabel,
            scorePct: result.scorePct,
            evaluatedAtMs: nowMs,
          },
        ].slice(-36);

        await handleSaveSubjectPlan(subject, {
          knowledgePct: result.scorePct,
          streakDays: nextStreak,
          lastStudiedDate: getTodayDateString(),
          lastMonthlyEvalAtMs: isMonthly
            ? nowMs
            : existing?.lastMonthlyEvalAtMs || nowMs,
          monthlyHistory: updatedHistory,
        });
        setLastEvaluatedSummary({
          subject,
          scorePct: result.scorePct,
          isMonthly,
        });
      }

      if (!activeQuiz || !userProfile || activeQuiz.isStarterSample) return;
      await Promise.all([
        recordAttempt(
          activeQuiz,
          userProfile,
          'exam',
          result.correctCount,
          result.totalCount,
          result.streakMax,
          result.durationSeconds
        ),
        incrementQuizPlays(activeQuiz),
      ]);
    },
    [
      activeQuiz,
      userProfile,
      pendingSubjectEval,
      activeSubjectPlans,
      handleSaveSubjectPlan,
    ]
  );

  const handleRecordGame = useCallback(
    async (
      quiz: Quiz,
      mode: StudyMode,
      correctCount: number,
      totalCount: number,
      streakMax: number,
      durationSeconds: number
    ) => {
      // Also credit daily study streak for the quiz's subject
      if (quiz.subject) {
        const targetKey = normalizeSubjectKey(quiz.subject);
        const existing = activeSubjectPlans.find(
          (p) => normalizeSubjectKey(p.subject) === targetKey
        );
        const nextStreak = computeNextStreak(
          existing?.streakDays ?? 0,
          existing?.lastStudiedDate ?? ''
        );
        await handleSaveSubjectPlan(quiz.subject, {
          streakDays: nextStreak,
          lastStudiedDate: getTodayDateString(),
        });
      }

      if (!userProfile || quiz.isStarterSample) return;
      await Promise.all([
        recordAttempt(
          quiz,
          userProfile,
          mode,
          correctCount,
          totalCount,
          streakMax,
          durationSeconds
        ),
        incrementQuizPlays(quiz),
      ]);
    },
    [userProfile, activeSubjectPlans, handleSaveSubjectPlan]
  );

  const handleLoadStarterToAccount = useCallback(async () => {
    if (!userProfile) return;
    for (const sample of STARTER_QUIZZES) {
      await saveQuiz(
        {
          title: sample.title,
          subject: sample.subject,
          description: sample.description,
          isPublic: true,
          questions: sample.questions,
        },
        userProfile
      );
    }
    setStatusMessage('Se han agregado 3 exámenes de ejemplo a tu historial.');
  }, [userProfile]);

  const handleCloneQuiz = useCallback(
    async (quiz: Quiz) => {
      if (!userProfile) return;
      await cloneQuizToAccount(quiz, userProfile);
      setStatusMessage(`"${quiz.title}" se copió a tu historial de exámenes.`);
      setCurrentView('home');
      triggerCompanionSituation('saved');
    },
    [userProfile, triggerCompanionSituation]
  );

  const handleCopyShareCode = useCallback((code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setStatusMessage(`Código "${code}" copiado. Compártelo en Comunidad para que otros se unan.`);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F1F5F9] text-slate-900 overflow-x-hidden">
      <Header
        currentView={currentView}
        agendaLabel={agendaTitle}
        onNavigate={handleNavigate}
        onCreateExam={handleCreateExam}
      />

      {/* Global Agenda Reminder Notification Banner */}
      {activeReminderBanner && (
        <div
          role="alert"
          className="bg-[#F3E8FF] border-b border-[#DDD6FE] text-[#4C1D95] px-4 sm:px-6 py-3"
        >
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#7C3AED] text-white flex items-center justify-center shrink-0">
                <BellRing className="w-4 h-4" />
              </div>
              <div className="min-w-0 text-sm">
                <span className="font-bold">Recordatorio de {agendaTitle}: </span>
                <span className="font-semibold">{activeReminderBanner.title}</span>
                <span className="text-xs text-[#6D28D9] ml-2">
                  ({activeReminderBanner.timeText})
                </span>
                {activeReminderBanner.description && (
                  <p className="text-xs text-[#5B21B6] mt-0.5 truncate">
                    {activeReminderBanner.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <button
                type="button"
                onClick={() => {
                  setActiveReminderBanner(null);
                  handleNavigate('agenda');
                }}
                className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
              >
                Ver agenda
              </button>
              <button
                type="button"
                aria-label="Cerrar notificación"
                onClick={() => setActiveReminderBanner(null)}
                className="p-1.5 rounded-lg text-[#6D28D9] hover:bg-[#DDD6FE]/60 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">
        {currentView === 'home' && (
          <HomeDashboard
            userProfile={userProfile}
            authLoading={authLoading}
            myQuizzes={myQuizzes}
            starterQuizzes={[...scannedLocalQuizzes, ...STARTER_QUIZZES]}
            attempts={myAttempts}
            statusMessage={statusMessage}
            onDismissStatus={() => setStatusMessage(null)}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onChangeRole={handleChangeRole}
            onCreateExam={handleCreateExam}
            onEditExam={handleEditExam}
            onDeleteExam={handleDeleteExam}
            onPlayExam={(q) => handlePlayExam(q, 'practice')}
            onPlayTrueFalse={(q) => handlePlayTrueFalse(q, 'true_false_game')}
            onOpenGames={() => handleNavigate('games')}
            onOpenScanner={() => handleNavigate('scanner')}
            onOpenCommunity={() => handleNavigate('community')}
            onLoadStarterToAccount={handleLoadStarterToAccount}
            onCopyShareCode={handleCopyShareCode}
            activeCompanionId={companionId}
            companionMood={companionMood}
            companionMessage={companionMessage}
            onSelectCompanion={handleSelectCompanion}
            onTapCompanion={handleTapCompanion}
          />
        )}

        {currentView === 'scanner' && (
          <NoteScannerView
            defaultGoal={userProfile?.role === 'teacher' ? 'teacher' : 'student'}
            isSignedIn={Boolean(userProfile)}
            companionId={companionId}
            companionMood={companionMood}
            companionMessage={companionMessage}
            reactionKey={reactionKey}
            onSelectCompanion={handleSelectCompanion}
            onTapCompanion={handleTapCompanion}
            onCompanionEvent={triggerCompanionSituation}
            onQuizGenerated={handleQuizGeneratedFromNotes}
            onPlayStudyGame={(q, mode) => handlePlayTrueFalse(q, mode)}
            onPlayExam={(q, mode) => handlePlayExam(q, mode)}
            onEditInBuilder={handleEditExam}
            onBackHome={() => handleNavigate('home')}
          />
        )}

        {currentView === 'builder' && (
          <QuizBuilder
            initialQuiz={editingQuiz}
            companionId={companionId}
            companionMood={companionMood}
            companionMessage={companionMessage}
            reactionKey={reactionKey}
            onSelectCompanion={handleSelectCompanion}
            onTapCompanion={handleTapCompanion}
            onSave={handleSaveQuiz}
            onCancel={() => {
              setEditingQuiz(null);
              handleNavigate('home');
            }}
          />
        )}

        {currentView === 'exam' && activeQuiz && (
          <ExamPlayer
            quiz={activeQuiz}
            initialMode={examPlayerMode}
            companionId={companionId}
            companionMood={companionMood}
            companionMessage={companionMessage}
            reactionKey={reactionKey}
            onSelectCompanion={handleSelectCompanion}
            onTapCompanion={handleTapCompanion}
            onCompanionEvent={triggerCompanionSituation}
            onComplete={handleCompleteExam}
            onExit={() => {
              const shouldReturnSubjects = Boolean(pendingSubjectEval?.returnToSubjects);
              setActiveQuiz(null);
              setPendingSubjectEval(null);
              handleNavigate(shouldReturnSubjects ? 'subjects' : 'home');
            }}
          />
        )}

        {currentView === 'games' && (
          <StudyGamesView
            quizzes={combinedGameQuizzes}
            initialQuiz={gameQuiz}
            initialGameMode={gameInitialMode}
            companionId={companionId}
            companionMood={companionMood}
            companionMessage={companionMessage}
            reactionKey={reactionKey}
            onSelectCompanion={handleSelectCompanion}
            onTapCompanion={handleTapCompanion}
            onCompanionEvent={triggerCompanionSituation}
            onRecordGame={handleRecordGame}
            onBackHome={() => handleNavigate('home')}
          />
        )}

        {currentView === 'subjects' && (
          <SubjectsView
            allQuizzes={allAvailableQuizzes}
            subjectPlans={activeSubjectPlans}
            customSubjects={customSubjects}
            lastEvaluatedSummary={lastEvaluatedSummary}
            companionId={companionId}
            companionMood={companionMood}
            companionMessage={companionMessage}
            reactionKey={reactionKey}
            onSelectCompanion={handleSelectCompanion}
            onTapCompanion={handleTapCompanion}
            onCompanionEvent={triggerCompanionSituation}
            onStartSubjectExam={handleStartSubjectExam}
            onStartSubjectGame={handleStartSubjectGame}
            onSaveSubjectPlan={handleSaveSubjectPlan}
            onCompleteStudyTimer={handleCompleteStudyTimer}
            onAddCustomSubject={handleAddCustomSubject}
            onDismissSummary={() => setLastEvaluatedSummary(null)}
            onBackHome={() => handleNavigate('home')}
          />
        )}

        {currentView === 'agenda' && (
          <AgendaView
            agendaTitle={agendaTitle}
            items={activeAgendaItems}
            isSignedIn={Boolean(userProfile)}
            notificationPermission={notificationPermission}
            companionId={companionId}
            companionMood={companionMood}
            companionMessage={companionMessage}
            reactionKey={reactionKey}
            onSelectCompanion={handleSelectCompanion}
            onTapCompanion={handleTapCompanion}
            onCompanionEvent={triggerCompanionSituation}
            onUpdateTitle={handleUpdateAgendaTitle}
            onSaveItem={handleSaveAgendaItem}
            onToggleCompleted={handleToggleAgendaCompleted}
            onDeleteItem={handleDeleteAgendaItem}
            onRequestNotifications={handleRequestNotifications}
            onTriggerTestReminder={handleTriggerTestReminder}
            onBackHome={() => handleNavigate('home')}
          />
        )}

        {currentView === 'community' && (
          <CommunityView
            userProfile={userProfile}
            publicQuizzes={combinedCommunityQuizzes}
            publicAttempts={publicAttempts}
            companionId={companionId}
            companionMood={companionMood}
            companionMessage={companionMessage}
            reactionKey={reactionKey}
            onSelectCompanion={handleSelectCompanion}
            onTapCompanion={handleTapCompanion}
            onSignIn={handleSignIn}
            onPlayExam={(q) => handlePlayExam(q, 'practice')}
            onPlayTrueFalse={(q) => handlePlayTrueFalse(q, 'true_false_game')}
            onCloneQuiz={handleCloneQuiz}
          />
        )}

        {currentView === 'progress' && (
          <ProgressView
            userProfile={userProfile}
            attempts={myAttempts}
            companionId={companionId}
            companionMood={companionMood}
            companionMessage={companionMessage}
            reactionKey={reactionKey}
            onSelectCompanion={handleSelectCompanion}
            onTapCompanion={handleTapCompanion}
            onSignIn={handleSignIn}
            onBackHome={() => handleNavigate('home')}
          />
        )}
      </main>

      {/* Rare full-screen roaming, jumping & confetti burst for Kira, Pati & pokitoski */}
      <CompanionRoamer
        companionId={companionId}
        celebrationSignal={celebrationSignal}
      />

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>EduQuiz · Herramienta de estudio y evaluación educativa</span>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="hover:text-slate-800 cursor-pointer"
            >
              Inicio
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('scanner')}
              className="hover:text-slate-800 cursor-pointer"
            >
              Escanear apuntes
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('games')}
              className="hover:text-slate-800 cursor-pointer"
            >
              Juegos
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('subjects')}
              className="hover:text-slate-800 cursor-pointer"
            >
              Materias a mejorar
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('agenda')}
              className="hover:text-slate-800 cursor-pointer"
            >
              {agendaTitle}
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('community')}
              className="hover:text-slate-800 cursor-pointer"
            >
              Comunidad
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <EduQuizApp />
    </ErrorBoundary>
  );
}
