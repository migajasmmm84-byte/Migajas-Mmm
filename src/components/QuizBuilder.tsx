import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Globe,
  Lock,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { CompanionId, CompanionMood } from '../data/companions';
import { BLUEPRINT_LIMITS, QuestionType, Quiz, QuizInput, QuizQuestion } from '../types/quiz';
import { CompanionPanel } from './CompanionPanel';

interface QuizBuilderProps {
  initialQuiz?: Quiz | null;
  companionId: CompanionId;
  companionMood: CompanionMood;
  companionMessage: string;
  reactionKey: number;
  onSelectCompanion: (id: CompanionId) => void;
  onTapCompanion: () => void;
  onSave: (input: QuizInput) => Promise<void>;
  onCancel: () => void;
}

const SUBJECT_SUGGESTIONS = [
  'Matemáticas',
  'Biología',
  'Historia',
  'Lengua y Literatura',
  'Física',
  'Química',
  'Tecnología',
  'Inglés',
  'Geografía',
  'General',
];

function createEmptyQuestion(type: QuestionType): QuizQuestion {
  const id = `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  if (type === 'true_false') {
    return {
      id,
      type: 'true_false',
      prompt: '',
      options: ['Verdadero', 'Falso'],
      correctIndex: 0,
      explanation: '',
    };
  }
  return {
    id,
    type: 'multiple_choice',
    prompt: '',
    options: ['', '', '', ''],
    correctIndex: 0,
    explanation: '',
  };
}

export function QuizBuilder({
  initialQuiz,
  companionId,
  companionMood,
  companionMessage,
  reactionKey,
  onSelectCompanion,
  onTapCompanion,
  onSave,
  onCancel,
}: QuizBuilderProps) {
  const [title, setTitle] = useState(initialQuiz?.title ?? '');
  const [subject, setSubject] = useState(initialQuiz?.subject ?? 'Matemáticas');
  const [description, setDescription] = useState(initialQuiz?.description ?? '');
  const [isPublic, setIsPublic] = useState(initialQuiz?.isPublic ?? true);
  const [questions, setQuestions] = useState<QuizQuestion[]>(
    initialQuiz && initialQuiz.questions.length > 0
      ? initialQuiz.questions.map((q) => ({ ...q, options: [...q.options] }))
      : [createEmptyQuestion('multiple_choice'), createEmptyQuestion('true_false')]
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAddQuestion = (type: QuestionType) => {
    if (questions.length >= BLUEPRINT_LIMITS.MAX_QUESTIONS) {
      setErrorMsg(`El máximo permitido por examen es de ${BLUEPRINT_LIMITS.MAX_QUESTIONS} preguntas.`);
      return;
    }
    setQuestions((prev) => [...prev, createEmptyQuestion(type)]);
    setErrorMsg(null);
  };

  const handleUpdateQuestion = (index: number, patch: Partial<QuizQuestion>) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === index ? { ...q, ...patch } : q))
    );
  };

  const handleUpdateOption = (qIndex: number, optIndex: number, value: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q;
        const nextOptions = [...q.options];
        nextOptions[optIndex] = value;
        return { ...q, options: nextOptions };
      })
    );
  };

  const handleAddOption = (qIndex: number) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex || q.options.length >= 4) return q;
        return { ...q, options: [...q.options, ''] };
      })
    );
  };

  const handleRemoveOption = (qIndex: number, optIndex: number) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex || q.options.length <= 2) return q;
        const nextOptions = q.options.filter((_, idx) => idx !== optIndex);
        let nextCorrect = q.correctIndex;
        if (optIndex === q.correctIndex) nextCorrect = 0;
        else if (optIndex < q.correctIndex) nextCorrect = q.correctIndex - 1;
        return { ...q, options: nextOptions, correctIndex: nextCorrect };
      })
    );
  };

  const handleMoveQuestion = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= questions.length) return;
    setQuestions((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleDuplicateQuestion = (index: number) => {
    if (questions.length >= BLUEPRINT_LIMITS.MAX_QUESTIONS) return;
    const source = questions[index];
    const copy: QuizQuestion = {
      ...source,
      id: `q_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      options: [...source.options],
    };
    setQuestions((prev) => {
      const next = [...prev];
      next.splice(index + 1, 0, copy);
      return next;
    });
  };

  const handleDeleteQuestion = (index: number) => {
    if (questions.length <= 1) {
      setErrorMsg('El examen debe tener al menos 1 pregunta.');
      return;
    }
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanTitle = title.trim();
    if (cleanTitle.length < BLUEPRINT_LIMITS.MIN_TITLE_LENGTH) {
      setErrorMsg('Escribe un título de al menos 2 caracteres para el examen.');
      return;
    }

    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      if (!q.prompt.trim()) {
        setErrorMsg(`La pregunta ${i + 1} no puede estar vacía.`);
        return;
      }
      if (q.type === 'multiple_choice') {
        const filledOptions = q.options.map((o) => o.trim()).filter(Boolean);
        if (filledOptions.length < 2) {
          setErrorMsg(`La pregunta ${i + 1} necesita al menos 2 opciones con texto.`);
          return;
        }
        if (!q.options[q.correctIndex]?.trim()) {
          setErrorMsg(`Selecciona una opción válida con texto como respuesta correcta en la pregunta ${i + 1}.`);
          return;
        }
      }
    }

    setSaving(true);
    try {
      await onSave({
        title: cleanTitle,
        subject: subject.trim() || 'General',
        description: description.trim(),
        isPublic,
        questions,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar el examen.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al inicio</span>
        </button>
        <span className="text-xs font-medium text-slate-500 tabular-nums">
          {questions.length} / {BLUEPRINT_LIMITS.MAX_QUESTIONS} preguntas
        </span>
      </div>

      <div className="mb-6">
        <CompanionPanel
          variant="banner"
          companionId={companionId}
          mood={companionMood}
          message={companionMessage}
          reactionKey={reactionKey}
          onSelectCompanion={onSelectCompanion}
          onTapCompanion={onTapCompanion}
        />
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Exam Metadata Section */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                {initialQuiz && !initialQuiz.isStarterSample ? 'Editar examen' : 'Crear nuevo examen'}
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                Configura los datos generales y agrega preguntas de opción múltiple o verdadero y falso.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label htmlFor="quiz-title" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Título del examen
              </label>
              <input
                id="quiz-title"
                type="text"
                maxLength={BLUEPRINT_LIMITS.MAX_TITLE_LENGTH}
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Evaluación Parcial: Sistema Solar y Gravedad"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </div>

            <div>
              <label htmlFor="quiz-subject" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Materia o asignatura
              </label>
              <input
                id="quiz-subject"
                type="text"
                list="eduquiz-subjects"
                maxLength={BLUEPRINT_LIMITS.MAX_SUBJECT_LENGTH}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ej. Biología, Historia, Matemáticas..."
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
              <datalist id="eduquiz-subjects">
                {SUBJECT_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </div>

            <div>
              <span className="block text-sm font-semibold text-slate-800 mb-1.5">
                Visibilidad y colaboración
              </span>
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setIsPublic(true)}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    isPublic
                      ? 'bg-white text-[#1D4ED8] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Público (Comunidad)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPublic(false)}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    !isPublic
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Solo privado</span>
                </button>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="quiz-desc" className="block text-sm font-semibold text-slate-800 mb-1.5">
                Descripción o instrucciones (opcional)
              </label>
              <textarea
                id="quiz-desc"
                rows={2}
                maxLength={BLUEPRINT_LIMITS.MAX_DESC_LENGTH}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Indica los temas que cubre este examen o consejos para tus estudiantes..."
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </div>
          </div>
        </section>

        {/* Questions List */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Preguntas del examen ({questions.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleAddQuestion('multiple_choice')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Opción Múltiple</span>
              </button>
              <button
                type="button"
                onClick={() => handleAddQuestion('true_false')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#7C3AED]" />
                <span>Agregar Verdadero / Falso</span>
              </button>
            </div>
          </div>

          {questions.map((question, qIdx) => (
            <div
              key={question.id}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 shadow-xs"
            >
              {/* Question Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="font-display text-sm font-bold text-slate-900 tabular-nums">
                    Pregunta {qIdx + 1}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <select
                    aria-label={`Tipo de pregunta ${qIdx + 1}`}
                    value={question.type}
                    onChange={(e) => {
                      const nextType = e.target.value as QuestionType;
                      if (nextType === 'true_false') {
                        handleUpdateQuestion(qIdx, {
                          type: 'true_false',
                          options: ['Verdadero', 'Falso'],
                          correctIndex: 0,
                        });
                      } else {
                        handleUpdateQuestion(qIdx, {
                          type: 'multiple_choice',
                          options: ['', '', '', ''],
                          correctIndex: 0,
                        });
                      }
                    }}
                    className="text-xs font-semibold text-[#1D4ED8] bg-transparent border border-slate-200 rounded-md px-2.5 py-1 focus:outline-none focus:border-[#1D4ED8] cursor-pointer"
                  >
                    <option value="multiple_choice">Opción múltiple</option>
                    <option value="true_false">Verdadero o Falso</option>
                  </select>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={qIdx === 0}
                    onClick={() => handleMoveQuestion(qIdx, -1)}
                    title="Subir pregunta"
                    className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={qIdx === questions.length - 1}
                    onClick={() => handleMoveQuestion(qIdx, 1)}
                    title="Bajar pregunta"
                    className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateQuestion(qIdx)}
                    title="Duplicar pregunta"
                    className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(qIdx)}
                    title="Eliminar pregunta"
                    className="p-1.5 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Prompt */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {question.type === 'true_false'
                    ? 'Afirmación para evaluar (Verdadero o Falso)'
                    : 'Enunciado de la pregunta'}
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={question.prompt}
                  onChange={(e) => handleUpdateQuestion(qIdx, { prompt: e.target.value })}
                  placeholder={
                    question.type === 'true_false'
                      ? 'Ej. La fotosíntesis ocurre exclusivamente durante la noche.'
                      : 'Ej. ¿Cuál es la capital de Australia?'
                  }
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
              </div>

              {/* Answer Options */}
              {question.type === 'true_false' ? (
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-700">
                    Respuesta correcta
                  </span>
                  <div className="grid grid-cols-2 gap-3">
                    {['Verdadero', 'Falso'].map((label, optIdx) => {
                      const isCorrect = question.correctIndex === optIdx;
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => handleUpdateQuestion(qIdx, { correctIndex: optIdx })}
                          className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                            isCorrect
                              ? 'bg-[#F3E8FF] border-[#C4B5FD] text-[#5B21B6]'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {isCorrect && <Check className="w-4 h-4 text-[#7C3AED]" />}
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">
                      Opciones (marca la respuesta correcta)
                    </span>
                    {question.options.length < 4 && (
                      <button
                        type="button"
                        onClick={() => handleAddOption(qIdx)}
                        className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        + Añadir opción
                      </button>
                    )}
                  </div>
                  <div className="space-y-2">
                    {question.options.map((opt, optIdx) => {
                      const isCorrect = question.correctIndex === optIdx;
                      const letter = String.fromCharCode(65 + optIdx);
                      return (
                        <div key={optIdx} className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleUpdateQuestion(qIdx, { correctIndex: optIdx })}
                            aria-label={`Marcar opción ${letter} como correcta`}
                            className={`w-9 h-9 rounded-lg border flex items-center justify-center text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                              isCorrect
                                ? 'bg-[#F3E8FF] border-[#C4B5FD] text-[#5B21B6]'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {isCorrect ? <Check className="w-4 h-4 text-[#7C3AED]" /> : letter}
                          </button>
                          <input
                            type="text"
                            maxLength={180}
                            value={opt}
                            onChange={(e) => handleUpdateOption(qIdx, optIdx, e.target.value)}
                            placeholder={`Opción ${letter}`}
                            className={`flex-1 px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 ${
                              isCorrect
                                ? 'bg-[#F3E8FF]/40 border-[#DDD6FE] text-slate-900 focus:border-[#7C3AED] focus:ring-[#7C3AED]/15'
                                : 'bg-white border-slate-300 text-slate-900 focus:border-[#1D4ED8] focus:ring-[#1D4ED8]/15'
                            }`}
                          />
                          {question.options.length > 2 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveOption(qIdx, optIdx)}
                              aria-label={`Quitar opción ${letter}`}
                              className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Didactic Explanation */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Explicación didáctica al responder (opcional)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={question.explanation}
                  onChange={(e) => handleUpdateQuestion(qIdx, { explanation: e.target.value })}
                  placeholder="Ej. Ayuda al estudiante explicando por qué esta es la respuesta correcta..."
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
                />
              </div>
            </div>
          ))}
        </section>

        {errorMsg && (
          <div
            role="alert"
            className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm font-medium"
          >
            {errorMsg}
          </div>
        )}

        {/* Bottom Action Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleAddQuestion('multiple_choice')}
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              + Opción Múltiple
            </button>
            <button
              type="button"
              onClick={() => handleAddQuestion('true_false')}
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              + Verdadero / Falso
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Guardando...' : 'Guardar examen'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
