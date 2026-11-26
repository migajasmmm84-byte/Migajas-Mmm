import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Flame,
  Layers,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CompanionId, CompanionMood, CompanionSituation } from '../data/companions';
import { Quiz, StudyMode } from '../types/quiz';
import { CompanionPanel } from './CompanionPanel';

interface StudyGamesViewProps {
  quizzes: Quiz[];
  initialQuiz: Quiz | null;
  initialGameMode?: 'true_false_game' | 'flashcards';
  companionId: CompanionId;
  companionMood: CompanionMood;
  companionMessage: string;
  reactionKey: number;
  onSelectCompanion: (id: CompanionId) => void;
  onTapCompanion: () => void;
  onCompanionEvent: (situation: CompanionSituation) => void;
  onRecordGame: (
    quiz: Quiz,
    mode: StudyMode,
    correctCount: number,
    totalCount: number,
    streakMax: number,
    durationSeconds: number
  ) => Promise<void>;
  onBackHome: () => void;
}

interface TrueFalseCard {
  id: string;
  statement: string;
  isTrue: boolean;
  explanation: string;
  sourceLabel: string;
}

interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  explanation: string;
}

function buildTrueFalseCards(quiz: Quiz): TrueFalseCard[] {
  return quiz.questions.map((q, index) => {
    if (q.type === 'true_false') {
      return {
        id: q.id,
        statement: q.prompt,
        isTrue: q.correctIndex === 0,
        explanation:
          q.explanation ||
          `La afirmación es ${q.correctIndex === 0 ? 'Verdadera' : 'Falsa'}.`,
        sourceLabel: 'Verdadero o Falso',
      };
    }

    // Deterministically turn multiple-choice items into engaging True/False study cards
    const showCorrect = index % 2 === 0;
    const distractorIndex =
      q.options.findIndex((_, i) => i !== q.correctIndex) !== -1
        ? q.options.findIndex((_, i) => i !== q.correctIndex)
        : q.correctIndex;
    const candidateOption = showCorrect
      ? q.options[q.correctIndex]
      : q.options[distractorIndex];

    return {
      id: q.id,
      statement: `${q.prompt} — Respuesta propuesta: "${candidateOption}"`,
      isTrue: showCorrect,
      explanation:
        q.explanation ||
        `La respuesta correcta es "${q.options[q.correctIndex]}".`,
      sourceLabel: 'Desafío rápido',
    };
  });
}

function buildFlashcards(quiz: Quiz): FlashcardItem[] {
  return quiz.questions.map((q) => ({
    id: q.id,
    front: q.prompt,
    back: q.options[q.correctIndex] ?? 'Verdadero',
    explanation: q.explanation,
  }));
}

export function StudyGamesView({
  quizzes,
  initialQuiz,
  initialGameMode = 'true_false_game',
  companionId,
  companionMood,
  companionMessage,
  reactionKey,
  onSelectCompanion,
  onTapCompanion,
  onCompanionEvent,
  onRecordGame,
  onBackHome,
}: StudyGamesViewProps) {
  const [selectedQuizId, setSelectedQuizId] = useState<string>(
    initialQuiz?.id || quizzes[0]?.id || ''
  );
  const [gameMode, setGameMode] = useState<'true_false_game' | 'flashcards'>(initialGameMode);

  const selectedQuiz = useMemo(
    () => quizzes.find((q) => q.id === selectedQuizId) || quizzes[0] || null,
    [quizzes, selectedQuizId]
  );

  useEffect(() => {
    if (initialQuiz) {
      setSelectedQuizId(initialQuiz.id);
    }
  }, [initialQuiz]);

  useEffect(() => {
    setGameMode(initialGameMode);
  }, [initialGameMode]);

  // --- True / False Game State ---
  const tfCards = useMemo(
    () => (selectedQuiz ? buildTrueFalseCards(selectedQuiz) : []),
    [selectedQuiz]
  );
  const [tfIdx, setTfIdx] = useState(0);
  const [tfCorrect, setTfCorrect] = useState(0);
  const [tfStreak, setTfStreak] = useState(0);
  const [tfMaxStreak, setTfMaxStreak] = useState(0);
  const [tfLastFeedback, setTfLastFeedback] = useState<{
    correct: boolean;
    explanation: string;
  } | null>(null);
  const [tfFinished, setTfFinished] = useState(false);
  const [tfStartTime, setTfStartTime] = useState<number>(() => Date.now());

  // --- Flashcards State ---
  const flashcards = useMemo(
    () => (selectedQuiz ? buildFlashcards(selectedQuiz) : []),
    [selectedQuiz]
  );
  const [fcQueue, setFcQueue] = useState<FlashcardItem[]>([]);
  const [fcMastered, setFcMastered] = useState(0);
  const [fcFlipped, setFcFlipped] = useState(false);
  const [fcFinished, setFcFinished] = useState(false);
  const [fcStartTime, setFcStartTime] = useState<number>(() => Date.now());

  const resetTrueFalse = useCallback(() => {
    setTfIdx(0);
    setTfCorrect(0);
    setTfStreak(0);
    setTfMaxStreak(0);
    setTfLastFeedback(null);
    setTfFinished(false);
    setTfStartTime(Date.now());
  }, []);

  const resetFlashcards = useCallback(() => {
    setFcQueue(flashcards);
    setFcMastered(0);
    setFcFlipped(false);
    setFcFinished(false);
    setFcStartTime(Date.now());
  }, [flashcards]);

  useEffect(() => {
    resetTrueFalse();
    resetFlashcards();
  }, [selectedQuizId, resetTrueFalse, resetFlashcards]);

  const currentTfCard = tfCards[tfIdx];

  const handleTrueFalseAnswer = useCallback(
    async (userSaysTrue: boolean) => {
      if (!selectedQuiz || !currentTfCard || tfLastFeedback || tfFinished) return;
      const isCorrect = userSaysTrue === currentTfCard.isTrue;
      const nextCorrect = isCorrect ? tfCorrect + 1 : tfCorrect;
      const nextStreak = isCorrect ? tfStreak + 1 : 0;
      const nextMaxStreak = Math.max(tfMaxStreak, nextStreak);

      setTfCorrect(nextCorrect);
      setTfStreak(nextStreak);
      setTfMaxStreak(nextMaxStreak);
      setTfLastFeedback({
        correct: isCorrect,
        explanation: currentTfCard.explanation,
      });
      if (isCorrect) {
        onCompanionEvent(nextStreak >= 3 ? 'streak' : 'correct');
      } else {
        onCompanionEvent('mistake');
      }

      window.setTimeout(async () => {
        setTfLastFeedback(null);
        if (tfIdx + 1 < tfCards.length) {
          setTfIdx((prev) => prev + 1);
        } else {
          setTfFinished(true);
          onCompanionEvent('game_win');
          const duration = Math.max(1, Math.round((Date.now() - tfStartTime) / 1000));
          await onRecordGame(
            selectedQuiz,
            'true_false_game',
            nextCorrect,
            tfCards.length,
            nextMaxStreak,
            duration
          );
        }
      }, 1150);
    },
    [
      selectedQuiz,
      currentTfCard,
      tfLastFeedback,
      tfFinished,
      tfCorrect,
      tfStreak,
      tfMaxStreak,
      tfIdx,
      tfCards.length,
      tfStartTime,
      onCompanionEvent,
      onRecordGame,
    ]
  );

  // Keyboard shortcuts for True/False game (ArrowLeft = Falso, ArrowRight = Verdadero)
  useEffect(() => {
    if (gameMode !== 'true_false_game' || tfFinished || tfLastFeedback) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        handleTrueFalseAnswer(false);
      } else if (e.key === 'ArrowRight') {
        handleTrueFalseAnswer(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameMode, tfFinished, tfLastFeedback, handleTrueFalseAnswer]);

  const handleFlashcardDecision = async (known: boolean) => {
    if (!selectedQuiz || fcQueue.length === 0) return;
    const [current, ...rest] = fcQueue;
    setFcFlipped(false);

    if (known) {
      const nextMastered = fcMastered + 1;
      setFcMastered(nextMastered);
      if (rest.length === 0) {
        setFcQueue([]);
        setFcFinished(true);
        onCompanionEvent('game_win');
        const duration = Math.max(1, Math.round((Date.now() - fcStartTime) / 1000));
        await onRecordGame(
          selectedQuiz,
          'flashcards',
          flashcards.length,
          flashcards.length,
          flashcards.length,
          duration
        );
      } else {
        onCompanionEvent('correct');
        setFcQueue(rest);
      }
    } else {
      onCompanionEvent('mistake');
      // Put card at the end of the deck to review again
      setFcQueue([...rest, current]);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-6 items-start">
      <div className="space-y-6">
      {/* Navigation & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al inicio</span>
        </button>

        {/* Mode Segmented Control */}
        <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setGameMode('true_false_game')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              gameMode === 'true_false_game'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tarjetas Verdadero / Falso
          </button>
          <button
            type="button"
            onClick={() => setGameMode('flashcards')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              gameMode === 'flashcards'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tarjetas de Memoria
          </button>
        </div>
      </div>

      {/* Quiz Deck Picker */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-xs">
        <div>
          <h1 className="font-display text-lg font-bold text-slate-900">
            {gameMode === 'true_false_game'
              ? 'Juego dinámico: Tarjeta de Verdadero o Falso'
              : 'Repaso rápido: Tarjetas de Memoria'}
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Selecciona el examen que quieres repasar jugando.
          </p>
        </div>

        <select
          aria-label="Seleccionar examen para jugar"
          value={selectedQuiz?.id || ''}
          onChange={(e) => setSelectedQuizId(e.target.value)}
          className="sm:w-72 px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-medium text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
        >
          {quizzes.map((q) => (
            <option key={q.id} value={q.id}>
              {q.title} ({q.questionCount} preg.)
            </option>
          ))}
        </select>
      </section>

      {!selectedQuiz ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
          Crea o selecciona un examen para comenzar a jugar.
        </div>
      ) : gameMode === 'true_false_game' ? (
        /* TRUE / FALSE DYNAMIC CARD GAME */
        tfFinished ? (
          <section className="bg-[#F3E8FF] border border-[#DDD6FE] rounded-xl p-8 text-center space-y-5 shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-white text-[#7C3AED] flex items-center justify-center mx-auto shadow-xs">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-bold text-[#4C1D95]">
                ¡Partida completada!
              </h2>
              <p className="text-sm text-[#5B21B6]">
                Has repasado todas las tarjetas de <strong>{selectedQuiz.title}</strong>.
              </p>
            </div>
            <div className="flex items-center justify-center gap-8 py-2 tabular-nums">
              <div>
                <div className="text-xs text-[#6D28D9]">Aciertos</div>
                <div className="font-display text-2xl font-bold text-[#4C1D95]">
                  {tfCorrect} / {tfCards.length}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6D28D9]">Mejor racha</div>
                <div className="font-display text-2xl font-bold text-[#4C1D95]">
                  {tfMaxStreak}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6D28D9]">Precisión</div>
                <div className="font-display text-2xl font-bold text-[#4C1D95]">
                  {Math.round((tfCorrect / Math.max(1, tfCards.length)) * 100)}%
                </div>
              </div>
            </div>
            <div>
              <button
                type="button"
                onClick={resetTrueFalse}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Jugar otra vez</span>
              </button>
            </div>
          </section>
        ) : (
          <section className="space-y-4">
            {/* Score & Streak Strip */}
            <div className="flex items-center justify-between px-1 text-sm tabular-nums">
              <span className="text-slate-600 font-medium">
                Tarjeta {tfIdx + 1} de {tfCards.length}
              </span>
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#6D28D9]">
                  <Flame className="w-4 h-4 text-[#7C3AED]" />
                  Racha: {tfStreak}
                </span>
                <span className="font-semibold text-slate-900">
                  Puntos: {tfCorrect * 10}
                </span>
              </div>
            </div>

            {/* Interactive Card */}
            <div
              className={`bg-white border rounded-2xl p-8 sm:p-10 min-h-[280px] flex flex-col justify-between gap-8 shadow-xs transition-colors ${
                tfLastFeedback
                  ? tfLastFeedback.correct
                    ? 'border-[#C4B5FD] bg-[#F3E8FF]/60'
                    : 'border-rose-300 bg-rose-50/40'
                  : 'border-slate-200'
              }`}
            >
              <div className="space-y-3 text-center max-w-xl mx-auto my-auto">
                <span className="text-xs font-medium text-slate-500">
                  {selectedQuiz.subject} · {currentTfCard?.sourceLabel}
                </span>
                <p className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                  {currentTfCard?.statement}
                </p>
              </div>

              {tfLastFeedback ? (
                <div
                  role="status"
                  className={`rounded-xl px-4 py-3 text-center text-sm font-medium ${
                    tfLastFeedback.correct
                      ? 'bg-[#F3E8FF] border border-[#DDD6FE] text-[#5B21B6]'
                      : 'bg-rose-50 border border-rose-200 text-rose-900'
                  }`}
                >
                  <div className="inline-flex items-center gap-2 font-semibold mb-0.5">
                    {tfLastFeedback.correct ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-[#7C3AED]" />
                        <span>¡Correcto! +10 puntos</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4 text-rose-600" />
                        <span>Incorrecto</span>
                      </>
                    )}
                  </div>
                  <p className="text-xs opacity-90">{tfLastFeedback.explanation}</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 max-w-md mx-auto w-full">
                  <button
                    type="button"
                    onClick={() => handleTrueFalseAnswer(false)}
                    className="inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-white border border-slate-300 hover:border-rose-400 hover:bg-rose-50 text-slate-900 text-base font-bold transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5 text-rose-600" />
                    <span>Falso</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTrueFalseAnswer(true)}
                    className="inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-base font-bold transition-colors cursor-pointer"
                  >
                    <Check className="w-5 h-5" />
                    <span>Verdadero</span>
                  </button>
                </div>
              )}
            </div>

            <p className="text-center text-xs text-slate-500">
              Consejo rápido: también puedes usar las teclas <kbd className="font-mono">←</kbd>{' '}
              (Falso) y <kbd className="font-mono">→</kbd> (Verdadero).
            </p>
          </section>
        )
      ) : /* FLASHCARDS STUDY GAME */
      fcFinished ? (
        <section className="bg-[#F3E8FF] border border-[#DDD6FE] rounded-xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-white text-[#7C3AED] flex items-center justify-center mx-auto">
            <Layers className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-bold text-[#4C1D95]">
            ¡Dominaste todas las tarjetas!
          </h2>
          <p className="text-sm text-[#5B21B6]">
            Completaste las {flashcards.length} tarjetas de memoria de{' '}
            <strong>{selectedQuiz.title}</strong>.
          </p>
          <button
            type="button"
            onClick={resetFlashcards}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Repasar de nuevo</span>
          </button>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1 text-sm tabular-nums text-slate-600">
            <span>
              Dominadas: <strong className="text-[#6D28D9]">{fcMastered}</strong> de{' '}
              <strong>{flashcards.length}</strong>
            </span>
            <span>Pendientes en mazo: {fcQueue.length}</span>
          </div>

          {fcQueue[0] && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setFcFlipped((prev) => !prev)}
                className={`w-full text-center rounded-2xl border p-8 sm:p-12 min-h-[260px] flex flex-col items-center justify-center gap-4 transition-colors cursor-pointer shadow-xs ${
                  fcFlipped
                    ? 'bg-[#F3E8FF] border-[#DDD6FE]'
                    : 'bg-white border-slate-200 hover:border-[#1D4ED8]'
                }`}
              >
                <span className="text-xs font-semibold text-slate-500">
                  {fcFlipped ? 'Respuesta correcta' : 'Pregunta (toca para voltear)'}
                </span>
                <p
                  className={`font-display text-xl sm:text-2xl font-bold leading-snug max-w-xl ${
                    fcFlipped ? 'text-[#4C1D95]' : 'text-slate-900'
                  }`}
                >
                  {fcFlipped ? fcQueue[0].back : fcQueue[0].front}
                </p>
                {fcFlipped && fcQueue[0].explanation && (
                  <p className="text-sm text-[#5B21B6] max-w-lg leading-relaxed">
                    {fcQueue[0].explanation}
                  </p>
                )}
              </button>

              <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                <button
                  type="button"
                  onClick={() => handleFlashcardDecision(false)}
                  className="py-3 px-4 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold cursor-pointer"
                >
                  Aún repasando
                </button>
                <button
                  type="button"
                  onClick={() => handleFlashcardDecision(true)}
                  className="py-3 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold cursor-pointer"
                >
                  ¡La domino!
                </button>
              </div>
            </div>
          )}
        </section>
      )}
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
