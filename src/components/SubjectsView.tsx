import {
  ArrowLeft,
  Award,
  Bell,
  BellOff,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Flame,
  Gamepad2,
  GraduationCap,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { CompanionId, CompanionMood, CompanionSituation } from '../data/companions';
import {
  CORE_SUBJECTS,
  buildSubjectQuiz,
  collectAllSubjects,
  normalizeSubjectKey,
} from '../data/subjectBank';
import { Quiz, SubjectPlanRecord } from '../types/quiz';
import { CompanionPanel } from './CompanionPanel';

interface SubjectsViewProps {
  allQuizzes: Quiz[];
  subjectPlans: SubjectPlanRecord[];
  customSubjects: string[];
  lastEvaluatedSummary: {
    subject: string;
    scorePct: number;
    isMonthly: boolean;
  } | null;
  companionId: CompanionId;
  companionMood: CompanionMood;
  companionMessage: string;
  reactionKey: number;
  onSelectCompanion: (id: CompanionId) => void;
  onTapCompanion: () => void;
  onCompanionEvent: (situation: CompanionSituation, customMessage?: string) => void;
  onStartSubjectExam: (subject: string, variant: 'evaluation' | 'monthly' | 'practice') => void;
  onStartSubjectGame: (subject: string, mode: 'true_false_game' | 'flashcards') => void;
  onSaveSubjectPlan: (
    subject: string,
    patch: Partial<Omit<SubjectPlanRecord, 'id' | 'userId' | 'subject' | 'updatedAtMs'>>
  ) => Promise<void>;
  onCompleteStudyTimer: (subject: string, minutesCompleted: number) => Promise<void>;
  onAddCustomSubject: (subjectName: string) => void;
  onDismissSummary: () => void;
  onBackHome: () => void;
}

const MINUTE_PRESETS = [5, 10, 15, 25, 45];
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function todayKey(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function isMonthlyDue(plan?: SubjectPlanRecord): { due: boolean; daysRemaining: number } {
  if (!plan || !plan.lastMonthlyEvalAtMs) {
    return { due: true, daysRemaining: 0 };
  }
  const elapsed = Date.now() - plan.lastMonthlyEvalAtMs;
  if (elapsed >= THIRTY_DAYS_MS) {
    return { due: true, daysRemaining: 0 };
  }
  const daysRemaining = Math.max(1, Math.ceil((THIRTY_DAYS_MS - elapsed) / (24 * 60 * 60 * 1000)));
  return { due: false, daysRemaining };
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function SubjectsView({
  allQuizzes,
  subjectPlans,
  customSubjects,
  lastEvaluatedSummary,
  companionId,
  companionMood,
  companionMessage,
  reactionKey,
  onSelectCompanion,
  onTapCompanion,
  onCompanionEvent,
  onStartSubjectExam,
  onStartSubjectGame,
  onSaveSubjectPlan,
  onCompleteStudyTimer,
  onAddCustomSubject,
  onDismissSummary,
  onBackHome,
}: SubjectsViewProps) {
  const subjects = useMemo(
    () => collectAllSubjects(allQuizzes, customSubjects),
    [allQuizzes, customSubjects]
  );

  const [newSubjectName, setNewSubjectName] = useState('');
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);

  // Study Timer State
  const [timerSubject, setTimerSubject] = useState<string | null>(null);
  const [timerMinutes, setTimerMinutes] = useState<number>(15);
  const [secondsLeft, setSecondsLeft] = useState<number>(15 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  const today = todayKey();

  const planByKey = useMemo(() => {
    const map = new Map<string, SubjectPlanRecord>();
    for (const p of subjectPlans) {
      map.set(normalizeSubjectKey(p.subject), p);
    }
    return map;
  }, [subjectPlans]);

  // Countdown tick for chosen study minutes
  useEffect(() => {
    if (!timerRunning || !timerSubject) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setTimerRunning(false);
          onCompleteStudyTimer(timerSubject, timerMinutes);
          onCompanionEvent(
            'exam_pass',
            `¡Excelente! Completaste ${timerMinutes} min de estudio en ${timerSubject}. ¡Sumaste a tu racha diaria!`
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerSubject, timerMinutes, onCompleteStudyTimer, onCompanionEvent]);

  const activeRemindersDue = useMemo(() => {
    const now = new Date();
    const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return subjects.filter((subj) => {
      const plan = planByKey.get(normalizeSubjectKey(subj));
      if (!plan?.reminderEnabled) return false;
      const studiedToday = plan.lastStudiedDate === today;
      return !studiedToday && nowHHMM >= (plan.reminderTime || '17:00');
    });
  }, [subjects, planByKey, today]);

  const totalBestStreak = useMemo(
    () => subjectPlans.reduce((max, p) => Math.max(max, p.streakDays), 0),
    [subjectPlans]
  );

  const evaluatedCount = useMemo(
    () => subjectPlans.filter((p) => p.lastMonthlyEvalAtMs > 0 || p.knowledgePct > 0).length,
    [subjectPlans]
  );

  const handleAddSubject = (e: FormEvent) => {
    e.preventDefault();
    const clean = newSubjectName.trim();
    if (clean.length < 2) return;
    onAddCustomSubject(clean);
    setNewSubjectName('');
    setExpandedSubject(clean);
  };

  const handleOpenTimerForSubject = async (subject: string, minutes: number) => {
    const safeMin = Math.max(1, Math.min(180, Math.round(minutes)));
    setTimerSubject(subject);
    setTimerMinutes(safeMin);
    setSecondsLeft(safeMin * 60);
    setTimerRunning(true);
    await onSaveSubjectPlan(subject, { studyGoalMinutes: safeMin });
    onCompanionEvent(
      'welcome',
      `¡Temporizador de ${safeMin} min listo para ${subject}! Vamos paso a paso.`
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-6 items-start">
      <div className="space-y-6 min-w-0">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 min-h-[40px] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al inicio</span>
        </button>

        {/* Header Card */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <h1 className="font-display text-2xl font-bold text-slate-900">
                  Materias a Mejorar
                </h1>
              </div>
              <p className="text-sm text-slate-600">
                Presiona cualquier materia para realizar tu examen de evaluación, medir tu porcentaje
                de conocimiento, cuidar tus rachas diarias y planear tus minutos de estudio.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm tabular-nums shrink-0">
              <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5">
                <div className="text-[11px] font-medium text-slate-500">Mejor racha diaria</div>
                <div className="font-display text-lg font-bold text-[#6D28D9] flex items-center gap-1">
                  <Flame className="w-4 h-4 text-[#7C3AED]" />
                  {totalBestStreak} {totalBestStreak === 1 ? 'día' : 'días'}
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5">
                <div className="text-[11px] font-medium text-slate-500">Materias evaluadas</div>
                <div className="font-display text-lg font-bold text-slate-900">
                  {evaluatedCount} / {subjects.length}
                </div>
              </div>
            </div>
          </div>

          {/* Add custom subject */}
          <form
            onSubmit={handleAddSubject}
            className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <input
              type="text"
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              maxLength={60}
              placeholder="Agregar otra materia (ej. Economía, Arte, Programación)..."
              className="flex-1 px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold whitespace-nowrap cursor-pointer min-h-[42px]"
            >
              <Plus className="w-4 h-4" />
              <span>Agregar materia</span>
            </button>
          </form>
        </section>

        {/* Result Banner after finishing an Evaluation Exam (Soft Purple) */}
        {lastEvaluatedSummary && (
          <section
            role="status"
            className="bg-[#F3E8FF] border border-[#DDD6FE] rounded-xl p-5 sm:p-6 space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-[#6D28D9]">
                  <Award className="w-4 h-4" />
                  <span>
                    {lastEvaluatedSummary.isMonthly
                      ? 'Evaluación mensual completada'
                      : 'Evaluación diagnóstica completada'}
                  </span>
                </div>
                <h2 className="font-display text-xl font-bold text-[#4C1D95]">
                  Tu conocimiento actual en {lastEvaluatedSummary.subject}:{' '}
                  <span className="tabular-nums">{lastEvaluatedSummary.scorePct}%</span>
                </h2>
                <p className="text-sm text-[#5B21B6]">
                  {lastEvaluatedSummary.scorePct >= 80
                    ? '¡Excelente dominio! Sigue practicando con juegos dinámicos para mantener tu racha.'
                    : 'Ya registramos tu diagnóstico y racha diaria. Usa el temporizador y las tarjetas para subir tu porcentaje.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onDismissSummary}
                className="self-start text-xs font-semibold text-[#6D28D9] hover:underline cursor-pointer"
              >
                Ocultar aviso
              </button>
            </div>
          </section>
        )}

        {/* Active Daily Exercise Reminders */}
        {activeRemindersDue.length > 0 && (
          <section className="bg-[#F3E8FF] border border-[#DDD6FE] rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#5B21B6]">
              <Bell className="w-4 h-4 text-[#7C3AED]" />
              <span>Recordatorios de ejercicios pendientes hoy</span>
            </div>
            <div className="flex flex-col gap-2.5">
              {activeRemindersDue.map((subj) => (
                <div
                  key={subj}
                  className="bg-white border border-[#DDD6FE] rounded-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                >
                  <div className="text-sm text-slate-800">
                    Tienes ejercicios pendientes de <strong>{subj}</strong> para mantener tu racha diaria.
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onStartSubjectGame(subj, 'true_false_game')}
                      className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer min-h-[36px]"
                    >
                      Tarjetas V/F
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartSubjectGame(subj, 'flashcards')}
                      className="px-3 py-1.5 rounded-lg bg-[#F3E8FF] border border-[#DDD6FE] text-[#5B21B6] text-xs font-semibold cursor-pointer min-h-[36px]"
                    >
                      Memoria
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartSubjectExam(subj, 'practice')}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs font-semibold cursor-pointer min-h-[36px]"
                    >
                      Preguntas
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Active Study Countdown Timer */}
        {timerSubject && (
          <section className="bg-white border-2 border-[#1D4ED8] rounded-xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#1D4ED8]">
                Sesión de estudio cronometrada · {timerMinutes} minutos
              </div>
              <h2 className="font-display text-lg font-bold text-slate-900">{timerSubject}</h2>
              <p className="text-xs text-slate-600">
                Al terminar el tiempo sumarás un día a tu racha diaria de esta materia.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums px-4 py-2 rounded-xl bg-slate-100">
                {formatTimer(secondsLeft)}
              </div>
              <button
                type="button"
                onClick={() => setTimerRunning((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold cursor-pointer min-h-[42px]"
              >
                {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{timerRunning ? 'Pausar' : 'Reanudar'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setSecondsLeft(timerMinutes * 60);
                }}
                className="p-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer min-h-[42px]"
                title="Reiniciar temporizador"
                aria-label="Reiniciar temporizador"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  setTimerRunning(false);
                  await onCompleteStudyTimer(timerSubject, timerMinutes);
                  onCompanionEvent(
                    'correct',
                    `¡Buen trabajo! Registramos tu práctica de ${timerSubject} en tu racha diaria.`
                  );
                  setTimerSubject(null);
                }}
                className="px-3.5 py-2.5 rounded-lg bg-[#F3E8FF] border border-[#DDD6FE] text-[#5B21B6] text-xs font-semibold hover:bg-[#EDE9FE] cursor-pointer min-h-[42px]"
              >
                Completar sesión
              </button>
            </div>
          </section>
        )}

        {/* List of All Subjects */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {subjects.map((subject) => {
            const key = normalizeSubjectKey(subject);
            const plan = planByKey.get(key);
            const coreMeta = CORE_SUBJECTS.find((c) => normalizeSubjectKey(c.name) === key);
            const previewQuiz = buildSubjectQuiz(subject, allQuizzes, 'evaluation');
            const knowledgePct = plan?.knowledgePct ?? 0;
            const hasEval = Boolean(plan && (plan.lastMonthlyEvalAtMs > 0 || plan.knowledgePct > 0));
            const streak = plan?.streakDays ?? 0;
            const studiedToday = plan?.lastStudiedDate === today;
            const goalMinutes = plan?.studyGoalMinutes ?? 15;
            const reminderEnabled = plan?.reminderEnabled ?? false;
            const reminderTime = plan?.reminderTime ?? '17:00';
            const monthlyStatus = isMonthlyDue(plan);
            const isExpanded = expandedSubject === subject;

            return (
              <article
                key={subject}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 shadow-xs hover:border-[#1D4ED8]/50 transition-colors"
              >
                {/* Pressing the subject header directly launches the evaluation exam */}
                <button
                  type="button"
                  onClick={() => onStartSubjectExam(subject, 'evaluation')}
                  className="text-left space-y-3 w-full group cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors">
                        {subject}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                        {coreMeta?.tagline ||
                          `Evaluación y práctica personalizada (${previewQuiz.questionCount} preguntas disponibles).`}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[11px] font-medium text-slate-500">Conocimiento</div>
                      <div
                        className={`font-display text-xl font-bold tabular-nums ${
                          hasEval ? 'text-[#6D28D9]' : 'text-slate-400'
                        }`}
                      >
                        {hasEval ? `${knowledgePct}%` : '—'}
                      </div>
                    </div>
                  </div>

                  {/* Knowledge Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          knowledgePct >= 70 ? 'bg-[#7C3AED]' : 'bg-[#1D4ED8]'
                        }`}
                        style={{ width: `${hasEval ? knowledgePct : 0}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#6D28D9]">
                        <Flame className="w-3.5 h-3.5" />
                        Racha diaria: {streak} {streak === 1 ? 'día' : 'días'}
                        {studiedToday ? ' (Hoy listo)' : ''}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          monthlyStatus.due ? 'text-[#1D4ED8]' : 'text-slate-500'
                        }`}
                      >
                        <CalendarCheck2 className="w-3.5 h-3.5" />
                        {monthlyStatus.due
                          ? 'Eval. mensual lista'
                          : `Mensual en ${monthlyStatus.daysRemaining}d`}
                      </span>
                    </div>
                  </div>
                </button>

                {/* Quick Actions Row */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStartSubjectExam(subject, monthlyStatus.due ? 'monthly' : 'evaluation')}
                    className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>
                      {monthlyStatus.due ? 'Evaluación mensual' : 'Evaluar materia'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedSubject(isExpanded ? null : subject)}
                    className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer min-h-[40px]"
                  >
                    {isExpanded ? 'Ocultar plan' : `Plan (${goalMinutes} min)`}
                  </button>
                </div>

                {/* Expanded Study Plan: Minutes, Dynamic Games, Reminders & Monthly History */}
                {isExpanded && (
                  <div className="pt-3 border-t border-slate-100 space-y-4">
                    {/* Study time selector in minutes */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700 inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#1D4ED8]" />
                          ¿Cuántos minutos quieres estudiar?
                        </span>
                        <span className="font-mono font-semibold text-[#1D4ED8]">
                          {goalMinutes} min
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {MINUTE_PRESETS.map((min) => (
                          <button
                            key={min}
                            type="button"
                            onClick={() => handleOpenTimerForSubject(subject, min)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer min-h-[34px] ${
                              goalMinutes === min
                                ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {min} min
                          </button>
                        ))}
                        <div className="inline-flex items-center gap-1 ml-auto">
                          <input
                            type="number"
                            min={1}
                            max={180}
                            aria-label={`Minutos personalizados para ${subject}`}
                            value={goalMinutes}
                            onChange={(e) => {
                              const val = Math.max(1, Math.min(180, Number(e.target.value) || 1));
                              onSaveSubjectPlan(subject, { studyGoalMinutes: val });
                            }}
                            className="w-16 px-2 py-1 border border-slate-300 rounded-lg text-xs font-semibold text-center"
                          />
                          <button
                            type="button"
                            onClick={() => handleOpenTimerForSubject(subject, goalMinutes)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#F3E8FF] border border-[#DDD6FE] text-[#5B21B6] text-xs font-semibold cursor-pointer"
                          >
                            Iniciar
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Dynamic Study Modes (V/F Cards, Flashcards, Practice Questions) */}
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-slate-700">
                        Ejercicios recomendados para mejorar
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => onStartSubjectGame(subject, 'true_false_game')}
                          className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg bg-[#F3E8FF] border border-[#DDD6FE] hover:bg-[#EDE9FE] text-[#5B21B6] text-xs font-semibold cursor-pointer min-h-[38px]"
                        >
                          <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Juego V/F</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onStartSubjectGame(subject, 'flashcards')}
                          className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer min-h-[38px]"
                        >
                          <Layers className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                          <span>Tarjetas</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onStartSubjectExam(subject, 'practice')}
                          className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer min-h-[38px]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                          <span>Preguntas</span>
                        </button>
                      </div>
                    </div>

                    {/* Daily Exercise Reminder Settings */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() =>
                          onSaveSubjectPlan(subject, {
                            reminderEnabled: !reminderEnabled,
                            reminderTime,
                          })
                        }
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                          reminderEnabled ? 'text-[#6D28D9]' : 'text-slate-600'
                        }`}
                      >
                        {reminderEnabled ? (
                          <Bell className="w-3.5 h-3.5" />
                        ) : (
                          <BellOff className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {reminderEnabled ? 'Recordatorio diario activo' : 'Activar recordatorio diario'}
                        </span>
                      </button>

                      {reminderEnabled && (
                        <input
                          type="time"
                          aria-label={`Hora de recordatorio para ${subject}`}
                          value={reminderTime}
                          onChange={(e) =>
                            onSaveSubjectPlan(subject, {
                              reminderEnabled: true,
                              reminderTime: e.target.value || '17:00',
                            })
                          }
                          className="px-2 py-1 border border-slate-300 rounded-lg text-xs font-medium text-slate-800"
                        />
                      )}
                    </div>

                    {/* Monthly Evaluation Performance History */}
                    {plan && plan.monthlyHistory.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 space-y-1.5">
                        <div className="text-xs font-semibold text-slate-700">
                          Desempeño en evaluaciones mensuales
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {plan.monthlyHistory.slice(-6).map((entry) => (
                            <div
                              key={`${entry.monthKey}_${entry.evaluatedAtMs}`}
                              className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs tabular-nums"
                            >
                              <span className="text-slate-600">{entry.monthLabel}: </span>
                              <strong className="text-[#6D28D9]">{entry.scorePct}%</strong>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      </div>

      <div className="lg:sticky lg:top-24">
        <CompanionPanel
          companionId={companionId}
          mood={companionMood}
          message={companionMessage}
          reactionKey={reactionKey}
          onSelectCompanion={onSelectCompanion}
          onTapCompanion={onTapCompanion}
        />
      </div>
    </div>
  );
}
