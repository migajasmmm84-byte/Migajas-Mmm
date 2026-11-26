import { Award, Clock, Flame, LogIn, TrendingUp } from 'lucide-react';
import { useMemo } from 'react';
import { CompanionId, CompanionMood } from '../data/companions';
import { Attempt, UserProfile } from '../types/quiz';
import { CompanionPanel } from './CompanionPanel';

interface ProgressViewProps {
  userProfile: UserProfile | null;
  attempts: Attempt[];
  companionId: CompanionId;
  companionMood: CompanionMood;
  companionMessage: string;
  reactionKey: number;
  onSelectCompanion: (id: CompanionId) => void;
  onTapCompanion: () => void;
  onSignIn: () => void;
  onBackHome: () => void;
}

export function ProgressView({
  userProfile,
  attempts,
  companionId,
  companionMood,
  companionMessage,
  reactionKey,
  onSelectCompanion,
  onTapCompanion,
  onSignIn,
  onBackHome,
}: ProgressViewProps) {
  const summary = useMemo(() => {
    if (attempts.length === 0) {
      return { total: 0, avgScore: 0, bestStreak: 0, totalMinutes: 0 };
    }
    const avgScore = Math.round(
      attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length
    );
    const bestStreak = Math.max(...attempts.map((a) => a.streakMax));
    const totalSeconds = attempts.reduce((sum, a) => sum + a.durationSeconds, 0);
    return {
      total: attempts.length,
      avgScore,
      bestStreak,
      totalMinutes: Math.max(1, Math.round(totalSeconds / 60)),
    };
  }, [attempts]);

  const modeLabel = (mode: Attempt['mode']) => {
    if (mode === 'true_false_game') return 'Tarjetas V/F';
    if (mode === 'flashcards') return 'Tarjetas Memoria';
    return 'Examen';
  };

  if (!userProfile) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <TrendingUp className="w-10 h-10 text-[#1D4ED8] mx-auto" />
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Guarda tu progreso y mejora tus notas
          </h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Inicia sesión con Google para registrar automáticamente tus calificaciones, rachas de
            estudio y tiempo dedicado en cada materia.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Iniciar sesión con Google</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <CompanionPanel
        variant="banner"
        companionId={companionId}
        mood={companionMood}
        message={companionMessage}
        reactionKey={reactionKey}
        onSelectCompanion={onSelectCompanion}
        onTapCompanion={onTapCompanion}
      />

      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Mi progreso de estudio
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Seguimiento de calificaciones obtenidas en exámenes y juegos dinámicos.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Prácticas realizadas</span>
            <TrendingUp className="w-4 h-4 text-[#1D4ED8]" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {summary.total}
          </div>
        </div>

        <div className="bg-[#F3E8FF] border border-[#DDD6FE] rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#5B21B6]">
            <span>Nota promedio</span>
            <Award className="w-4 h-4 text-[#7C3AED]" />
          </div>
          <div className="font-display text-2xl font-bold text-[#4C1D95] mt-2 tabular-nums">
            {summary.avgScore}%
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Mejor racha</span>
            <Flame className="w-4 h-4 text-[#7C3AED]" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {summary.bestStreak} seguidas
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Tiempo de estudio</span>
            <Clock className="w-4 h-4 text-[#1D4ED8]" />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {summary.totalMinutes} min
          </div>
        </div>
      </div>

      {/* Attempt History */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-bold text-slate-900">
            Historial de calificaciones
          </h2>
        </div>

        {attempts.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-slate-600">
              Aún no has completado ningún examen o juego.
            </p>
            <button
              type="button"
              onClick={onBackHome}
              className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
            >
              Ir a practicar un examen
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                  <th className="py-3 px-6 font-semibold">Examen</th>
                  <th className="py-3 px-4 font-semibold">Materia</th>
                  <th className="py-3 px-4 font-semibold">Modalidad</th>
                  <th className="py-3 px-4 font-semibold">Aciertos</th>
                  <th className="py-3 px-6 font-semibold text-right">Resultado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.map((att) => {
                  const isGood = att.score >= 70;
                  return (
                    <tr key={att.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-6 font-semibold text-slate-900">
                        {att.quizTitle}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{att.quizSubject}</td>
                      <td className="py-3.5 px-4 text-slate-600">{modeLabel(att.mode)}</td>
                      <td className="py-3.5 px-4 text-slate-700 tabular-nums">
                        {att.correctCount} / {att.totalCount}
                      </td>
                      <td className="py-3.5 px-6 text-right tabular-nums">
                        <span
                          className={`font-mono font-bold ${
                            isGood ? 'text-[#6D28D9]' : 'text-slate-700'
                          }`}
                        >
                          {att.score}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
