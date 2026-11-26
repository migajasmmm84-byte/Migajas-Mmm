export type CompanionId = 'kira' | 'pati' | 'pokitoski';
export type CompanionMood = 'idle' | 'celebrate' | 'encourage' | 'curious';

export type CompanionSituation =
  | 'welcome'
  | 'correct'
  | 'streak'
  | 'mistake'
  | 'exam_start'
  | 'exam_pass'
  | 'exam_retry'
  | 'game_start'
  | 'game_win'
  | 'scanning'
  | 'scan_done'
  | 'building'
  | 'saved'
  | 'community'
  | 'progress'
  | 'tap';

export interface CompanionDefinition {
  id: CompanionId;
  name: string;
  species: string;
  referenceImageUrl: string;
  accentHex: string;
  tagline: string;
  greeting: string;
  personalQuotes: string[];
}

export const COMPANIONS: CompanionDefinition[] = [
  {
    id: 'kira',
    name: 'Kira',
    species: 'Ardilla',
    referenceImageUrl: '/assets/aistudio/IMG-20261123-WA0021_713538a4.jpg',
    accentHex: '#B45309',
    tagline: 'Alegre, curiosa y siempre lista para celebrar cada logro contigo.',
    greeting: '¡Hola! Soy Kira. Estudiemos juntos, estoy segura de que te irá muy bien.',
    personalQuotes: [
      '¡Guardo cada uno de tus avances como mi bellota favorita!',
      'Paso a paso estamos construyendo un gran resultado.',
      'Me encanta verte concentrado, ¡vamos por la siguiente!',
    ],
  },
  {
    id: 'pati',
    name: 'Pati',
    species: 'Patito',
    referenceImageUrl: '/assets/aistudio/IMG-20261123-WA0018_c2d7fea6.jpg',
    accentHex: '#CA8A04',
    tagline: 'Dulce y paciente, te acompaña con calma paso a paso.',
    greeting: '¡Hola! Soy Pati. Tómate tu tiempo, aquí estoy para apoyarte en cada pregunta.',
    personalQuotes: [
      'No hay prisa, lo importante es entender cada idea con calma.',
      'Estoy aquí a tu lado en cada página y en cada pregunta.',
      'Tu esfuerzo de hoy se notará muchísimo en tu próxima nota.',
    ],
  },
  {
    id: 'pokitoski',
    name: 'pokitoski',
    species: 'Papa',
    referenceImageUrl: '/assets/aistudio/file_000000001d8881f68756d23648d584b7_83e58aec.png',
    accentHex: '#15803D',
    tagline: 'Divertida y optimista, convierte cada repaso en un buen momento.',
    greeting: '¡Hola! Soy pokitoski. ¡Vamos a aprender juntos y pasarla genial!',
    personalQuotes: [
      '¡Ánimo! Con buena actitud cualquier tema difícil se vuelve pan comido.',
      '¡Aquí estoy echándote porras en todo momento!',
      'Cada vez que practicas te vuelves más experto. ¡Vamos!',
    ],
  },
];

export const SITUATIONAL_PHRASES: Record<Exclude<CompanionSituation, 'tap'>, string[]> = {
  welcome: [
    '¡Qué alegría verte por aquí! Elige un examen o escanea tus apuntes y empecemos.',
    'Estoy listo para acompañarte hoy. ¡Hagamos que estudiar sea agradable!',
    'No estás solo: aquí estoy contigo para repasar a tu ritmo.',
  ],
  correct: [
    'Lo hiciste genial.',
    'Eres increíble.',
    'Felicidades.',
    '¡Exacto! Se nota que estás dominando este tema.',
    '¡Muy bien pensado! Sigues sumando aciertos.',
    '¡Brillante respuesta! Vamos por más.',
  ],
  streak: [
    '¡Llevas una racha increíble! Sigue con esa concentración.',
    'Eres increíble. ¡Nadie te detiene hoy!',
    'Lo hiciste genial. ¡Estás imparable en este repaso!',
  ],
  mistake: [
    'Los errores te ayudan.',
    'Inténtalo de nuevo.',
    'Tu puedes.',
    'Confío en ti.',
    'Solo respira y vuelve a intentar.',
    'No pasa nada, equivocarse es parte normal de aprender.',
    'Tómate un respiro, revisa la pista y seguimos adelante.',
  ],
  exam_start: [
    '¡Mucho éxito! Lee cada pregunta con tranquilidad, confío en ti.',
    'Respira hondo, ya te preparaste para esto. ¡Tú puedes!',
    'Aquí estaré acompañándote durante todo el examen.',
  ],
  exam_pass: [
    'Felicidades. ¡Excelente calificación, todo tu esfuerzo valió la pena!',
    'Lo hiciste genial. ¡Superaste el examen con gran resultado!',
    'Eres increíble. ¡Qué orgullo ver cuánto has avanzado!',
  ],
  exam_retry: [
    'Los errores te ayudan. Ya sabes exactamente qué puntos repasar, ¡confío en ti!',
    'Solo respira y vuelve a intentar. Puedes repasar las preguntas falladas y subir tu nota.',
    'Tu puedes. Cada práctica te acerca más al resultado que quieres.',
  ],
  game_start: [
    '¡A jugar y aprender! Responde a tu ritmo, aquí estoy contigo.',
    '¡Modo dinámico activado! Demuestra todo lo que sabes.',
    '¡Vamos a divertirnos repasando estas tarjetas juntos!',
  ],
  game_win: [
    'Felicidades. ¡Completaste toda la partida con gran energía!',
    'Lo hiciste genial. ¡Aprender jugando se te da de maravilla!',
    'Eres increíble. ¡Terminaste todas las tarjetas!',
  ],
  scanning: [
    'Estoy leyendo tus apuntes con mucha atención para preparar tus actividades...',
    'Dame un momento mientras organizo tus notas en preguntas claras.',
  ],
  scan_done: [
    '¡Listo! Ya convertimos tus apuntes en juegos y exámenes. ¡A estudiar!',
    'Lo hiciste genial. Tus apuntes están listos para practicar.',
  ],
  building: [
    'Qué buen examen estás diseñando. Tus preguntas ayudarán muchísimo.',
    'Organiza cada pregunta con calma, ¡va a quedar excelente!',
  ],
  saved: [
    'Felicidades. Tu examen ya está guardado y listo para usarse.',
    'Lo hiciste genial. ¡Un gran material educativo listo en tu historial!',
  ],
  community: [
    'Aprender junto a otros profesores y estudiantes hace todo más enriquecedor.',
    'Explora exámenes de la comunidad, comparte ideas y deja tus comentarios.',
  ],
  progress: [
    'Mira todo lo que has practicado. Cada paso cuenta para mejorar tus notas.',
    'Tu constancia marca la diferencia. ¡Sigue así, confío en ti!',
  ],
};

export function pickRandomPhrase(list: string[], previous?: string): string {
  const candidates = previous && list.length > 1 ? list.filter((p) => p !== previous) : list;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function getPhraseForSituation(
  situation: CompanionSituation,
  companionId: CompanionId,
  previous?: string
): string {
  if (situation === 'tap') {
    const companion = getCompanionById(companionId);
    const pool = [
      ...companion.personalQuotes,
      'Tu puedes.',
      'Confío en ti.',
      'Lo hiciste genial.',
    ];
    return pickRandomPhrase(pool, previous);
  }
  return pickRandomPhrase(SITUATIONAL_PHRASES[situation], previous);
}

export function getCompanionById(id: CompanionId): CompanionDefinition {
  return COMPANIONS.find((c) => c.id === id) || COMPANIONS[0];
}
