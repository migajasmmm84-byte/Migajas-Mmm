import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { CompanionId, getCompanionById } from '../data/companions';
import { CompanionMascot } from './CompanionMascot';

interface CompanionRoamerProps {
  companionId: CompanionId;
  /** Increment to request a rare celebratory walk/confetti check (throttled internally so it only happens rarely) */
  celebrationSignal: number;
}

interface ConfettiPiece {
  id: number;
  dx: number;
  dy: number;
  rotate: number;
  color: string;
  size: number;
  delay: number;
}

const CONFETTI_COLORS = [
  '#7C3AED', // Morado suave / acento
  '#1D4ED8', // Azul confianza
  '#F59E0B', // Dorado
  '#10B981', // Esmeralda
  '#FB7185', // Coral
];

const ROAM_MESSAGES: Record<CompanionId, string[]> = {
  kira: [
    '¡Hola! Salí a dar unos brincos para celebrar tu esfuerzo.',
    '¡Yuju! Confeti de alegría para ti, ¡sigue así!',
    '¡Pasaba por aquí a recordarte que lo estás haciendo genial!',
  ],
  pati: [
    '¡Cuac! Un saltito rápido por la pantalla para animarte.',
    '¡Confeti de ánimo! Tu constancia vale oro.',
    '¡Aquí estoy contigo en cada paso del camino!',
  ],
  pokitoski: [
    '¡Órale! Salí a brincar y lanzar confeti por tu dedicación.',
    '¡A celebrar cada avance con toda la actitud!',
    '¡Brincos de energía positiva para tu estudio de hoy!',
  ],
};

function createConfettiBurst(seed: number): ConfettiPiece[] {
  return Array.from({ length: 22 }).map((_, idx) => {
    const angle = (idx / 22) * Math.PI * 2 + (seed % 5) * 0.15;
    const distance = 58 + ((idx * 37 + seed * 13) % 75);
    return {
      id: idx,
      dx: Math.round(Math.cos(angle) * distance),
      dy: Math.round(Math.sin(angle) * distance - 36),
      rotate: ((idx * 55) % 360) - 180,
      color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
      size: 6 + (idx % 4) * 2,
      delay: (idx % 5) * 0.03,
    };
  });
}

export function CompanionRoamer({ companionId, celebrationSignal }: CompanionRoamerProps) {
  const prefersReducedMotion = useReducedMotion();
  const [roamState, setRoamState] = useState<{
    active: boolean;
    fromLeft: boolean;
    message: string;
    burstKey: number;
    confetti: ConfettiPiece[];
  }>({
    active: false,
    fromLeft: true,
    message: '',
    burstKey: 0,
    confetti: [],
  });

  const lastRoamAtRef = useRef<number>(0);
  const hideTimerRef = useRef<number | null>(null);
  const prevSignalRef = useRef<number>(celebrationSignal);

  const launchRareRoam = (forceRareChance = false) => {
    const now = Date.now();
    // Enforce cooldown of at least 95 seconds so it stays genuinely rare
    if (now - lastRoamAtRef.current < 95_000) return;
    if (forceRareChance && Math.random() > 0.35) return;

    lastRoamAtRef.current = now;
    const pool = ROAM_MESSAGES[companionId];
    const message = pool[Math.floor(Math.random() * pool.length)];
    const burstKey = now;

    setRoamState({
      active: true,
      fromLeft: Math.random() > 0.5,
      message,
      burstKey,
      confetti: createConfettiBurst(now % 100),
    });

    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      setRoamState((prev) => ({ ...prev, active: false }));
    }, 6200);
  };

  // Rare ambient stroll (only occasional check every ~2 minutes)
  useEffect(() => {
    const interval = window.setInterval(() => {
      launchRareRoam(true);
    }, 120_000);

    return () => {
      window.clearInterval(interval);
      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, [companionId]);

  // Trigger on rare milestone signals (e.g., exam pass / streak / game win), respecting cooldown
  useEffect(() => {
    if (celebrationSignal > prevSignalRef.current) {
      prevSignalRef.current = celebrationSignal;
      launchRareRoam(false);
    }
  }, [celebrationSignal, companionId]);

  const handleTapWhileRoaming = () => {
    const now = Date.now();
    setRoamState((prev) => ({
      ...prev,
      burstKey: now,
      confetti: createConfettiBurst(now % 100),
    }));
  };

  const companion = getCompanionById(companionId);

  return (
    <AnimatePresence>
      {roamState.active && (
        <div
          aria-live="polite"
          className="fixed inset-x-0 bottom-3 sm:bottom-6 z-50 pointer-events-none overflow-hidden h-44 sm:h-48"
        >
          <motion.div
            key={roamState.burstKey}
            initial={
              prefersReducedMotion
                ? { opacity: 0, x: '24vw' }
                : {
                    x: roamState.fromLeft ? '-18vw' : '105vw',
                    y: 0,
                    opacity: 1,
                  }
            }
            animate={
              prefersReducedMotion
                ? { opacity: [0, 1, 1, 0], x: '24vw' }
                : {
                    x: roamState.fromLeft
                      ? ['-18vw', '22vw', '52vw', '78vw', '112vw']
                      : ['105vw', '72vw', '44vw', '18vw', '-22vw'],
                    y: [0, -34, 0, -42, 0],
                    opacity: [1, 1, 1, 1, 0.9],
                  }
            }
            exit={{ opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? 4.5 : 6.0,
              ease: 'easeInOut',
            }}
            className="relative inline-flex items-end gap-3 pointer-events-auto"
          >
            {/* Confetti Particles */}
            {!prefersReducedMotion && (
              <div className="absolute left-12 top-6 pointer-events-none">
                {roamState.confetti.map((piece) => (
                  <motion.span
                    key={`${roamState.burstKey}-${piece.id}`}
                    initial={{ x: 0, y: 0, opacity: 1, scale: 0.7, rotate: 0 }}
                    animate={{
                      x: piece.dx,
                      y: piece.dy,
                      opacity: [1, 1, 0],
                      scale: [0.8, 1.15, 0.6],
                      rotate: piece.rotate,
                    }}
                    transition={{
                      duration: 1.5,
                      delay: 0.35 + piece.delay,
                      repeat: 2,
                      repeatDelay: 0.8,
                      ease: 'easeOut',
                    }}
                    style={{
                      backgroundColor: piece.color,
                      width: piece.size,
                      height: piece.size,
                    }}
                    className="absolute block rounded-xs"
                  />
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={handleTapWhileRoaming}
              aria-label={`Saludar a ${companion.name} y lanzar más confeti`}
              className="flex items-end gap-2 cursor-pointer focus:outline-none"
            >
              <CompanionMascot id={companionId} mood="celebrate" size="sm" />
              <div className="mb-8 max-w-[210px] sm:max-w-[250px] bg-[#F3E8FF] border border-[#DDD6FE] text-[#4C1D95] rounded-xl px-3 py-2 shadow-sm text-left">
                <div className="text-[11px] font-bold text-[#6D28D9]">{companion.name}</div>
                <p className="text-xs font-medium leading-snug">{roamState.message}</p>
              </div>
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
