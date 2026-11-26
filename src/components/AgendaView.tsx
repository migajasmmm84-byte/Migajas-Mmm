import {
  ArrowLeft,
  Bell,
  BellOff,
  BellRing,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { CompanionId, CompanionMood, CompanionSituation } from '../data/companions';
import { AgendaItem, AgendaItemInput, ReminderLeadMinutes } from '../types/quiz';
import { CompanionPanel } from './CompanionPanel';

interface AgendaViewProps {
  agendaTitle: string;
  items: AgendaItem[];
  isSignedIn: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
  companionId: CompanionId;
  companionMood: CompanionMood;
  companionMessage: string;
  reactionKey: number;
  onSelectCompanion: (id: CompanionId) => void;
  onTapCompanion: () => void;
  onCompanionEvent: (situation: CompanionSituation, customMessage?: string) => void;
  onUpdateTitle: (newTitle: string) => Promise<void>;
  onSaveItem: (input: AgendaItemInput, existingItem?: AgendaItem | null) => Promise<void>;
  onToggleCompleted: (item: AgendaItem, completed: boolean) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onRequestNotifications: () => Promise<void>;
  onTriggerTestReminder: () => void;
  onBackHome: () => void;
}

type AgendaFilter = 'upcoming' | 'completed' | 'all';

const REMINDER_OPTIONS: { value: ReminderLeadMinutes; label: string }[] = [
  { value: 0, label: 'A la hora exacta' },
  { value: 10, label: '10 minutos antes' },
  { value: 30, label: '30 minutos antes' },
  { value: 60, label: '1 hora antes' },
  { value: 1440, label: '1 día antes' },
];

function toDateTimeLocalValue(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function defaultFutureDateTimeLocal(): string {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  return toDateTimeLocalValue(d.getTime());
}

function formatReadableDateTime(ms: number): string {
  return new Date(ms).toLocaleString('es-MX', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getReminderLeadLabel(minutes: ReminderLeadMinutes): string {
  return REMINDER_OPTIONS.find((opt) => opt.value === minutes)?.label || `${minutes} min antes`;
}

export function AgendaView({
  agendaTitle,
  items,
  isSignedIn,
  notificationPermission,
  companionId,
  companionMood,
  companionMessage,
  reactionKey,
  onSelectCompanion,
  onTapCompanion,
  onCompanionEvent,
  onUpdateTitle,
  onSaveItem,
  onToggleCompleted,
  onDeleteItem,
  onRequestNotifications,
  onTriggerTestReminder,
  onBackHome,
}: AgendaViewProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(agendaTitle);
  const [savingTitle, setSavingTitle] = useState(false);

  const [filter, setFilter] = useState<AgendaFilter>('upcoming');
  const [editingItem, setEditingItem] = useState<AgendaItem | null>(null);
  const [activityName, setActivityName] = useState('');
  const [description, setDescription] = useState('');
  const [dateTimeValue, setDateTimeValue] = useState(() => defaultFutureDateTimeLocal());
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderMinutesBefore, setReminderMinutesBefore] = useState<ReminderLeadMinutes>(10);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filter === 'upcoming') return !item.completed;
      if (filter === 'completed') return item.completed;
      return true;
    });
  }, [items, filter]);

  const upcomingCount = useMemo(() => items.filter((i) => !i.completed).length, [items]);
  const completedCount = useMemo(() => items.filter((i) => i.completed).length, [items]);

  const handleSaveTitle = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = titleDraft.trim();
    if (!cleaned) return;
    setSavingTitle(true);
    try {
      await onUpdateTitle(cleaned);
      setEditingTitle(false);
      setFeedback(`Nombre actualizado a "${cleaned}".`);
    } finally {
      setSavingTitle(false);
    }
  };

  const resetForm = () => {
    setEditingItem(null);
    setActivityName('');
    setDescription('');
    setDateTimeValue(defaultFutureDateTimeLocal());
    setReminderEnabled(true);
    setReminderMinutesBefore(10);
    setFormError(null);
  };

  const handleStartEditItem = (item: AgendaItem) => {
    setEditingItem(item);
    setActivityName(item.title);
    setDescription(item.description);
    setDateTimeValue(toDateTimeLocalValue(item.scheduledAtMs));
    setReminderEnabled(item.reminderEnabled);
    setReminderMinutesBefore(item.reminderMinutesBefore);
    setFormError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFeedback(null);

    const cleanName = activityName.trim();
    if (cleanName.length < 2) {
      setFormError('Escribe el nombre de la actividad (mínimo 2 caracteres).');
      return;
    }

    const parsedMs = new Date(dateTimeValue).getTime();
    if (Number.isNaN(parsedMs)) {
      setFormError('Selecciona una fecha y hora válida.');
      return;
    }

    setSubmitting(true);
    try {
      await onSaveItem(
        {
          title: cleanName,
          description: description.trim(),
          scheduledAtMs: parsedMs,
          reminderEnabled,
          reminderMinutesBefore,
        },
        editingItem
      );

      if (reminderEnabled && notificationPermission === 'default') {
        await onRequestNotifications();
      }

      onCompanionEvent(
        'saved',
        editingItem
          ? `Actualizamos "${cleanName}" en tu agenda. ¡Todo bien organizado!`
          : `¡Anotado! "${cleanName}" quedó guardado en tu agenda.`
      );
      setFeedback(
        editingItem
          ? `Actividad "${cleanName}" actualizada.`
          : `Actividad "${cleanName}" agregada a ${agendaTitle}.`
      );
      resetForm();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo guardar la actividad.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-6 items-start">
      <div className="space-y-6 min-w-0">
        {/* Back + Editable Title Header */}
        <div className="flex flex-col gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 self-start min-h-[40px] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al inicio</span>
          </button>

          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="min-w-0 flex-1">
                {editingTitle ? (
                  <form onSubmit={handleSaveTitle} className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                      maxLength={80}
                      autoFocus
                      aria-label="Editar nombre de la agenda"
                      className="flex-1 min-w-[200px] px-3.5 py-2 border border-[#1D4ED8] rounded-lg text-lg font-display font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                    />
                    <button
                      type="submit"
                      disabled={savingTitle}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold cursor-pointer min-h-[42px]"
                    >
                      <Check className="w-4 h-4" />
                      <span>Guardar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTitleDraft(agendaTitle);
                        setEditingTitle(false);
                      }}
                      className="px-3 py-2 rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer min-h-[42px]"
                    >
                      Cancelar
                    </button>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h1 className="font-display text-2xl font-bold text-slate-900 truncate">
                          {agendaTitle}
                        </h1>
                        <button
                          type="button"
                          onClick={() => {
                            setTitleDraft(agendaTitle);
                            setEditingTitle(true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                          title="Editar nombre de tu agenda"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Editar nombre</span>
                        </button>
                      </div>
                      <p className="text-sm text-slate-600 mt-0.5">
                        Organiza tus actividades, fechas importantes de exámenes y recordatorios.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={onRequestNotifications}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
                  >
                    <Bell className="w-4 h-4" />
                    <span>Activar notificaciones</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onTriggerTestReminder}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F3E8FF] border border-[#DDD6FE] hover:bg-[#EDE9FE] text-[#5B21B6] text-xs font-semibold cursor-pointer min-h-[40px]"
                >
                  <BellRing className="w-4 h-4 text-[#7C3AED]" />
                  <span>Probar notificación</span>
                </button>
              </div>
            </div>

            {!isSignedIn && (
              <p className="text-xs text-slate-500 border-t border-slate-100 pt-3">
                Tus actividades se guardan en este dispositivo. Si inicias sesión con Google, se
                sincronizarán automáticamente en tu cuenta.
              </p>
            )}
          </section>
        </div>

        {/* Soft Purple Feedback */}
        {feedback && (
          <div
            role="status"
            className="bg-[#F3E8FF] border border-[#DDD6FE] text-[#5B21B6] rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-sm font-medium"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#7C3AED] shrink-0" />
              <span>{feedback}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-semibold hover:underline cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Create / Edit Activity Form */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs">
          <h2 className="font-display text-lg font-bold text-slate-900 mb-4">
            {editingItem ? 'Editar actividad programada' : 'Nueva actividad o fecha importante'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Nombre de la actividad a realizar *
                </label>
                <input
                  type="text"
                  value={activityName}
                  onChange={(e) => setActivityName(e.target.value)}
                  maxLength={120}
                  placeholder="Ej. Examen parcial de Biología, Entrega de proyecto, Repasar apuntes..."
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Descripción
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={400}
                  rows={2}
                  placeholder="Temas a repasar, aula, materiales o notas clave..."
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Fecha y hora de realización *
                </label>
                <input
                  type="datetime-local"
                  value={dateTimeValue}
                  onChange={(e) => setDateTimeValue(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Recordatorio y notificación
                </label>
                <div className="flex flex-col gap-2">
                  <label className="inline-flex items-center gap-2.5 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-800 cursor-pointer min-h-[42px]">
                    <input
                      type="checkbox"
                      checked={reminderEnabled}
                      onChange={(e) => setReminderEnabled(e.target.checked)}
                      className="rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                    />
                    <span>Recibir notificación de recordatorio</span>
                  </label>

                  {reminderEnabled && (
                    <select
                      aria-label="Anticipación del recordatorio"
                      value={reminderMinutesBefore}
                      onChange={(e) =>
                        setReminderMinutesBefore(Number(e.target.value) as ReminderLeadMinutes)
                      }
                      className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                    >
                      {REMINDER_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          Avisar: {opt.label}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            </div>

            {formError && (
              <p className="text-xs font-semibold text-rose-600">{formError}</p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 min-h-[44px]"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>
                  {submitting
                    ? 'Guardando...'
                    : editingItem
                    ? 'Guardar cambios'
                    : 'Agregar a la agenda'}
                </span>
              </button>
              {editingItem && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold cursor-pointer min-h-[44px]"
                >
                  Cancelar edición
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Activities List */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Actividades registradas ({items.length})
            </h2>
            <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg self-start">
              {(
                [
                  { id: 'upcoming', label: `Pendientes (${upcomingCount})` },
                  { id: 'completed', label: `Completadas (${completedCount})` },
                  { id: 'all', label: `Todas (${items.length})` },
                ] as { id: AgendaFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer min-h-[36px] ${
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

          {filteredItems.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-800">
                {filter === 'completed'
                  ? 'Aún no has marcado actividades como completadas.'
                  : 'No hay actividades pendientes en esta vista.'}
              </p>
              <p className="text-xs text-slate-500">
                Registra un examen, tarea o fecha importante arriba para recibir tu recordatorio a
                tiempo.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredItems.map((item) => {
                const isOverdue = !item.completed && item.scheduledAtMs < Date.now();
                return (
                  <article
                    key={item.id}
                    className={`bg-white border rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-colors ${
                      item.completed
                        ? 'border-slate-200 opacity-75'
                        : isOverdue
                        ? 'border-amber-300 bg-amber-50/30'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onToggleCompleted(item, !item.completed)}
                        aria-label={
                          item.completed
                            ? `Marcar "${item.title}" como pendiente`
                            : `Marcar "${item.title}" como completada`
                        }
                        className={`mt-0.5 w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          item.completed
                            ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                            : 'bg-white border-slate-300 hover:border-[#1D4ED8] text-transparent hover:text-[#1D4ED8]'
                        }`}
                      >
                        <Check className="w-4 h-4" />
                      </button>

                      <div className="min-w-0 space-y-1.5 flex-1">
                        <h3
                          className={`font-display text-base font-bold leading-snug ${
                            item.completed ? 'line-through text-slate-500' : 'text-slate-900'
                          }`}
                        >
                          {item.title}
                        </h3>

                        {item.description && (
                          <p className="text-sm text-slate-600 leading-relaxed">
                            {item.description}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 tabular-nums">
                          <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                            <Clock className="w-3.5 h-3.5 text-[#1D4ED8]" />
                            {formatReadableDateTime(item.scheduledAtMs)}
                          </span>
                          <span aria-hidden="true">·</span>
                          {item.reminderEnabled ? (
                            <span className="inline-flex items-center gap-1 text-[#6D28D9] font-medium">
                              <Bell className="w-3.5 h-3.5" />
                              Recordatorio: {getReminderLeadLabel(item.reminderMinutesBefore)}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-slate-400">
                              <BellOff className="w-3.5 h-3.5" />
                              Sin recordatorio
                            </span>
                          )}
                          {isOverdue && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-amber-700">
                                Fecha alcanzada
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                      <button
                        type="button"
                        onClick={() => handleStartEditItem(item)}
                        className="p-2.5 rounded-lg text-slate-500 hover:text-[#1D4ED8] hover:bg-blue-50 transition-colors cursor-pointer"
                        title="Editar actividad"
                        aria-label={`Editar ${item.title}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        className="p-2.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Eliminar actividad"
                        aria-label={`Eliminar ${item.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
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
