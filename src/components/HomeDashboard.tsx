import {
  BookOpen,
  Camera,
  CheckCircle2,
  Copy,
  Edit3,
  Gamepad2,
  Globe,
  Lock,
  LogIn,
  LogOut,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  COMPANIONS,
  CompanionId,
  CompanionMood,
  getCompanionById,
} from '../data/companions';
import { Attempt, Quiz, UserProfile, UserRole } from '../types/quiz';
import { CompanionMascot } from './CompanionMascot';

interface HomeDashboardProps {
  userProfile: UserProfile | null;
  authLoading: boolean;
  myQuizzes: Quiz[];
  starterQuizzes: Quiz[];
  attempts: Attempt[];
  statusMessage: string | null;
  onDismissStatus: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onChangeRole: (role: UserRole) => void;
  onCreateExam: () => void;
  onEditExam: (quiz: Quiz) => void;
  onDeleteExam: (quizId: string) => void;
  onPlayExam: (quiz: Quiz) => void;
  onPlayTrueFalse: (quiz: Quiz) => void;
  onOpenGames: () => void;
  onOpenScanner: () => void;
  onOpenCommunity: () => void;
  onLoadStarterToAccount: () => Promise<void>;
  onCopyShareCode: (code: string) => void;
  activeCompanionId: CompanionId;
  companionMood: CompanionMood;
  companionMessage: string;
  onSelectCompanion: (id: CompanionId) => void;
  onTapCompanion: () => void;
}

type QuizFilter = 'all' | 'multiple_choice' | 'true_false' | 'public';

export function HomeDashboard({
  userProfile,
  authLoading,
  myQuizzes,
  starterQuizzes,
  attempts,
  statusMessage,
  onDismissStatus,
  onSignIn,
  onSignOut,
  onChangeRole,
  onCreateExam,
  onEditExam,
  onDeleteExam,
  onPlayExam,
  onPlayTrueFalse,
  onOpenGames,
  onOpenScanner,
  onOpenCommunity,
  onLoadStarterToAccount,
  onCopyShareCode,
  activeCompanionId,
  companionMood,
  companionMessage,
  onSelectCompanion,
  onTapCompanion,
}: HomeDashboardProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<QuizFilter>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const displayedQuizzes = userProfile ? myQuizzes : starterQuizzes;

  const filteredQuizzes = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return displayedQuizzes.filter((quiz) => {
      const matchesQuery =
        !q ||
        quiz.title.toLowerCase().includes(q) ||
        quiz.subject.toLowerCase().includes(q) ||
        quiz.shareCode.toLowerCase().includes(q);
      if (!matchesQuery) return false;

      if (filter === 'multiple_choice') {
        return quiz.questions.some((item) => item.type === 'multiple_choice');
      }
      if (filter === 'true_false') {
        return quiz.questions.some((item) => item.type === 'true_false');
      }
      if (filter === 'public') {
        return quiz.isPublic;
      }
      return true;
    });
  }, [displayedQuizzes, searchTerm, filter]);

  const stats = useMemo(() => {
    const totalExams = myQuizzes.length;
    const totalAttempts = attempts.length;
    const avgScore =
      totalAttempts > 0
        ? Math.round(attempts.reduce((acc, item) => acc + item.score, 0) / totalAttempts)
        : 0;
    return { totalExams, totalAttempts, avgScore };
  }, [myQuizzes.length, attempts]);

  const handleSeedSamples = async () => {
    setSeeding(true);
    try {
      await onLoadStarterToAccount();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Feedback message in Soft Purple (Morado suave) */}
      {statusMessage && (
        <div
          role="status"
          className="bg-[#F3E8FF] border border-[#DDD6FE] text-[#5B21B6] rounded-xl px-5 py-3.5 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2.5 text-sm font-medium">
            <CheckCircle2 className="w-5 h-5 text-[#7C3AED] shrink-0" />
            <span>{statusMessage}</span>
          </div>
          <button
            type="button"
            onClick={onDismissStatus}
            className="text-xs font-semibold text-[#6D28D9] hover:text-[#4C1D95] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Entendido
          </button>
        </div>
      )}

      {/* Workspace Hero & Primary Action Card (White secondary section) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
              Crea exámenes claros y estudia con juegos dinámicos
            </h1>
            <p className="text-slate-600 text-base leading-relaxed">
              Diseña evaluaciones de opción múltiple o verdadero y falso en minutos, repasa con
              tarjetas interactivas y comparte tus exámenes con estudiantes y otros docentes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onCreateExam}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Crear nuevo examen</span>
            </button>
            <button
              type="button"
              onClick={onOpenScanner}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#F3E8FF] border border-[#DDD6FE] hover:bg-[#EDE9FE] text-[#5B21B6] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4 text-[#7C3AED]" />
              <span>Escanear apuntes</span>
            </button>
            <button
              type="button"
              onClick={onOpenGames}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Gamepad2 className="w-4 h-4 text-[#1D4ED8]" />
              <span>Jugar Verdadero o Falso</span>
            </button>
          </div>
        </div>

        {/* Account & Role Strip */}
        <div className="mt-6 pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          {authLoading ? (
            <p className="text-sm text-slate-500">Verificando sesión...</p>
          ) : userProfile ? (
            <>
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <span className="font-semibold text-slate-900">{userProfile.displayName}</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => onChangeRole('teacher')}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      userProfile.role === 'teacher'
                        ? 'bg-white text-[#1D4ED8] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Modo Profesor
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeRole('student')}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      userProfile.role === 'student'
                        ? 'bg-white text-[#1D4ED8] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Modo Estudiante
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-5 text-sm">
                <div className="flex items-center gap-4 text-slate-600 tabular-nums">
                  <span>
                    <strong className="text-slate-900 font-semibold">{stats.totalExams}</strong>{' '}
                    exámenes
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span>
                    <strong className="text-slate-900 font-semibold">{stats.totalAttempts}</strong>{' '}
                    prácticas
                  </span>
                  {stats.totalAttempts > 0 && (
                    <>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-[#6D28D9] font-semibold">
                        {stats.avgScore}% promedio
                      </span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Salir</span>
                </button>
              </div>
            </>
          ) : (
            <div className="w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-sm text-slate-600">
                Estás explorando exámenes de demostración. Inicia sesión con Google para guardar tu
                historial y colaborar en comunidad.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Iniciar sesión con Google</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Historial de exámenes creados */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              {userProfile ? 'Historial de exámenes creados' : 'Exámenes de ejemplo para practicar'}
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              {userProfile
                ? 'Administra tus cuestionarios, inicia un examen de práctica o lanza tarjetas de verdadero y falso.'
                : 'Prueba cualquiera de estos exámenes al instante o inicia sesión para crear los tuyos.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por título, materia o código..."
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
              {(
                [
                  { id: 'all', label: 'Todos' },
                  { id: 'multiple_choice', label: 'Opción múltiple' },
                  { id: 'true_false', label: 'Verdadero/Falso' },
                  { id: 'public', label: 'Públicos' },
                ] as { id: QuizFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    filter === tab.id
                      ? 'bg-[#1D4ED8] text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Empty state for signed-in user with no exams yet */}
        {userProfile && myQuizzes.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <div className="max-w-md mx-auto space-y-1.5">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Tu historial de exámenes está vacío
              </h3>
              <p className="text-sm text-slate-600">
                Crea tu primer examen con preguntas de opción múltiple y verdadero o falso, o carga
                nuestros 3 exámenes de ejemplo para empezar de inmediato.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onCreateExam}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Crear mi primer examen</span>
              </button>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedSamples}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#F3E8FF] hover:bg-[#EDE9FE] border border-[#DDD6FE] text-[#5B21B6] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                <span>{seeding ? 'Cargando ejemplos...' : 'Cargar exámenes de ejemplo'}</span>
              </button>
            </div>
          </div>
        ) : filteredQuizzes.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
            <p className="text-sm text-slate-600">
              No se encontraron exámenes que coincidan con tu búsqueda o filtro actual.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredQuizzes.map((quiz) => {
              const mcqCount = quiz.questions.filter((q) => q.type === 'multiple_choice').length;
              const tfCount = quiz.questions.filter((q) => q.type === 'true_false').length;
              const isOwner = userProfile && quiz.authorId === userProfile.uid;

              return (
                <article
                  key={quiz.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5 shadow-xs hover:border-slate-300 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-lg font-bold text-slate-900 leading-snug">
                        {quiz.title}
                      </h3>
                      {isOwner && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onEditExam(quiz)}
                            title="Editar examen"
                            aria-label={`Editar ${quiz.title}`}
                            className="p-2 rounded-lg text-slate-500 hover:text-[#1D4ED8] hover:bg-blue-50 transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {confirmDeleteId === quiz.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteExam(quiz.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1 rounded-md bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                            >
                              Confirmar
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(quiz.id)}
                              title="Eliminar examen"
                              aria-label={`Eliminar ${quiz.title}`}
                              className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Zero-pill metadata */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
                      <span className="font-semibold text-slate-700">{quiz.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span>{quiz.questionCount} preguntas</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        {quiz.isPublic ? (
                          <>
                            <Globe className="w-3.5 h-3.5 text-[#1D4ED8]" />
                            Público
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5 text-slate-400" />
                            Privado
                          </>
                        )}
                      </span>
                    </div>

                    {quiz.description && (
                      <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                        {quiz.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 tabular-nums">
                      <span>Opción múltiple: {mcqCount}</span>
                      <span aria-hidden="true">·</span>
                      <span>V/F: {tfCount}</span>
                      {quiz.isPublic && (
                        <>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => onCopyShareCode(quiz.shareCode)}
                            className="inline-flex items-center gap-1 font-mono font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                            title="Copiar código para compartir"
                          >
                            <span>Código: {quiz.shareCode}</span>
                            <Copy className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onPlayExam(quiz)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Modo Examen</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onPlayTrueFalse(quiz)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
                    >
                      <Gamepad2 className="w-4 h-4 text-[#7C3AED]" />
                      <span>Juego V/F</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Secondary quick links to Community & Study Games */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Tarjetas dinámicas de Verdadero o Falso
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Estudia más rápido respondiendo afirmaciones en segundos, acumula rachas y revisa
              explicaciones instantáneas para mejorar tu nota.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={onOpenGames}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F3E8FF] hover:bg-[#EDE9FE] border border-[#DDD6FE] text-[#5B21B6] text-sm font-semibold transition-colors cursor-pointer"
            >
              <Gamepad2 className="w-4 h-4" />
              <span>Ir a Juegos de Estudio</span>
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Comunidad de profesores y estudiantes
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Explora exámenes públicos de otros usuarios, únete con un código, deja tus dudas en
              los comentarios y compara puntuaciones.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={onOpenCommunity}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors cursor-pointer"
            >
              <Users className="w-4 h-4 text-[#1D4ED8]" />
              <span>Explorar Comunidad</span>
            </button>
          </div>
        </div>
      </section>

      {/* Integrated Study Companions Studio */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Compañeros de estudio en EduQuiz
            </h3>
            <p className="text-sm text-slate-600 mt-0.5">
              Elige a Kira, Pati o pokitoski para estudiar acompañado en cada examen y juego.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-[#F3E8FF] border border-[#DDD6FE] rounded-xl px-4 py-2.5 max-w-md">
            <span className="text-xs font-bold text-[#6D28D9] shrink-0">
              {getCompanionById(activeCompanionId).name}:
            </span>
            <p className="text-xs font-medium text-[#4C1D95] leading-snug">
              “{companionMessage}”
            </p>
            <button
              type="button"
              onClick={onTapCompanion}
              className="text-[11px] font-bold text-[#1D4ED8] hover:underline shrink-0 cursor-pointer"
            >
              Saludar
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {COMPANIONS.map((companion) => {
            const isSelected = companion.id === activeCompanionId;
            return (
              <button
                key={companion.id}
                type="button"
                onClick={() => onSelectCompanion(companion.id)}
                className={`text-left p-5 rounded-xl border flex items-center gap-4 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#F3E8FF] border-[#C4B5FD] text-[#4C1D95]'
                    : 'bg-slate-50 border-slate-200 hover:bg-white hover:border-[#1D4ED8]/40 text-slate-900'
                }`}
              >
                <CompanionMascot
                  id={companion.id}
                  mood={isSelected ? companionMood : 'idle'}
                  size="sm"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold">{companion.name}</span>
                    <span className="text-xs font-semibold opacity-75">
                      {isSelected ? 'Activo' : companion.species}
                    </span>
                  </div>
                  <p className="text-xs opacity-85 leading-relaxed">{companion.tagline}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
