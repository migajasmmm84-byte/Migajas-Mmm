import {
  CopyPlus,
  Gamepad2,
  Heart,
  KeyRound,
  LogIn,
  MessageSquare,
  Play,
  Search,
  Send,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CompanionId, CompanionMood } from '../data/companions';
import {
  addQuizComment,
  checkUserLikedQuiz,
  deleteQuizComment,
  subscribeQuizComments,
  toggleQuizLike,
} from '../services/firestoreService';
import { Attempt, BLUEPRINT_LIMITS, Quiz, QuizComment, UserProfile } from '../types/quiz';
import { CompanionPanel } from './CompanionPanel';

interface CommunityViewProps {
  userProfile: UserProfile | null;
  publicQuizzes: Quiz[];
  publicAttempts: Attempt[];
  companionId: CompanionId;
  companionMood: CompanionMood;
  companionMessage: string;
  reactionKey: number;
  onSelectCompanion: (id: CompanionId) => void;
  onTapCompanion: () => void;
  onSignIn: () => void;
  onPlayExam: (quiz: Quiz) => void;
  onPlayTrueFalse: (quiz: Quiz) => void;
  onCloneQuiz: (quiz: Quiz) => Promise<void>;
}

export function CommunityView({
  userProfile,
  publicQuizzes,
  publicAttempts,
  companionId,
  companionMood,
  companionMessage,
  reactionKey,
  onSelectCompanion,
  onTapCompanion,
  onSignIn,
  onPlayExam,
  onPlayTrueFalse,
  onCloneQuiz,
}: CommunityViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [shareCodeInput, setShareCodeInput] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [comments, setComments] = useState<QuizComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [likedByMe, setLikedByMe] = useState(false);
  const [togglingLike, setTogglingLike] = useState(false);
  const [cloningId, setCloningId] = useState<string | null>(null);

  const activeQuiz = useMemo(
    () => publicQuizzes.find((q) => q.id === activeQuizId) || null,
    [publicQuizzes, activeQuizId]
  );

  const filteredQuizzes = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return publicQuizzes.filter(
      (item) =>
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.authorName.toLowerCase().includes(q) ||
        item.shareCode.toLowerCase().includes(q)
    );
  }, [publicQuizzes, searchTerm]);

  const activeLeaderboard = useMemo(() => {
    if (!activeQuiz) return [];
    return publicAttempts
      .filter((a) => a.quizId === activeQuiz.id)
      .slice(0, 8);
  }, [publicAttempts, activeQuiz]);

  useEffect(() => {
    if (!activeQuiz || activeQuiz.isStarterSample || !userProfile) {
      setComments([]);
      setLikedByMe(false);
      return;
    }

    const unsub = subscribeQuizComments(activeQuiz.id, setComments);
    checkUserLikedQuiz(activeQuiz.id, userProfile.uid)
      .then(setLikedByMe)
      .catch(() => setLikedByMe(false));

    return () => unsub();
  }, [activeQuiz, userProfile]);

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    setCodeError(null);
    const code = shareCodeInput.trim().toUpperCase();
    if (!code) return;
    const found = publicQuizzes.find((q) => q.shareCode.toUpperCase() === code);
    if (!found) {
      setCodeError(`No encontramos ningún examen público con el código "${code}".`);
      return;
    }
    setActiveQuizId(found.id);
    setShareCodeInput('');
  };

  const handleToggleLike = async () => {
    if (!userProfile || !activeQuiz || activeQuiz.isStarterSample || togglingLike) return;
    setTogglingLike(true);
    try {
      const nextLiked = await toggleQuizLike(activeQuiz, userProfile.uid, likedByMe);
      setLikedByMe(nextLiked);
    } finally {
      setTogglingLike(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !activeQuiz || activeQuiz.isStarterSample) return;
    const text = commentText.trim();
    if (!text) return;
    setPostingComment(true);
    try {
      await addQuizComment(activeQuiz.id, userProfile, text);
      setCommentText('');
    } finally {
      setPostingComment(false);
    }
  };

  const handleClone = async (quiz: Quiz) => {
    if (!userProfile) {
      onSignIn();
      return;
    }
    setCloningId(quiz.id);
    try {
      await onCloneQuiz(quiz);
    } finally {
      setCloningId(null);
    }
  };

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

      {/* Community Header & Join by Code */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Comunidad de aprendizaje
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Descubre exámenes compartidos por profesores y estudiantes, únete con un código de
              clase, comenta dudas y compite en las tablas de puntuación.
            </p>
          </div>

          <form onSubmit={handleJoinByCode} className="flex items-center gap-2 shrink-0">
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                maxLength={12}
                value={shareCodeInput}
                onChange={(e) => {
                  setShareCodeInput(e.target.value.toUpperCase());
                  setCodeError(null);
                }}
                placeholder="Código (ej. BIO101)"
                className="w-44 pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-mono uppercase text-slate-900 placeholder:normal-case placeholder:font-sans focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              Unirse
            </button>
          </form>
        </div>

        {codeError && (
          <p className="text-xs font-medium text-rose-600">{codeError}</p>
        )}

        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="relative sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por materia, título o autor..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
            />
          </div>

          {!userProfile && (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Inicia sesión para comentar, dar Me gusta y guardar copias</span>
            </button>
          )}
        </div>
      </section>

      {/* Public Quizzes Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredQuizzes.map((quiz) => (
          <article
            key={quiz.id}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4 shadow-xs hover:border-slate-300 transition-colors"
          >
            <div className="space-y-2.5">
              <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">
                {quiz.title}
              </h2>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
                <span className="font-semibold text-slate-700">{quiz.subject}</span>
                <span aria-hidden="true">·</span>
                <span>Por {quiz.authorName}</span>
                <span aria-hidden="true">·</span>
                <span>{quiz.questionCount} preguntas</span>
              </div>
              {quiz.description && (
                <p className="text-sm text-slate-600 line-clamp-2">{quiz.description}</p>
              )}
              <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums pt-1">
                <span>{quiz.playsCount} partidas</span>
                <span aria-hidden="true">·</span>
                <span>{quiz.likesCount} me gusta</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[#1D4ED8]">{quiz.shareCode}</span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onPlayExam(quiz)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Practicar</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveQuizId(quiz.id)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#7C3AED]" />
                <span>Interactuar</span>
              </button>
            </div>
          </article>
        ))}
      </section>

      {/* Interactive Community Detail Modal */}
      {activeQuiz && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="community-modal-title"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-start justify-between gap-4">
              <div>
                <h2
                  id="community-modal-title"
                  className="font-display text-xl font-bold text-slate-900"
                >
                  {activeQuiz.title}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1 tabular-nums">
                  <span>{activeQuiz.subject}</span>
                  <span aria-hidden="true">·</span>
                  <span>Por {activeQuiz.authorName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-semibold text-[#1D4ED8]">
                    Código: {activeQuiz.shareCode}
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Cerrar ventana"
                onClick={() => setActiveQuizId(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {activeQuiz.description && (
                <p className="text-sm text-slate-600 leading-relaxed">{activeQuiz.description}</p>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const q = activeQuiz;
                    setActiveQuizId(null);
                    onPlayExam(q);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Iniciar Examen</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const q = activeQuiz;
                    setActiveQuizId(null);
                    onPlayTrueFalse(q);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F3E8FF] hover:bg-[#EDE9FE] border border-[#DDD6FE] text-[#5B21B6] text-xs font-semibold cursor-pointer"
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>Jugar Tarjetas V/F</span>
                </button>
                <button
                  type="button"
                  disabled={cloningId === activeQuiz.id}
                  onClick={() => handleClone(activeQuiz)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
                >
                  <CopyPlus className="w-3.5 h-3.5" />
                  <span>
                    {cloningId === activeQuiz.id ? 'Copiando...' : 'Copiar a mis exámenes'}
                  </span>
                </button>
                {!activeQuiz.isStarterSample && userProfile && (
                  <button
                    type="button"
                    disabled={togglingLike}
                    onClick={handleToggleLike}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      likedByMe
                        ? 'bg-[#F3E8FF] border-[#C4B5FD] text-[#5B21B6]'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${likedByMe ? 'fill-[#7C3AED] text-[#7C3AED]' : ''}`} />
                    <span className="tabular-nums">Me gusta ({activeQuiz.likesCount})</span>
                  </button>
                )}
              </div>

              {/* Leaderboard */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#7C3AED]" />
                  <span>Tabla de puntuaciones</span>
                </h3>
                {activeLeaderboard.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Aún no hay puntuaciones registradas en este examen. ¡Sé el primero en completarlo!
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                    {activeLeaderboard.map((att, idx) => (
                      <div
                        key={att.id}
                        className="px-4 py-2.5 flex items-center justify-between text-xs bg-white"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-semibold text-slate-400 w-5 tabular-nums">
                            #{idx + 1}
                          </span>
                          <span className="font-semibold text-slate-900">{att.userName}</span>
                          <span className="text-slate-500">
                            {att.mode === 'true_false_game' ? 'Juego V/F' : 'Examen'}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-[#6D28D9] tabular-nums">
                          {att.score}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Comments / Discussion */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#1D4ED8]" />
                  <span>Comentarios y dudas ({comments.length})</span>
                </h3>

                {activeQuiz.isStarterSample ? (
                  <p className="text-xs text-slate-500">
                    Los comentarios están disponibles en exámenes publicados por miembros de la comunidad.
                  </p>
                ) : !userProfile ? (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    Inicia sesión con Google para participar en los comentarios.
                  </button>
                ) : (
                  <>
                    <form onSubmit={handlePostComment} className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={BLUEPRINT_LIMITS.MAX_COMMENT_LENGTH}
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder="Escribe una duda sobre una pregunta o deja un comentario..."
                        className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
                      />
                      <button
                        type="submit"
                        disabled={postingComment || !commentText.trim()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Enviar</span>
                      </button>
                    </form>

                    {comments.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        Nadie ha comentado todavía. ¡Inicia la conversación!
                      </p>
                    ) : (
                      <div className="space-y-2.5 max-h-60 overflow-y-auto">
                        {comments.map((cmt) => (
                          <div
                            key={cmt.id}
                            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex items-start justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 text-xs">
                                <span className="font-semibold text-slate-900">
                                  {cmt.authorName}
                                </span>
                                <span aria-hidden="true" className="text-slate-300">
                                  ·
                                </span>
                                <span className="text-slate-500">
                                  {cmt.authorRole === 'teacher' ? 'Profesor' : 'Estudiante'}
                                </span>
                              </div>
                              <p className="text-sm text-slate-700 leading-relaxed">{cmt.text}</p>
                            </div>
                            {cmt.authorId === userProfile.uid && (
                              <button
                                type="button"
                                aria-label="Eliminar comentario"
                                onClick={() => deleteQuizComment(activeQuiz.id, cmt.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
