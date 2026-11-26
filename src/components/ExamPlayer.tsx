import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { CompanionId, CompanionMood, CompanionSituation } from '../data/companions';
import { Quiz, QuizQuestion } from '../types/quiz';
import { CompanionPanel } from './CompanionPanel';

interface ExamPlayerProps {
  quiz: Quiz;
  initialMode?: 'practice' | 'evaluation';
  companionId: CompanionId;
  companionMood: CompanionMood;
  companionMessage: string;
  reactionKey: number;
  onSelectCompanion: (id: CompanionId) => void;
  onTapCompanion: () => void;
  onCompanionEvent: (situation: CompanionSituation) => void;
  onComplete: (result: {
    correctCount: number;
    totalCount: number;
    streakMax: number;
    durationSeconds: number;
    scorePct: number;
  }) => Promise<void>;
  onExit: () => void;
}

export function ExamPlayer({
  quiz,
  initialMode = 'practice',
  companionId,
  companionMood,
  companionMessage,
  reactionKey,
  onSelectCompanion,
  onTapCompanion,
  onCompanionEvent,
  onComplete,
  onExit,
}: ExamPlayerProps) {
  const [activeQuestions, setActiveQuestions] = useState<QuizQuestion[]>(quiz.questions);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [immediateFeedback, setImmediateFeedback] = useState(initialMode === 'practice');
  const [consecutiveCorrect, setConsecutiveCorrect] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [finished, setFinished] = useState(false);
  const [savingResult, setSavingResult] = useState(false);

  useEffect(() => {
    if (finished) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [finished]);

  const currentQuestion = activeQuestions[currentIdx];
  const selectedOption = currentQuestion ? answers[currentQuestion.id] : undefined;
  const hasAnsweredCurrent = selectedOption !== undefined;
  const isCurrentCorrect =
    hasAnsweredCurrent && currentQuestion && selectedOption === currentQuestion.correctIndex;

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleSelectOption = (optIdx: number) => {
    if (!currentQuestion) return;
    if (immediateFeedback && hasAnsweredCurrent) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optIdx }));
    if (immediateFeedback) {
      const isRight = optIdx === currentQuestion.correctIndex;
      if (isRight) {
        const nextConsec = consecutiveCorrect + 1;
        setConsecutiveCorrect(nextConsec);
        onCompanionEvent(nextConsec >= 3 ? 'streak' : 'correct');
      } else {
        setConsecutiveCorrect(0);
        onCompanionEvent('mistake');
      }
    }
  };

  const handleFinish = async () => {
    setFinished(true);
    let correctCount = 0;
    let streak = 0;
    let maxStreak = 0;

    for (const q of activeQuestions) {
      if (answers[q.id] === q.correctIndex) {
        correctCount += 1;
        streak += 1;
        if (streak > maxStreak) maxStreak = streak;
      } else {
        streak = 0;
      }
    }

    const scorePct = Math.round((correctCount / Math.max(1, activeQuestions.length)) * 100);
    onCompanionEvent(scorePct >= 70 ? 'exam_pass' : 'exam_retry');

    setSavingResult(true);
    try {
      await onComplete({
        correctCount,
        totalCount: activeQuestions.length,
        streakMax: maxStreak,
        durationSeconds: elapsedSec,
        scorePct,
      });
    } finally {
      setSavingResult(false);
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 < activeQuestions.length) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      handleFinish();
    }
  };

  const handleRetryMissed = () => {
    const missed = activeQuestions.filter((q) => answers[q.id] !== q.correctIndex);
    if (missed.length === 0) return;
    setActiveQuestions(missed);
    setAnswers({});
    setCurrentIdx(0);
    setElapsedSec(0);
    setFinished(false);
  };

  const handleRestartAll = () => {
    setActiveQuestions(quiz.questions);
    setAnswers({});
    setCurrentIdx(0);
    setElapsedSec(0);
    setFinished(false);
  };

  if (finished) {
    const correctCount = activeQuestions.filter((q) => answers[q.id] === q.correctIndex).length;
    const totalCount = activeQuestions.length;
    const scorePct = Math.round((correctCount / Math.max(1, totalCount)) * 100);
    const missedCount = totalCount - correctCount;
    const passed = scorePct >= 70;

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-6 items-start">
        <div className="space-y-6">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver</span>
          </button>

        {/* Results Card */}
        <section
          className={`rounded-xl p-6 sm:p-8 border shadow-xs ${
            passed
              ? 'bg-[#F3E8FF] border-[#DDD6FE]'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Award className={`w-6 h-6 ${passed ? 'text-[#7C3AED]' : 'text-[#1D4ED8]'}`} />
                <span
                  className={`text-sm font-semibold ${
                    passed ? 'text-[#5B21B6]' : 'text-slate-700'
                  }`}
                >
                  {passed ? '¡Excelente resultado!' : 'Sigue practicando para mejorar tu nota'}
                </span>
              </div>
              <h1 className="font-display text-2xl font-bold text-slate-900">{quiz.title}</h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-700 tabular-nums">
                <span>
                  Aciertos: <strong>{correctCount}</strong> de <strong>{totalCount}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>Tiempo: {formatDuration(elapsedSec)}</span>
                {savingResult && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-xs text-slate-500">Guardando resultado...</span>
                  </>
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl px-6 py-4 text-center shrink-0">
              <div className="text-xs font-medium text-slate-500">Calificación automática</div>
              <div
                className={`font-display text-3xl font-bold tabular-nums ${
                  passed ? 'text-[#6D28D9]' : 'text-slate-900'
                }`}
              >
                {scorePct}%
              </div>
              <div className="text-xs font-mono font-semibold text-slate-600 mt-0.5 tabular-nums">
                Nota: {(scorePct / 10).toFixed(1)} / 10
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-black/10 flex flex-wrap items-center gap-3">
            {missedCount > 0 && (
              <button
                type="button"
                onClick={handleRetryMissed}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Repasar {missedCount} falladas</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleRestartAll}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reintentar completo</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              Finalizar revisión
            </button>
          </div>
        </section>

        {/* Question-by-question breakdown */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Revisión de respuestas
          </h2>
          {activeQuestions.map((q, idx) => {
            const chosen = answers[q.id];
            const isCorrect = chosen === q.correctIndex;
            return (
              <div
                key={q.id}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold text-slate-900 text-sm leading-relaxed">
                    <span className="text-slate-500 mr-2 tabular-nums">{idx + 1}.</span>
                    {q.prompt}
                  </p>
                  {isCorrect ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6D28D9] shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      Correcta
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 shrink-0">
                      <XCircle className="w-4 h-4" />
                      Incorrecta
                    </span>
                  )}
                </div>

                <div className="text-xs space-y-1">
                  <p className="text-slate-600">
                    Tu respuesta:{' '}
                    <span className="font-semibold text-slate-900">
                      {chosen !== undefined ? q.options[chosen] : 'Sin responder'}
                    </span>
                  </p>
                  {!isCorrect && (
                    <p className="text-[#5B21B6]">
                      Respuesta correcta:{' '}
                      <span className="font-semibold">{q.options[q.correctIndex]}</span>
                    </p>
                  )}
                </div>

                {q.explanation && (
                  <div className="bg-[#F3E8FF] border border-[#DDD6FE] rounded-lg px-3.5 py-2.5 text-xs text-[#5B21B6] leading-relaxed">
                    {q.explanation}
                  </div>
                )}
              </div>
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

  if (!currentQuestion) {
    return null;
  }

  const progressPct = Math.round(((currentIdx + 1) / activeQuestions.length) * 100);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-6 items-start">
      <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Salir del examen</span>
        </button>

        <div className="flex items-center gap-5 text-sm">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={immediateFeedback}
              onChange={(e) => setImmediateFeedback(e.target.checked)}
              className="rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
            />
            <span>Corrección inmediata</span>
          </label>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-slate-700 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            {formatDuration(elapsedSec)}
          </span>
        </div>
      </div>

      {/* Progress */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6 shadow-xs">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
            <span className="font-semibold text-slate-700 truncate">{quiz.title}</span>
            <span>
              Pregunta {currentIdx + 1} de {activeQuestions.length}
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1D4ED8] transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Question Prompt */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-500">
            {currentQuestion.type === 'true_false' ? 'Verdadero o Falso' : 'Opción múltiple'}
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
            {currentQuestion.prompt}
          </h2>
        </div>

        {/* Options */}
        <div className="space-y-3">
          {currentQuestion.options.map((opt, idx) => {
            const isSelected = selectedOption === idx;
            const isCorrectOption = idx === currentQuestion.correctIndex;
            const showOutcome = immediateFeedback && hasAnsweredCurrent;
            const letter =
              currentQuestion.type === 'true_false'
                ? idx === 0
                  ? 'V'
                  : 'F'
                : String.fromCharCode(65 + idx);

            let buttonStyle =
              'bg-white border-slate-200 text-slate-800 hover:border-[#1D4ED8] hover:bg-blue-50/40';
            if (showOutcome) {
              if (isCorrectOption) {
                buttonStyle = 'bg-[#F3E8FF] border-[#C4B5FD] text-[#5B21B6]';
              } else if (isSelected && !isCorrectOption) {
                buttonStyle = 'bg-rose-50 border-rose-300 text-rose-900';
              } else {
                buttonStyle = 'bg-slate-50 border-slate-200 text-slate-400';
              }
            } else if (isSelected) {
              buttonStyle = 'bg-blue-50 border-[#1D4ED8] text-[#1E3A8A]';
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectOption(idx)}
                className={`w-full text-left px-4 py-3.5 rounded-xl border flex items-center gap-3.5 transition-colors cursor-pointer ${buttonStyle}`}
              >
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                    showOutcome && isCorrectOption
                      ? 'bg-[#7C3AED] text-white'
                      : isSelected
                      ? 'bg-[#1D4ED8] text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {letter}
                </span>
                <span className="text-sm sm:text-base font-medium flex-1">{opt}</span>
                {showOutcome && isCorrectOption && (
                  <CheckCircle2 className="w-5 h-5 text-[#7C3AED] shrink-0" />
                )}
                {showOutcome && isSelected && !isCorrectOption && (
                  <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Immediate Feedback Message (Morado suave for correct answers!) */}
        {immediateFeedback && hasAnsweredCurrent && (
          <div
            role="status"
            className={`rounded-xl px-4 py-3.5 border text-sm leading-relaxed ${
              isCurrentCorrect
                ? 'bg-[#F3E8FF] border-[#DDD6FE] text-[#5B21B6]'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="font-semibold flex items-center gap-2 mb-1">
              {isCurrentCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#7C3AED]" />
                  <span>¡Respuesta correcta!</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-rose-600" />
                  <span>
                    Respuesta incorrecta. La correcta era:{' '}
                    {currentQuestion.options[currentQuestion.correctIndex]}
                  </span>
                </>
              )}
            </div>
            {currentQuestion.explanation && (
              <p className="text-xs opacity-90">{currentQuestion.explanation}</p>
            )}
          </div>
        )}

        {/* Footer Controls */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={currentIdx === 0 || immediateFeedback}
            onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
          >
            Anterior
          </button>

          <button
            type="button"
            disabled={!hasAnsweredCurrent}
            onClick={handleNext}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-40"
          >
            <span>
              {currentIdx + 1 === activeQuestions.length
                ? immediateFeedback
                  ? 'Finalizar test'
                  : 'Entregar y calificar examen'
                : 'Siguiente pregunta'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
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
