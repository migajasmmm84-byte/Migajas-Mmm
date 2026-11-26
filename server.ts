import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface IncomingAttachment {
  mimeType: string;
  data: string;
  name?: string;
}

interface ScanNotesRequestBody {
  attachments: IncomingAttachment[];
  questionCount?: number;
  purpose?: 'student' | 'teacher';
  titleHint?: string;
  subjectHint?: string;
}

interface GeneratedQuestionRaw {
  type?: string;
  prompt?: string;
  options?: string[];
  correctIndex?: number;
  explanation?: string;
}

interface GeneratedPayloadRaw {
  title?: string;
  subject?: string;
  description?: string;
  summaryPoints?: string[];
  questions?: GeneratedQuestionRaw[];
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

function normalizeQuestion(q: GeneratedQuestionRaw, idx: number) {
  const isTrueFalse = q.type === 'true_false';
  const prompt = String(q.prompt || '').trim().slice(0, 300) || `Pregunta ${idx + 1}`;
  const explanation = String(q.explanation || '').trim().slice(0, 300);

  if (isTrueFalse) {
    const rawCorrect = Number(q.correctIndex);
    const correctIndex = rawCorrect === 1 ? 1 : 0;
    return {
      id: `scan_q_${Date.now().toString(36)}_${idx + 1}`,
      type: 'true_false' as const,
      prompt,
      options: ['Verdadero', 'Falso'],
      correctIndex,
      explanation:
        explanation ||
        `La respuesta correcta es ${correctIndex === 0 ? 'Verdadero' : 'Falso'}.`,
    };
  }

  const rawOptions = Array.isArray(q.options)
    ? q.options.map((opt) => String(opt || '').trim().slice(0, 180)).filter(Boolean)
    : [];
  const options = rawOptions.length >= 2 ? rawOptions.slice(0, 4) : ['Opción A', 'Opción B'];
  const rawCorrect = Number(q.correctIndex);
  const correctIndex =
    Number.isInteger(rawCorrect) && rawCorrect >= 0 && rawCorrect < options.length
      ? rawCorrect
      : 0;

  return {
    id: `scan_q_${Date.now().toString(36)}_${idx + 1}`,
    type: 'multiple_choice' as const,
    prompt,
    options,
    correctIndex,
    explanation:
      explanation || `La respuesta correcta es "${options[correctIndex]}".`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.post('/api/scan-notes', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error:
            'No se encontró la clave GEMINI_API_KEY en el servidor. Configúrala en Settings > Secrets.',
        });
      }

      const body = (req.body || {}) as ScanNotesRequestBody;
      const attachments = Array.isArray(body.attachments) ? body.attachments : [];

      if (attachments.length === 0) {
        return res.status(400).json({
          error: 'Debes adjuntar al menos una foto de tus apuntes o un archivo PDF.',
        });
      }

      if (attachments.length > 8) {
        return res.status(400).json({
          error: 'Puedes enviar un máximo de 8 archivos por escaneo.',
        });
      }

      const contentParts: Array<
        { inlineData: { mimeType: string; data: string } } | { text: string }
      > = [];

      for (const att of attachments) {
        const mimeType = String(att.mimeType || '').toLowerCase();
        if (!ALLOWED_MIME_TYPES.has(mimeType)) {
          return res.status(400).json({
            error: `Tipo de archivo no compatible: ${mimeType}. Usa imágenes (JPG, PNG, WEBP) o PDF.`,
          });
        }
        const cleanBase64 = String(att.data || '').replace(/^data:[^;]+;base64,/, '').trim();
        if (!cleanBase64) {
          return res.status(400).json({
            error: 'Uno de los archivos adjuntos está vacío o dañado.',
          });
        }
        contentParts.push({
          inlineData: {
            mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
            data: cleanBase64,
          },
        });
      }

      const requestedCount = Math.min(15, Math.max(4, Number(body.questionCount) || 8));
      const purpose = body.purpose === 'teacher' ? 'teacher' : 'student';
      const titleHint = String(body.titleHint || '').trim();
      const subjectHint = String(body.subjectHint || '').trim();

      const promptText = [
        'Analiza cuidadosamente las imágenes de apuntes escritos a mano y/o documentos PDF adjuntos.',
        'Extrae los conceptos académicos reales presentes en el material.',
        `Genera exactamente ${requestedCount} preguntas en español de alta calidad educativa, combinando preguntas de opción múltiple ("multiple_choice" con 4 opciones claras y solo 1 respuesta inequívocamente correcta) y afirmaciones de verdadero o falso ("true_false" con options: ["Verdadero", "Falso"]).`,
        purpose === 'teacher'
          ? 'El usuario es un profesor: redacta preguntas rigurosas, claras y sin ambigüedades para usarlas en un examen oficial con calificación automática exacta.'
          : 'El usuario es un estudiante: redacta preguntas didácticas ideales tanto para juegos dinámicos de verdadero/falso como para un test de estudio y examen de evaluación.',
        titleHint ? `Título sugerido por el usuario: "${titleHint}".` : '',
        subjectHint ? `Materia sugerida por el usuario: "${subjectHint}".` : '',
        'Reglas estrictas:',
        '- Para "true_false", "options" debe ser exactamente ["Verdadero", "Falso"] y "correctIndex" debe ser 0 (Verdadero) o 1 (Falso).',
        '- Para "multiple_choice", "options" debe tener 4 opciones distintas y "correctIndex" debe ser el índice exacto (0, 1, 2 o 3) de la única respuesta correcta.',
        '- Incluye una "explanation" breve y clara en cada pregunta para que el estudiante aprenda.',
        '- Incluye "summaryPoints" con 3 a 5 ideas clave resumidas de los apuntes escaneados.',
        '- Si la imagen está ilegible o no contiene texto legible, indícalo claramente en "description" y genera preguntas basadas en lo que sí sea legible.',
      ]
        .filter(Boolean)
        .join('\n');

      contentParts.push({ text: promptText });

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts: contentParts },
        config: {
          systemInstruction:
            'Eres un experto pedagogo y diseñador de evaluaciones educativas en español. Devuelves únicamente JSON válido siguiendo el esquema solicitado.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: 'Título claro y conciso del examen basado en los apuntes.',
              },
              subject: {
                type: Type.STRING,
                description: 'Materia o asignatura académica detectada.',
              },
              description: {
                type: Type.STRING,
                description: 'Breve descripción de los temas cubiertos en los apuntes.',
              },
              summaryPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Lista de 3 a 5 puntos clave extraídos de los apuntes.',
              },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    type: {
                      type: Type.STRING,
                      description: 'Debe ser "multiple_choice" o "true_false".',
                    },
                    prompt: {
                      type: Type.STRING,
                      description: 'Enunciado de la pregunta o afirmación.',
                    },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description:
                        '4 opciones para multiple_choice, o ["Verdadero", "Falso"] para true_false.',
                    },
                    correctIndex: {
                      type: Type.INTEGER,
                      description: 'Índice basado en 0 de la respuesta correcta.',
                    },
                    explanation: {
                      type: Type.STRING,
                      description: 'Explicación didáctica de la respuesta correcta.',
                    },
                  },
                  required: ['type', 'prompt', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['title', 'subject', 'description', 'summaryPoints', 'questions'],
          },
        },
      });

      const rawText = (response.text || '').trim();
      if (!rawText) {
        return res.status(502).json({
          error: 'No se recibió respuesta del motor de análisis. Intenta nuevamente.',
        });
      }

      const parsed = JSON.parse(rawText) as GeneratedPayloadRaw;
      const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];
      if (rawQuestions.length === 0) {
        return res.status(422).json({
          error:
            'No se pudieron extraer preguntas legibles de los apuntes. Toma una foto más nítida o sube otro archivo.',
        });
      }

      const normalizedQuestions = rawQuestions.slice(0, 50).map(normalizeQuestion);

      return res.json({
        title:
          titleHint ||
          String(parsed.title || 'Examen desde apuntes').trim().slice(0, 120),
        subject:
          subjectHint ||
          String(parsed.subject || 'General').trim().slice(0, 60),
        description: String(parsed.description || 'Generado a partir de apuntes escaneados.')
          .trim()
          .slice(0, 400),
        summaryPoints: Array.isArray(parsed.summaryPoints)
          ? parsed.summaryPoints.map((s) => String(s).trim()).filter(Boolean).slice(0, 6)
          : [],
        questions: normalizedQuestions,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Error in /api/scan-notes:', msg);

      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        return res.status(403).json({
          error:
            'La clave de API no es válida o no tiene permisos. Verifica tu clave en Settings > Secrets.',
        });
      }
      if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
        return res.status(429).json({
          error:
            'Se alcanzó temporalmente el límite de solicitudes. Espera unos segundos e intenta de nuevo.',
        });
      }

      return res.status(500).json({
        error: 'Ocurrió un error al procesar tus apuntes. Verifica las imágenes o el PDF e intenta nuevamente.',
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`EduQuiz server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
