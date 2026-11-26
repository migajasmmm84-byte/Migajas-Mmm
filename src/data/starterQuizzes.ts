import { Quiz } from '../types/quiz';

export const STARTER_QUIZZES: Quiz[] = [
  {
    id: 'starter-biologia-celular',
    title: 'Biología Celular y Genética Básica',
    subject: 'Biología',
    description:
      'Repaso esencial de organelos celulares, mitosis y estructura del ADN ideal para preparación de parciales.',
    authorId: 'eduquiz-demo',
    authorName: 'Prof. Elena Vargas',
    shareCode: 'BIO101',
    isPublic: true,
    questionCount: 5,
    likesCount: 24,
    playsCount: 118,
    createdAtMs: Date.now() - 86400000 * 5,
    updatedAtMs: Date.now() - 86400000 * 2,
    isStarterSample: true,
    questions: [
      {
        id: 'bio-q1',
        type: 'multiple_choice',
        prompt: '¿Qué organelo es responsable de producir la mayor parte del ATP mediante la respiración celular?',
        options: ['Aparato de Golgi', 'Mitocondria', 'Ribosoma', 'Lisosoma'],
        correctIndex: 1,
        explanation:
          'Las mitocondrias generan ATP a través del ciclo de Krebs y la fosforilación oxidativa.',
      },
      {
        id: 'bio-q2',
        type: 'true_false',
        prompt: 'Las células procariotas poseen un núcleo definido rodeado por una membrana nuclear.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 1,
        explanation:
          'Falso. Las células procariotas (como las bacterias) tienen su material genético libre en el nucleoide, sin envoltura nuclear.',
      },
      {
        id: 'bio-q3',
        type: 'multiple_choice',
        prompt: 'En el ADN, ¿con qué base nitrogenada se empareja siempre la Adenina (A)?',
        options: ['Citosina (C)', 'Guanina (G)', 'Timina (T)', 'Uracilo (U)'],
        correctIndex: 2,
        explanation:
          'Según las reglas de Chargaff, la Adenina se une con la Timina mediante dos puentes de hidrógeno en el ADN.',
      },
      {
        id: 'bio-q4',
        type: 'true_false',
        prompt: 'Durante la mitosis se obtienen dos células hijas genéticamente idénticas a la célula madre.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 0,
        explanation:
          'Verdadero. La mitosis conserva el número cromosómico para crecimiento y reparación de tejidos.',
      },
      {
        id: 'bio-q5',
        type: 'multiple_choice',
        prompt: '¿Cuál es la función principal de los ribosomas en la célula?',
        options: [
          'Almacenar agua y sales',
          'Sintetizar proteínas',
          'Degradar desechos celulares',
          'Realizar la fotosíntesis',
        ],
        correctIndex: 1,
        explanation:
          'Los ribosomas leen el ARN mensajero (ARNm) para ensamblar aminoácidos y formar proteínas.',
      },
    ],
  },
  {
    id: 'starter-historia-universal',
    title: 'Revoluciones e Historia Contemporánea',
    subject: 'Historia',
    description:
      'Conceptos clave de la Revolución Industrial, los cambios del siglo XX y procesos históricos fundamentales.',
    authorId: 'eduquiz-demo',
    authorName: 'Prof. Carlos Mendoza',
    shareCode: 'HIS204',
    isPublic: true,
    questionCount: 4,
    likesCount: 19,
    playsCount: 94,
    createdAtMs: Date.now() - 86400000 * 4,
    updatedAtMs: Date.now() - 86400000 * 1,
    isStarterSample: true,
    questions: [
      {
        id: 'his-q1',
        type: 'multiple_choice',
        prompt: '¿En qué país se originó la Primera Revolución Industrial a mediados del siglo XVIII?',
        options: ['Francia', 'Alemania', 'Gran Bretaña', 'Estados Unidos'],
        correctIndex: 2,
        explanation:
          'Gran Bretaña reunió carbón mineral, capital comercial, estabilidad política y la máquina de vapor.',
      },
      {
        id: 'his-q2',
        type: 'true_false',
        prompt: 'La Declaración de los Derechos del Hombre y del Ciudadano fue proclamada durante la Revolución Francesa en 1789.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 0,
        explanation:
          'Verdadero. Fue aprobada por la Asamblea Nacional Constituyente francesa en agosto de 1789.',
      },
      {
        id: 'his-q3',
        type: 'multiple_choice',
        prompt: '¿En qué año cayó el Muro de Berlín, marcando el fin simbólico de la Guerra Fría?',
        options: ['1979', '1985', '1989', '1993'],
        correctIndex: 2,
        explanation:
          'El Muro de Berlín cayó el 9 de noviembre de 1989, abriendo paso a la reunificación alemana.',
      },
      {
        id: 'his-q4',
        type: 'true_false',
        prompt: 'La imprenta de tipos móviles de Gutenberg se inventó en el siglo XIX.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 1,
        explanation:
          'Falso. Johannes Gutenberg desarrolló la imprenta moderna en Europa alrededor de 1440 (siglo XV).',
      },
    ],
  },
  {
    id: 'starter-matematicas-algebra',
    title: 'Matemáticas: Ecuaciones y Geometría',
    subject: 'Matemáticas',
    description:
      'Práctica rápida con ejercicios de álgebra lineal, teorema de Pitágoras y propiedades numéricas.',
    authorId: 'eduquiz-demo',
    authorName: 'Prof. Lucía Paredes',
    shareCode: 'MAT305',
    isPublic: true,
    questionCount: 4,
    likesCount: 31,
    playsCount: 152,
    createdAtMs: Date.now() - 86400000 * 3,
    updatedAtMs: Date.now() - 3600000 * 12,
    isStarterSample: true,
    questions: [
      {
        id: 'mat-q1',
        type: 'multiple_choice',
        prompt: 'Si 3x + 7 = 22, ¿cuál es el valor de x?',
        options: ['3', '5', '7', '15'],
        correctIndex: 1,
        explanation: 'Restamos 7 a ambos lados: 3x = 15. Luego dividimos entre 3: x = 5.',
      },
      {
        id: 'mat-q2',
        type: 'true_false',
        prompt: 'La suma de los ángulos internos de cualquier triángulo plano siempre es igual a 180 grados.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 0,
        explanation:
          'Verdadero. En la geometría euclidiana, los tres ángulos internos de todo triángulo suman 180°.',
      },
      {
        id: 'mat-q3',
        type: 'multiple_choice',
        prompt: 'En un triángulo rectángulo con catetos de 6 cm y 8 cm, ¿cuánto mide la hipotenusa?',
        options: ['10 cm', '12 cm', '14 cm', '48 cm'],
        correctIndex: 0,
        explanation: 'Por Pitágoras: √(6² + 8²) = √(36 + 64) = √100 = 10 cm.',
      },
      {
        id: 'mat-q4',
        type: 'true_false',
        prompt: 'El número 1 es considerado un número primo.',
        options: ['Verdadero', 'Falso'],
        correctIndex: 1,
        explanation:
          'Falso. Un número primo debe tener exactamente dos divisores positivos distintos (1 y él mismo); el 1 solo tiene un divisor.',
      },
    ],
  },
];
