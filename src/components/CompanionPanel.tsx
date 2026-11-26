import { Heart, MessageCircleHeart, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  COMPANIONS,
  CompanionId,
  CompanionMood,
  getCompanionById,
} from '../data/companions';
import { CompanionMascot } from './CompanionMascot';

interface CompanionPanelProps {
  companionId: CompanionId;
  mood: CompanionMood;
  message: string;
  reactionKey: number;
  variant?: 'sidebar' | 'banner';
  onSelectCompanion: (id: CompanionId) => void;
  onTapCompanion: () => void;
}

export function CompanionPanel({
  companionId,
  mood,
  message,
  reactionKey,
  variant = 'sidebar',
  onSelectCompanion,
  onTapCompanion,
}: CompanionPanelProps) {
  const companion = getCompanionById(companionId);

  const surfaceClass =
    mood === 'celebrate'
      ? 'bg-[#F3E8FF] border-[#C4B5FD]'
      : mood === 'encourage'
      ? 'bg-blue-50 border-blue-200'
      : 'bg-white border-slate-200';

  const textClass =
    mood === 'celebrate'
      ? 'text-[#4C1D95]'
      : mood === 'encourage'
      ? 'text-[#1E3A8A]'
      : 'text-slate-900';

  if (variant === 'banner') {
    return (
      <section
        aria-label="Compañero de estudio"
        className={`border rounded-xl p-5 shadow-xs transition-colors ${surfaceClass}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onTapCompanion}
              title={`Saludar a ${companion.name}`}
              className="cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
            >
              <CompanionMascot id={companion.id} mood={mood} size="sm" />
            </button>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold">
                <span className={textClass}>{companion.name}</span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="text-slate-500 font-medium">{companion.species}</span>
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={`${reactionKey}-${message}`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className={`text-sm font-medium leading-snug ${textClass}`}
                >
                  {message}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 p-1 bg-white/80 border border-slate-200 rounded-lg">
              {COMPANIONS.map((item) => {
                const active = item.id === companion.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectCompanion(item.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#1D4ED8] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <aside
      aria-label="Espacio del compañero de estudio"
      className={`border rounded-xl p-5 shadow-xs flex flex-col justify-between gap-5 transition-colors ${surfaceClass}`}
    >
      {/* Header row with character identity */}
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
          {mood === 'celebrate' ? (
            <Sparkles className="w-4 h-4 text-[#7C3AED]" />
          ) : (
            <Heart className="w-4 h-4 text-[#1D4ED8]" />
          )}
          <span className={textClass}>
            {companion.name} · {companion.species}
          </span>
        </div>

        <button
          type="button"
          onClick={onTapCompanion}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
        >
          <MessageCircleHeart className="w-3.5 h-3.5" />
          <span>Ánimo</span>
        </button>
      </div>

      {/* Dedicated Living Character Stage */}
      <div className="flex flex-col items-center text-center gap-4 py-2">
        <button
          type="button"
          onClick={onTapCompanion}
          title={`Toca a ${companion.name}`}
          className="cursor-pointer rounded-2xl p-2 hover:bg-black/3 transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
        >
          <CompanionMascot id={companion.id} mood={mood} size="lg" />
        </button>

        {/* Integrated Speech Box (not floating!) */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${reactionKey}-${mood}-${message}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="w-full bg-white border border-slate-200/80 rounded-xl px-4 py-3.5 shadow-xs"
          >
            <p className={`text-sm font-semibold leading-relaxed ${textClass}`}>
              “{message}”
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Integrated Switcher */}
      <div className="pt-3 border-t border-black/8 space-y-2">
        <div className="text-[11px] font-semibold text-slate-500 text-center">
          Cambiar compañero
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {COMPANIONS.map((item) => {
            const active = item.id === companion.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectCompanion(item.id)}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer text-center ${
                  active
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-white/80 border border-slate-200 text-slate-700 hover:bg-white'
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
