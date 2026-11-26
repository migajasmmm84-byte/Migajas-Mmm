import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { CompanionId, CompanionMood } from '../data/companions';

interface CompanionMascotProps {
  id: CompanionId;
  mood: CompanionMood;
  size?: 'sm' | 'md' | 'lg';
}

export function CompanionMascot({ id, mood, size = 'md' }: CompanionMascotProps) {
  const [isBlinking, setIsBlinking] = useState(false);

  // Natural periodic eye blinking like a living creature
  useEffect(() => {
    let blinkTimer: number | undefined;
    const scheduleBlink = () => {
      const delay = 2600 + Math.random() * 2400;
      blinkTimer = window.setTimeout(() => {
        setIsBlinking(true);
        window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 140);
      }, delay);
    };
    scheduleBlink();
    return () => {
      if (blinkTimer) window.clearTimeout(blinkTimer);
    };
  }, []);

  const dimClass =
    size === 'lg' ? 'w-28 h-28' : size === 'sm' ? 'w-16 h-16' : 'w-24 h-24';

  const bodyMotion =
    mood === 'celebrate'
      ? {
          y: [0, -10, 0, -7, 0],
          rotate: [0, -4, 4, -3, 0],
          scale: [1, 1.06, 0.98, 1.04, 1],
          transition: { duration: 1.05, repeat: Infinity, repeatDelay: 0.4, ease: 'easeInOut' as const },
        }
      : mood === 'encourage'
      ? {
          y: [0, -2, 0],
          rotate: [0, -3.5, 3.5, 0],
          scale: [1, 1.02, 1],
          transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' as const },
        }
      : mood === 'curious'
      ? {
          y: [0, -3, 0],
          rotate: [-2, 2, -2],
          transition: { duration: 1.8, repeat: Infinity, ease: 'easeInOut' as const },
        }
      : {
          y: [0, -3.5, 0],
          scaleY: [1, 1.025, 1],
          scaleX: [1, 0.985, 1],
          transition: { duration: 3.0, repeat: Infinity, ease: 'easeInOut' as const },
        };

  if (id === 'kira') {
    return (
      <motion.div animate={bodyMotion} className={`${dimClass} relative select-none shrink-0`}>
        <svg viewBox="0 0 140 140" className="w-full h-full overflow-visible" aria-label="Kira la ardilla">
          {/* Soft ground shadow */}
          <ellipse cx="70" cy="128" rx="34" ry="6" fill="#CBD5E1" opacity="0.55" />

          {/* Bushy Squirrel Tail - animated wag */}
          <motion.g
            animate={{
              rotate: mood === 'celebrate' ? [-8, 12, -8] : [-3, 5, -3],
            }}
            transition={{
              duration: mood === 'celebrate' ? 0.55 : 2.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            style={{ originX: '92px', originY: '108px' }}
          >
            <path
              d="M88 110 C122 108, 134 68, 114 44 C104 32, 86 42, 88 64 C89 80, 84 96, 84 108 Z"
              fill="#A16227"
            />
            <path
              d="M92 102 C114 98, 123 70, 110 52 C104 45, 95 52, 95 66 Z"
              fill="#D99B58"
              opacity="0.7"
            />
          </motion.g>

          {/* Little Ears */}
          <motion.g
            animate={{ rotate: mood === 'celebrate' ? [-5, 5, -5] : [0, 3, 0] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            style={{ originX: '44px', originY: '38px' }}
          >
            <ellipse cx="42" cy="34" rx="11" ry="14" transform="rotate(-18 42 34)" fill="#854D1E" />
            <ellipse cx="43" cy="35" rx="6" ry="9" transform="rotate(-18 43 35)" fill="#FCA5A5" />
          </motion.g>
          <motion.g
            animate={{ rotate: mood === 'celebrate' ? [5, -5, 5] : [0, -3, 0] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            style={{ originX: '96px', originY: '38px' }}
          >
            <ellipse cx="98" cy="34" rx="11" ry="14" transform="rotate(18 98 34)" fill="#854D1E" />
            <ellipse cx="97" cy="35" rx="6" ry="9" transform="rotate(18 97 35)" fill="#FCA5A5" />
          </motion.g>

          {/* Torso */}
          <ellipse cx="70" cy="100" rx="28" ry="26" fill="#9A5B25" />
          <ellipse cx="70" cy="103" rx="18" ry="20" fill="#FEF3C7" />

          {/* Head */}
          <ellipse cx="70" cy="64" rx="35" ry="30" fill="#A16227" />
          {/* Cream Cheek Masks */}
          <ellipse cx="52" cy="70" rx="17" ry="16" fill="#FFFBEB" />
          <ellipse cx="88" cy="70" rx="17" ry="16" fill="#FFFBEB" />
          <ellipse cx="70" cy="76" rx="24" ry="15" fill="#FFFBEB" />

          {/* Fluffy Forehead Tuft */}
          <path d="M62 35 Q70 24 76 35 Q70 32 62 35 Z" fill="#854D1E" />

          {/* Rosy Cheeks */}
          <ellipse cx="43" cy="73" rx="6.5" ry="4" fill="#FDA4AF" opacity="0.65" />
          <ellipse cx="97" cy="73" rx="6.5" ry="4" fill="#FDA4AF" opacity="0.65" />

          {/* Expressive Eyebrows */}
          <motion.path
            d={
              mood === 'encourage'
                ? 'M45 48 Q53 45 59 49'
                : mood === 'celebrate'
                ? 'M45 44 Q52 39 59 44'
                : 'M46 46 Q52 44 58 46'
            }
            stroke="#5C3412"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <motion.path
            d={
              mood === 'encourage'
                ? 'M81 49 Q87 45 95 48'
                : mood === 'celebrate'
                ? 'M81 44 Q88 39 95 44'
                : 'M82 46 Q88 44 94 46'
            }
            stroke="#5C3412"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />

          {/* Eyes (Happy arches on celebrate, natural blink on idle/encourage) */}
          {mood === 'celebrate' && isBlinking ? (
            <>
              <path d="M46 58 Q53 51 60 58" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M80 58 Q87 51 94 58" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <motion.g
              animate={{ scaleY: isBlinking ? 0.1 : 1 }}
              transition={{ duration: 0.1 }}
              style={{ originY: '58px' }}
            >
              {/* Left Emerald Eye */}
              <circle cx="53" cy="58" r="9.5" fill="#166534" />
              <circle cx="53" cy="58" r="6.8" fill="#0F172A" />
              <motion.g
                animate={
                  mood === 'curious'
                    ? { x: [0, 2, -1, 0], y: [0, -1, 0] }
                    : { x: [0, 1, 0, -1, 0] }
                }
                transition={{ duration: 3.5, repeat: Infinity }}
              >
                <circle cx="50.5" cy="54.8" r="2.7" fill="#FFFFFF" />
                <circle cx="56" cy="60.5" r="1.2" fill="#FFFFFF" opacity="0.85" />
              </motion.g>

              {/* Right Emerald Eye */}
              <circle cx="87" cy="58" r="9.5" fill="#166534" />
              <circle cx="87" cy="58" r="6.8" fill="#0F172A" />
              <motion.g
                animate={
                  mood === 'curious'
                    ? { x: [0, 2, -1, 0], y: [0, -1, 0] }
                    : { x: [0, 1, 0, -1, 0] }
                }
                transition={{ duration: 3.5, repeat: Infinity }}
              >
                <circle cx="84.5" cy="54.8" r="2.7" fill="#FFFFFF" />
                <circle cx="90" cy="60.5" r="1.2" fill="#FFFFFF" opacity="0.85" />
              </motion.g>
            </motion.g>
          )}

          {/* Cute Pink Nose */}
          <ellipse cx="70" cy="69" rx="4.2" ry="3" fill="#FB7185" />

          {/* Expressive Mouth */}
          {mood === 'celebrate' ? (
            <g>
              <path d="M60 75 Q70 86 80 75 Z" fill="#BE123C" stroke="#5C3412" strokeWidth="1.6" />
              <rect x="67.5" y="75.5" width="5" height="3.2" rx="1" fill="#FFFFFF" />
            </g>
          ) : mood === 'encourage' ? (
            <path
              d="M62 76 Q70 81 78 76"
              stroke="#5C3412"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
          ) : (
            <path
              d="M63 75 Q70 81 77 75"
              stroke="#5C3412"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
          )}

          {/* Acorn Held in Paws */}
          <motion.g
            animate={
              mood === 'celebrate'
                ? { y: [0, -4, 0], rotate: [-4, 4, -4] }
                : { y: [0, -1, 0] }
            }
            transition={{ duration: 1.4, repeat: Infinity }}
            style={{ originX: '70px', originY: '112px' }}
          >
            {/* Acorn body */}
            <path d="M61 106 C61 120, 79 120, 79 106 Z" fill="#B45309" />
            {/* Acorn cap */}
            <path d="M59 107 C59 99, 81 99, 81 107 Z" fill="#78350F" />
            {/* Stem & Leaf */}
            <path d="M70 100 L70 94" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
            <path d="M70 95 Q78 89 81 94 Q75 98 70 95 Z" fill="#22C55E" />
          </motion.g>

          {/* Little Paws */}
          <ellipse cx="56" cy="107" rx="7" ry="5" fill="#9A5B25" />
          <ellipse cx="84" cy="107" rx="7" ry="5" fill="#9A5B25" />
        </svg>
      </motion.div>
    );
  }

  if (id === 'pati') {
    return (
      <motion.div animate={bodyMotion} className={`${dimClass} relative select-none shrink-0`}>
        <svg viewBox="0 0 140 140" className="w-full h-full overflow-visible" aria-label="Pati el patito">
          {/* Soft ground shadow */}
          <ellipse cx="70" cy="128" rx="34" ry="6" fill="#CBD5E1" opacity="0.55" />

          {/* Orange Webbed Feet */}
          <ellipse cx="54" cy="121" rx="9" ry="4.5" fill="#F97316" />
          <ellipse cx="86" cy="121" rx="9" ry="4.5" fill="#F97316" />

          {/* Left & Right Flapping Wings */}
          <motion.ellipse
            cx="32"
            cy="95"
            rx="13"
            ry="8"
            fill="#FDE68A"
            stroke="#F59E0B"
            strokeWidth="1"
            animate={
              mood === 'celebrate'
                ? { rotate: [-25, 20, -25] }
                : mood === 'encourage'
                ? { rotate: [-12, 4, -12] }
                : { rotate: [-8, 4, -8] }
            }
            transition={{ duration: mood === 'celebrate' ? 0.45 : 2.2, repeat: Infinity }}
            style={{ originX: '42px', originY: '92px' }}
          />
          <motion.ellipse
            cx="108"
            cy="95"
            rx="13"
            ry="8"
            fill="#FDE68A"
            stroke="#F59E0B"
            strokeWidth="1"
            animate={
              mood === 'celebrate'
                ? { rotate: [25, -20, 25] }
                : mood === 'encourage'
                ? { rotate: [12, -4, 12] }
                : { rotate: [8, -4, 8] }
            }
            transition={{ duration: mood === 'celebrate' ? 0.45 : 2.2, repeat: Infinity }}
            style={{ originX: '98px', originY: '92px' }}
          />

          {/* Cozy Yellow Hooded Poncho Body */}
          <ellipse cx="70" cy="96" rx="33" ry="26" fill="#FEF08A" stroke="#EAB308" strokeWidth="1.2" />
          <ellipse cx="70" cy="112" rx="22" ry="11" fill="#FFFFFF" />

          {/* Cute Twin Yellow Hood Tufts */}
          <motion.g
            animate={{ rotate: mood === 'celebrate' ? [-8, 8, -8] : [-2, 2, -2] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            style={{ originX: '70px', originY: '26px' }}
          >
            <ellipse cx="64" cy="23" rx="6" ry="7" fill="#FEF08A" stroke="#EAB308" strokeWidth="1" />
            <ellipse cx="76" cy="23" rx="6" ry="7" fill="#FEF08A" stroke="#EAB308" strokeWidth="1" />
          </motion.g>

          {/* Yellow Hoodie Outer Circle */}
          <circle cx="70" cy="58" r="34" fill="#FEF08A" stroke="#EAB308" strokeWidth="1.2" />

          {/* White Fluffy Duckling Face */}
          <ellipse cx="70" cy="61" rx="27" ry="25" fill="#FFFFFF" />

          {/* Rosy Cheeks */}
          <ellipse cx="49" cy="66" rx="6" ry="4" fill="#FDA4AF" opacity="0.7" />
          <ellipse cx="91" cy="66" rx="6" ry="4" fill="#FDA4AF" opacity="0.7" />

          {/* Eyebrows */}
          {mood === 'encourage' && (
            <>
              <path d="M49 48 Q54 45 59 49" stroke="#64748B" strokeWidth="2" strokeLinecap="round" fill="none" />
              <path d="M81 49 Q86 45 91 48" stroke="#64748B" strokeWidth="2" strokeLinecap="round" fill="none" />
            </>
          )}

          {/* Expressive Eyes */}
          {mood === 'celebrate' ? (
            <>
              <path d="M48 59 Q54 51 60 59" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M80 59 Q86 51 92 59" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <motion.g
              animate={{ scaleY: isBlinking ? 0.1 : 1 }}
              transition={{ duration: 0.1 }}
              style={{ originY: '58px' }}
            >
              <circle cx="54" cy="58" r="5.5" fill="#0F172A" />
              <circle cx="52.3" cy="56" r="1.9" fill="#FFFFFF" />
              <circle cx="86" cy="58" r="5.5" fill="#0F172A" />
              <circle cx="84.3" cy="56" r="1.9" fill="#FFFFFF" />
            </motion.g>
          )}

          {/* Expressive Orange Beak */}
          {mood === 'celebrate' ? (
            <g>
              <ellipse cx="70" cy="64" rx="8.5" ry="4.5" fill="#FB923C" />
              <path d="M63 65 Q70 74 77 65 Z" fill="#EA580C" />
            </g>
          ) : (
            <g>
              <ellipse cx="70" cy="64" rx="8" ry="4.2" fill="#FB923C" />
              <path d="M64 64.5 Q70 67.5 76 64.5" stroke="#C2410C" strokeWidth="1.5" fill="none" strokeLinecap="round" />
            </g>
          )}
        </svg>
      </motion.div>
    );
  }

  // pokitoski (Papa con sombrero)
  return (
    <motion.div animate={bodyMotion} className={`${dimClass} relative select-none shrink-0`}>
      <svg viewBox="0 0 140 140" className="w-full h-full overflow-visible" aria-label="pokitoski la papa">
        {/* Soft ground shadow */}
        <ellipse cx="70" cy="128" rx="30" ry="5.5" fill="#CBD5E1" opacity="0.55" />

        {/* Little Feet */}
        <ellipse cx="56" cy="122" rx="6.5" ry="4" fill="#78350F" />
        <ellipse cx="84" cy="122" rx="6.5" ry="4" fill="#78350F" />

        {/* Little Arms */}
        <motion.path
          d="M39 85 Q26 80 28 71"
          stroke="#78350F"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
          animate={
            mood === 'celebrate'
              ? { d: ['M39 85 Q24 72 26 60', 'M39 85 Q26 80 28 71', 'M39 85 Q24 72 26 60'] }
              : { d: ['M39 85 Q26 82 28 75', 'M39 85 Q27 84 29 77', 'M39 85 Q26 82 28 75'] }
          }
          transition={{ duration: mood === 'celebrate' ? 0.6 : 2.5, repeat: Infinity }}
        />
        <motion.path
          d="M101 85 Q114 80 112 71"
          stroke="#78350F"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
          animate={
            mood === 'celebrate'
              ? { d: ['M101 85 Q116 72 114 60', 'M101 85 Q114 80 112 71', 'M101 85 Q116 72 114 60'] }
              : { d: ['M101 85 Q114 82 112 75', 'M101 85 Q113 84 111 77', 'M101 85 Q114 82 112 75'] }
          }
          transition={{ duration: mood === 'celebrate' ? 0.6 : 2.5, repeat: Infinity }}
        />

        {/* Potato Body (faithful cream/tan tone & hand-drawn brown outline) */}
        <path
          d="M42 68 C40 46, 98 46, 98 68 C102 98, 95 120, 70 120 C45 120, 38 98, 42 68 Z"
          fill="#F5E6C8"
          stroke="#6B4423"
          strokeWidth="3.2"
        />

        {/* Subtle Rosy Cheeks */}
        <ellipse cx="49" cy="79" rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.55" />
        <ellipse cx="91" cy="79" rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.55" />

        {/* Expressive Eyebrows */}
        <path
          d={mood === 'encourage' ? 'M50 60 Q56 57 62 61' : 'M50 58 Q56 54 62 58'}
          stroke="#6B4423"
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d={mood === 'encourage' ? 'M78 61 Q84 57 90 60' : 'M78 58 Q84 54 90 58'}
          stroke="#6B4423"
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />

        {/* Big Expressive Dark Eyes */}
        {mood === 'celebrate' ? (
          <>
            <path d="M50 71 Q56 63 62 71" stroke="#4A2C11" strokeWidth="3.2" strokeLinecap="round" fill="none" />
            <path d="M78 71 Q84 63 90 71" stroke="#4A2C11" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          </>
        ) : (
          <motion.g
            animate={{ scaleY: isBlinking ? 0.1 : 1 }}
            transition={{ duration: 0.1 }}
            style={{ originY: '70px' }}
          >
            <circle cx="56" cy="70" r="7.5" fill="#4A2C11" />
            <circle cx="53.8" cy="67.5" r="2.5" fill="#FFFFFF" />
            <circle cx="58.2" cy="72" r="1.2" fill="#FFFFFF" opacity="0.85" />

            <circle cx="84" cy="70" r="7.5" fill="#4A2C11" />
            <circle cx="81.8" cy="67.5" r="2.5" fill="#FFFFFF" />
            <circle cx="86.2" cy="72" r="1.2" fill="#FFFFFF" opacity="0.85" />
          </motion.g>
        )}

        {/* Cute Expressive Mouth */}
        {mood === 'celebrate' ? (
          <path d="M62 84 Q70 94 78 84 Z" fill="#E11D48" stroke="#6B4423" strokeWidth="2" />
        ) : mood === 'encourage' ? (
          <path d="M64 85 Q70 89 76 85" stroke="#6B4423" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        ) : (
          <path d="M66 84 L74 84 L70 89 Z" fill="#FDE68A" stroke="#6B4423" strokeWidth="2.2" strokeLinejoin="round" />
        )}

        {/* Iconic Mexican Sombrero - Tilts happily */}
        <motion.g
          animate={
            mood === 'celebrate'
              ? { y: [0, -6, 0], rotate: [-5, 5, -5] }
              : { rotate: [-1.5, 1.5, -1.5] }
          }
          transition={{ duration: mood === 'celebrate' ? 0.7 : 2.8, repeat: Infinity }}
          style={{ originX: '70px', originY: '48px' }}
        >
          {/* Crown */}
          <path
            d="M52 43 C54 22, 86 22, 88 43 Z"
            fill="#E5B97A"
            stroke="#6B4423"
            strokeWidth="2.8"
          />
          {/* Brim */}
          <ellipse cx="70" cy="46" rx="44" ry="12" fill="#D9A05B" stroke="#6B4423" strokeWidth="2.8" />
          {/* Colorful Red & Green Geometric Band */}
          <path d="M35 45 L45 40 L52 46 Z" fill="#DC2626" />
          <path d="M52 46 L61 39 L69 47 Z" fill="#16A34A" />
          <path d="M69 47 L78 39 L87 46 Z" fill="#DC2626" />
          <path d="M87 46 L96 40 L105 45 Z" fill="#16A34A" />
          {/* Little excitement lines above sombrero */}
          {mood === 'celebrate' && (
            <>
              <path d="M62 17 L59 11" stroke="#7C3AED" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M78 17 L81 11" stroke="#7C3AED" strokeWidth="2.4" strokeLinecap="round" />
            </>
          )}
        </motion.g>
      </svg>
    </motion.div>
  );
}
