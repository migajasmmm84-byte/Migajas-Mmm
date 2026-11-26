import { Quiz, QuizQuestion } from '../types/quiz';

export interface SubjectDefinition {
  name: string;
  tagline: string;
  questions: QuizQuestion[];
}

export const CORE_SUBJECTS: SubjectDefinition[] = [
  {
    name: 'Matemáticas',
    tagline: 'Álgebra, geometría, porcentajes y cálculo básico.',
    questions: [
      {
        id: 'mat_1',
        type: 'multiple_choice',
        prompt: 'Si un producto cuesta $200 y tiene un 25% de descuento, ¿cuál es el precio final?',
        options: ['$150', '$175', '$125', '$160'],
        correctIndex: 0,
        explanation: 'El 25% de 200 es 50; al restarlo (200 - 50) obtenemos $150.',
      },
      {
        id: 'mat_2',
        type: 'multiple_choice',
        prompt: '¿Cuál es el valor de x en la ecuación 3x + 6 = 21?',
        options: ['x = 5', 'x = 7', 'x = 4', 'x = 9'],
        correctIndex: 0,
        explanation: '3x = 21 - 6 = 15, por lo tanto x = 15 / 3 = 5.',
      },
      {
        id: 'mat_3',
        type: 'true_false',
        prompt: 'La suma de los ángulos internos de cualquier triángulo siempre es igual a 180 grados.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 0,
        explanation: 'En geometría euclidiana, los tres ángulos internos de un triángulo suman 180°.',
      },
      {
        id: 'mat_4',
        type: 'multiple_choice',
        prompt: '¿Cuál es el área de un rectángulo de 8 cm de base y 5 cm de altura?',
        options: ['40 cm²', '26 cm²', '13 cm²', '35 cm²'],
        correctIndex: 0,
        explanation: 'El área de un rectángulo es base × altura: 8 × 5 = 40 cm².',
      },
      {
        id: 'mat_5',
        type: 'true_false',
        prompt: 'El número 1 se considera un número primo.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 1,
        explanation: 'Falso: un número primo debe tener exactamente dos divisores positivos distintos (1 y sí mismo).',
      },
    ],
  },
  {
    name: 'Biología',
    tagline: 'Célula, genética, ecosistemas y cuerpo humano.',
    questions: [
      {
        id: 'bio_1',
        type: 'multiple_choice',
        prompt: '¿Qué orgánulo celular se encarga principalmente de producir energía (ATP)?',
        options: ['Mitocondria', 'Ribosoma', 'Aparato de Golgi', 'Lisosoma'],
        correctIndex: 0,
        explanation: 'Las mitocondrias realizan la respiración celular para generar ATP.',
      },
      {
        id: 'bio_2',
        type: 'true_false',
        prompt: 'Las plantas realizan la fotosíntesis utilizando dióxido de carbono, agua y luz solar.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 0,
        explanation: 'La fotosíntesis transforma CO₂ y agua en glucosa y oxígeno gracias a la energía luminosa.',
      },
      {
        id: 'bio_3',
        type: 'multiple_choice',
        prompt: '¿Cuál es la molécula portadora de la información genética hereditaria?',
        options: ['ADN', 'Glucosa', 'Hemoglobina', 'Colágeno'],
        correctIndex: 0,
        explanation: 'El ácido desoxirribonucleico (ADN) almacena las instrucciones genéticas.',
      },
      {
        id: 'bio_4',
        type: 'true_false',
        prompt: 'Las células procariotas poseen un núcleo definido rodeado por membrana.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 1,
        explanation: 'Falso: las células procariotas (como las bacterias) carecen de núcleo delimitado por membrana.',
      },
      {
        id: 'bio_5',
        type: 'multiple_choice',
        prompt: '¿Qué tipo de célula sanguínea transporta oxígeno desde los pulmones al resto del cuerpo?',
        options: ['Glóbulo rojo', 'Plaqueta', 'Neutrófilo', 'Linfocito'],
        correctIndex: 0,
        explanation: 'Los glóbulos rojos contienen hemoglobina, especializada en transportar oxígeno.',
      },
    ],
  },
  {
    name: 'Historia',
    tagline: 'Civilizaciones antiguas, historia moderna y procesos clave.',
    questions: [
      {
        id: 'his_1',
        type: 'multiple_choice',
        prompt: '¿En qué año llegó Cristóbal Colón al continente americano?',
        options: ['1492', '1519', '1453', '1789'],
        correctIndex: 0,
        explanation: 'El primer viaje de Colón alcanzó América el 12 de octubre de 1492.',
      },
      {
        id: 'his_2',
        type: 'true_false',
        prompt: 'La Revolución Industrial comenzó originalmente en Gran Bretaña durante el siglo XVIII.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 0,
        explanation: 'Gran Bretaña reunió condiciones tecnológicas, económicas y energéticas para iniciarla.',
      },
      {
        id: 'his_3',
        type: 'multiple_choice',
        prompt: '¿Qué documento proclamó la igualdad y los derechos ciudadanos en Francia en 1789?',
        options: [
          'Declaración de los Derechos del Hombre y del Ciudadano',
          'Carta Magna',
          'Tratado de Versalles',
          'Código de Hammurabi',
        ],
        correctIndex: 0,
        explanation: 'Fue aprobada por la Asamblea Nacional Constituyente francesa en agosto de 1789.',
      },
      {
        id: 'his_4',
        type: 'true_false',
        prompt: 'La civilización maya se desarrolló principalmente en la región andina de Sudamérica.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 1,
        explanation: 'Falso: los mayas habitaron Mesoamérica; la cultura inca se desarrolló en los Andes.',
      },
      {
        id: 'his_5',
        type: 'multiple_choice',
        prompt: '¿Qué evento marcó el fin de la Edad Media según la historiografía tradicional?',
        options: [
          'La caída de Constantinopla en 1453',
          'La Primera Guerra Mundial',
          'La caída del Imperio Romano de Occidente',
          'La independencia de Estados Unidos',
        ],
        correctIndex: 0,
        explanation: 'Muchos historiadores señalan 1453 (o 1492) como el tránsito de la Edad Media a la Edad Moderna.',
      },
    ],
  },
  {
    name: 'Lengua y Literatura',
    tagline: 'Gramática, ortografía, comprensión lectora y géneros.',
    questions: [
      {
        id: 'len_1',
        type: 'multiple_choice',
        prompt: '¿Qué tipo de palabra lleva tilde cuando termina en consonante distinta de "n", "s" o vocal?',
        options: ['Grave o llana', 'Aguda', 'Esdrújula', 'Sobreesdrújula'],
        correctIndex: 0,
        explanation: 'Las palabras graves (llanas) se tildan cuando NO terminan en n, s o vocal.',
      },
      {
        id: 'len_2',
        type: 'true_false',
        prompt: 'Todas las palabras esdrújulas llevan tilde en español.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 0,
        explanation: 'Correcto: las palabras esdrújulas y sobreesdrújulas siempre se acentúan gráficamente.',
      },
      {
        id: 'len_3',
        type: 'multiple_choice',
        prompt: '¿Qué figura literaria consiste en atribuir cualidades humanas a objetos o animales?',
        options: ['Personificación', 'Hipérbole', 'Metonimia', 'Anáfora'],
        correctIndex: 0,
        explanation: 'La personificación o prosopopeya da rasgos humanos a seres inanimados o animales.',
      },
      {
        id: 'len_4',
        type: 'true_false',
        prompt: 'Un sustantivo es una palabra que expresa únicamente acciones o estados.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 1,
        explanation: 'Falso: las acciones o estados se expresan mediante verbos; el sustantivo nombra seres, objetos o ideas.',
      },
      {
        id: 'len_5',
        type: 'multiple_choice',
        prompt: '¿Cuál es el sinónimo más cercano de la palabra "efímero"?',
        options: ['Pasajero', 'Eterno', 'Voluminoso', 'Ruidoso'],
        correctIndex: 0,
        explanation: 'Efímero significa que dura muy poco tiempo o es pasajero.',
      },
    ],
  },
  {
    name: 'Física',
    tagline: 'Movimiento, fuerzas, energía, ondas y electricidad.',
    questions: [
      {
        id: 'fis_1',
        type: 'multiple_choice',
        prompt: '¿Cuál es la unidad de medida de la fuerza en el Sistema Internacional?',
        options: ['Newton (N)', 'Joule (J)', 'Watt (W)', 'Pascal (Pa)'],
        correctIndex: 0,
        explanation: 'La fuerza se mide en Newtons (kg·m/s²) en honor a Isaac Newton.',
      },
      {
        id: 'fis_2',
        type: 'true_false',
        prompt: 'Según la primera ley de Newton, un cuerpo en reposo tiende a permanecer en reposo si la fuerza neta es cero.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 0,
        explanation: 'Es la ley de la inercia: el estado de movimiento solo cambia si actúa una fuerza neta externa.',
      },
      {
        id: 'fis_3',
        type: 'multiple_choice',
        prompt: 'Si un automóvil recorre 120 km en 2 horas a velocidad constante, ¿cuál es su rapidez?',
        options: ['60 km/h', '240 km/h', '30 km/h', '80 km/h'],
        correctIndex: 0,
        explanation: 'Velocidad = distancia / tiempo = 120 km / 2 h = 60 km/h.',
      },
      {
        id: 'fis_4',
        type: 'true_false',
        prompt: 'La energía cinética depende de la masa del objeto y de su velocidad.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 0,
        explanation: 'La fórmula es Ec = ½ · m · v², por lo que depende directamente de masa y velocidad.',
      },
      {
        id: 'fis_5',
        type: 'multiple_choice',
        prompt: '¿Qué magnitud física mide la oposición al paso de la corriente eléctrica?',
        options: ['Resistencia eléctrica', 'Voltaje', 'Capacitancia', 'Frecuencia'],
        correctIndex: 0,
        explanation: 'La resistencia eléctrica (en ohmios Ω) mide la dificultad al flujo de corriente.',
      },
    ],
  },
  {
    name: 'Química',
    tagline: 'Tabla periódica, enlaces químicos, reacciones y disoluciones.',
    questions: [
      {
        id: 'qui_1',
        type: 'multiple_choice',
        prompt: '¿Cuál es el símbolo químico del elemento Sodio?',
        options: ['Na', 'So', 'Sd', 'K'],
        correctIndex: 0,
        explanation: 'Na proviene del latín "natrium", símbolo oficial del sodio.',
      },
      {
        id: 'qui_2',
        type: 'true_false',
        prompt: 'Una disolución con pH igual a 7 a 25 °C se considera neutra.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 0,
        explanation: 'En la escala de pH (0 a 14), 7 representa neutralidad; menor es ácido y mayor es básico.',
      },
      {
        id: 'qui_3',
        type: 'multiple_choice',
        prompt: '¿Qué partículas subatómicas tienen carga eléctrica negativa?',
        options: ['Electrones', 'Protones', 'Neutrones', 'Positrones'],
        correctIndex: 0,
        explanation: 'Los electrones orbitan alrededor del núcleo con carga negativa (-1).',
      },
      {
        id: 'qui_4',
        type: 'true_false',
        prompt: 'En un enlace covalente los átomos transfieren completamente electrones en lugar de compartirlos.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 1,
        explanation: 'Falso: en el enlace covalente los átomos comparten pares de electrones; la transferencia ocurre en el enlace iónico.',
      },
      {
        id: 'qui_5',
        type: 'multiple_choice',
        prompt: '¿Cuántos átomos de hidrógeno contiene una molécula de agua (H₂O)?',
        options: ['2', '1', '3', '4'],
        correctIndex: 0,
        explanation: 'La fórmula H₂O indica dos átomos de hidrógeno unidos a uno de oxígeno.',
      },
    ],
  },
  {
    name: 'Geografía',
    tagline: 'Continentes, climas, relieves y recursos del planeta.',
    questions: [
      {
        id: 'geo_1',
        type: 'multiple_choice',
        prompt: '¿Cuál es el océano más extenso de la Tierra?',
        options: ['Océano Pacífico', 'Océano Atlántico', 'Océano Índico', 'Océano Ártico'],
        correctIndex: 0,
        explanation: 'El océano Pacífico cubre aproximadamente un tercio de la superficie terrestre.',
      },
      {
        id: 'geo_2',
        type: 'true_false',
        prompt: 'La línea del ecuador divide al planeta en hemisferio norte y hemisferio sur.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 0,
        explanation: 'El paralelo 0° (ecuador) separa ambos hemisferios geográficos.',
      },
      {
        id: 'geo_3',
        type: 'multiple_choice',
        prompt: '¿Cuál es la cordillera más larga del mundo?',
        options: ['Cordillera de los Andes', 'Himalaya', 'Alpes', 'Montañas Rocosas'],
        correctIndex: 0,
        explanation: 'Los Andes recorren más de 7,000 km a lo largo del oeste de Sudamérica.',
      },
      {
        id: 'geo_4',
        type: 'true_false',
        prompt: 'La longitud geográfica mide la distancia angular hacia el norte o sur respecto del ecuador.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 1,
        explanation: 'Falso: esa es la latitud; la longitud mide la distancia este-oeste respecto del meridiano de Greenwich.',
      },
      {
        id: 'geo_5',
        type: 'multiple_choice',
        prompt: '¿En qué continente se encuentra el río Nilo?',
        options: ['África', 'Asia', 'Europa', 'América'],
        correctIndex: 0,
        explanation: 'El río Nilo fluye de sur a norte a través del noreste de África hasta el mar Mediterráneo.',
      },
    ],
  },
  {
    name: 'Inglés',
    tagline: 'Vocabulario, tiempos verbales y comprensión básica.',
    questions: [
      {
        id: 'ing_1',
        type: 'multiple_choice',
        prompt: 'Completa la oración: "She ____ to school every morning."',
        options: ['goes', 'go', 'going', 'gone'],
        correctIndex: 0,
        explanation: 'En presente simple con tercera persona singular (she), el verbo "go" toma "-es": goes.',
      },
      {
        id: 'ing_2',
        type: 'true_false',
        prompt: 'En inglés, el pasado simple del verbo irregular "buy" es "bought".',
        options: ['Verdadero', 'Falso'],
        correctIndex: 0,
        explanation: 'Correcto: buy -> bought (comprar -> compró).',
      },
      {
        id: 'ing_3',
        type: 'multiple_choice',
        prompt: '¿Qué significa la palabra "library" en español?',
        options: ['Biblioteca', 'Librería', 'Laboratorio', 'Libreta'],
        correctIndex: 0,
        explanation: '"Library" significa biblioteca; librería se dice "bookstore".',
      },
      {
        id: 'ing_4',
        type: 'true_false',
        prompt: 'La oración "They was very happy yesterday" es gramaticalmente correcta.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 1,
        explanation: 'Falso: con "they" se utiliza "were" ("They were very happy yesterday").',
      },
      {
        id: 'ing_5',
        type: 'multiple_choice',
        prompt: '¿Cuál es el antónimo de "expensive"?',
        options: ['Cheap', 'Large', 'Fast', 'Heavy'],
        correctIndex: 0,
        explanation: 'Expensive significa caro, y su opuesto es cheap (barato).',
      },
    ],
  },
  {
    name: 'Tecnología',
    tagline: 'Informática, algoritmos, redes y ciudadanía digital.',
    questions: [
      {
        id: 'tec_1',
        type: 'multiple_choice',
        prompt: '¿Cuántos bits conforman un byte?',
        options: ['8 bits', '4 bits', '16 bits', '32 bits'],
        correctIndex: 0,
        explanation: 'Un byte equivale exactamente a 8 bits (dígitos binarios 0 o 1).',
      },
      {
        id: 'tec_2',
        type: 'true_false',
        prompt: 'El protocolo HTTPS cifra la comunicación entre el navegador y el servidor web.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 0,
        explanation: 'HTTPS utiliza TLS/SSL para proteger la integridad y confidencialidad de los datos.',
      },
      {
        id: 'tec_3',
        type: 'multiple_choice',
        prompt: '¿Qué es un algoritmo en programación?',
        options: [
          'Una secuencia ordenada y finita de pasos para resolver un problema',
          'Un componente físico del disco duro',
          'Un tipo de virus informático',
          'Una dirección física de memoria RAM',
        ],
        correctIndex: 0,
        explanation: 'Todo algoritmo define instrucciones claras y ordenadas para llegar a una solución.',
      },
      {
        id: 'tec_4',
        type: 'true_false',
        prompt: 'La memoria RAM conserva permanentemente todos los archivos incluso cuando se apaga el equipo.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 1,
        explanation: 'Falso: la RAM es memoria volátil y pierde su contenido al cortar la energía.',
      },
      {
        id: 'tec_5',
        type: 'multiple_choice',
        prompt: '¿Cuál de estas contraseñas ofrece mayor seguridad digital?',
        options: ['M!t3r-Sol9#Luna', '12345678', 'password2025', 'miNombre'],
        correctIndex: 0,
        explanation: 'Combinar mayúsculas, minúsculas, números y símbolos sin palabras predecibles aumenta la seguridad.',
      },
    ],
  },
];

export function normalizeSubjectKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function collectAllSubjects(quizzes: Quiz[], customSubjects: string[]): string[] {
  const seen = new Map<string, string>();
  for (const s of CORE_SUBJECTS) {
    seen.set(normalizeSubjectKey(s.name), s.name);
  }
  for (const q of quizzes) {
    const clean = q.subject.trim();
    if (clean) {
      const key = normalizeSubjectKey(clean);
      if (!seen.has(key)) seen.set(key, clean);
    }
  }
  for (const c of customSubjects) {
    const clean = c.trim();
    if (clean) {
      const key = normalizeSubjectKey(clean);
      if (!seen.has(key)) seen.set(key, clean);
    }
  }
  return Array.from(seen.values());
}

export function buildSubjectQuiz(
  subject: string,
  allQuizzes: Quiz[],
  variant: 'evaluation' | 'monthly' | 'practice' = 'evaluation'
): Quiz {
  const targetKey = normalizeSubjectKey(subject);
  const matchingQuizzes = allQuizzes.filter((q) => normalizeSubjectKey(q.subject) === targetKey);
  const userQuestions: QuizQuestion[] = [];
  const seenPrompts = new Set<string>();

  for (const quiz of matchingQuizzes) {
    for (const q of quiz.questions) {
      const pKey = q.prompt.trim().toLowerCase();
      if (!seenPrompts.has(pKey)) {
        seenPrompts.add(pKey);
        userQuestions.push({ ...q, id: `subj_${userQuestions.length + 1}_${q.id}` });
      }
    }
  }

  const coreDef = CORE_SUBJECTS.find((s) => normalizeSubjectKey(s.name) === targetKey);
  const bankQuestions = coreDef ? coreDef.questions : [];
  for (const q of bankQuestions) {
    const pKey = q.prompt.trim().toLowerCase();
    if (!seenPrompts.has(pKey)) {
      seenPrompts.add(pKey);
      userQuestions.push({ ...q, id: `bank_${userQuestions.length + 1}_${q.id}` });
    }
  }

  // Fallback general study-skills questions if a brand-new custom subject has 0 quizzes yet
  const finalQuestions: QuizQuestion[] =
    userQuestions.length > 0
      ? userQuestions.slice(0, 8)
      : [
          {
            id: 'custom_1',
            type: 'true_false',
            prompt: `En ${subject}, repasar en sesiones cortas y frecuentes mejora la retención a largo plazo más que estudiar todo un día antes.`,
            options: ['Verdadero', 'Falso'],
            correctIndex: 0,
            explanation: 'La práctica espaciada fortalece la memoria y reduce la fatiga mental.',
          },
          {
            id: 'custom_2',
            type: 'multiple_choice',
            prompt: `¿Cuál es la mejor estrategia al encontrar un tema difícil en ${subject}?`,
            options: [
              'Dividirlo en conceptos pequeños, practicar con ejercicios y explicar la idea con tus palabras',
              'Leer el mismo párrafo sin hacer ejercicios ni autoevaluarte',
              'Dejar de practicar hasta el día del examen',
              'Memorizar palabras sueltas sin entender su relación',
            ],
            correctIndex: 0,
            explanation: 'El aprendizaje activo y la autoevaluación constante consolidan el conocimiento.',
          },
          {
            id: 'custom_3',
            type: 'true_false',
            prompt: `Agregar tus propias preguntas o escanear tus apuntes de ${subject} en EduQuiz te ayuda a medir tu porcentaje real de conocimiento.`,
            options: ['Verdadero', 'Falso'],
            correctIndex: 0,
            explanation: '¡Exacto! Puedes escanear apuntes o crear preguntas personalizadas de esta materia cuando quieras.',
          },
        ];

  const titlePrefix =
    variant === 'monthly'
      ? `Evaluación mensual · ${subject}`
      : variant === 'practice'
      ? `Práctica de ${subject}`
      : `Evaluación diagnóstica · ${subject}`;

  return {
    id: `subject_eval_${targetKey || 'general'}`,
    title: titlePrefix,
    subject,
    description:
      variant === 'monthly'
        ? `Examen mensual para revisar tu desempeño y porcentaje de conocimiento en ${subject}.`
        : `Examen de evaluación para medir tu nivel actual en ${subject}.`,
    authorId: 'eduquiz-system',
    authorName: 'EduQuiz',
    shareCode: 'MATERIA',
    isPublic: false,
    questionCount: finalQuestions.length,
    questions: finalQuestions,
    likesCount: 0,
    playsCount: 0,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
    isStarterSample: true,
  };
}
