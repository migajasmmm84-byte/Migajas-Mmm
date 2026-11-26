import {
  ArrowLeft,
  BookOpen,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FileText,
  Gamepad2,
  ImagePlus,
  Layers,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CompanionId, CompanionMood, CompanionSituation } from '../data/companions';
import { Quiz, QuizQuestion } from '../types/quiz';
import { CompanionPanel } from './CompanionPanel';

interface NoteScannerViewProps {
  defaultGoal: 'student' | 'teacher';
  isSignedIn: boolean;
  companionId: CompanionId;
  companionMood: CompanionMood;
  companionMessage: string;
  reactionKey: number;
  onSelectCompanion: (id: CompanionId) => void;
  onTapCompanion: () => void;
  onCompanionEvent: (situation: CompanionSituation) => void;
  onQuizGenerated: (generated: {
    title: string;
    subject: string;
    description: string;
    questions: QuizQuestion[];
  }) => Promise<Quiz>;
  onPlayStudyGame: (quiz: Quiz, gameMode: 'true_false_game' | 'flashcards') => void;
  onPlayExam: (quiz: Quiz, mode: 'practice' | 'evaluation') => void;
  onEditInBuilder: (quiz: Quiz) => void;
  onBackHome: () => void;
}

interface ScannedAttachment {
  id: string;
  kind: 'image' | 'pdf';
  source: 'camera' | 'gallery' | 'pdf';
  name: string;
  mimeType: string;
  base64Data: string;
  previewUrl?: string;
}

interface ScanOutputState {
  quiz: Quiz;
  summaryPoints: string[];
  savedToCloud: boolean;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve(result);
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.readAsDataURL(file);
  });
}

export function NoteScannerView({
  defaultGoal,
  isSignedIn,
  companionId,
  companionMood,
  companionMessage,
  reactionKey,
  onSelectCompanion,
  onTapCompanion,
  onCompanionEvent,
  onQuizGenerated,
  onPlayStudyGame,
  onPlayExam,
  onEditInBuilder,
  onBackHome,
}: NoteScannerViewProps) {
  const [attachments, setAttachments] = useState<ScannedAttachment[]>([]);
  const [purpose, setPurpose] = useState<'student' | 'teacher'>(defaultGoal);
  const [questionCount, setQuestionCount] = useState<number>(8);
  const [titleHint, setTitleHint] = useState('');
  const [subjectHint, setSubjectHint] = useState('');

  // Camera states
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [retakeTargetId, setRetakeTargetId] = useState<string | null>(null);

  // Generation states
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<ScanOutputState | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const startCamera = async (replaceAttachmentId: string | null = null) => {
    setCameraError(null);
    setErrorMsg(null);
    setCapturedPreview(null);
    setRetakeTargetId(replaceAttachmentId);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Tu navegador no permite abrir la cámara directamente aquí. Puedes usar "Subir desde galería".'
      );
      return;
    }

    stopCameraStream();
    setCameraOpen(true);

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch {
      setCameraOpen(false);
      setCameraError(
        'No se obtuvo permiso para usar la cámara. Verifica los permisos del navegador o sube una foto desde tu galería.'
      );
    }
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;

    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    setCapturedPreview(dataUrl);
  };

  const handleConfirmCapturedPhoto = () => {
    if (!capturedPreview) return;

    if (retakeTargetId) {
      setAttachments((prev) =>
        prev.map((item) =>
          item.id === retakeTargetId
            ? {
                ...item,
                base64Data: capturedPreview,
                previewUrl: capturedPreview,
              }
            : item
        )
      );
    } else {
      const nextIndex = attachments.filter((a) => a.kind === 'image').length + 1;
      setAttachments((prev) => [
        ...prev,
        {
          id: `cam_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          kind: 'image',
          source: 'camera',
          name: `Apunte cámara ${nextIndex}.jpg`,
          mimeType: 'image/jpeg',
          base64Data: capturedPreview,
          previewUrl: capturedPreview,
        },
      ]);
    }

    setCapturedPreview(null);
    setRetakeTargetId(null);
    stopCameraStream();
    setCameraOpen(false);
  };

  const handleRetakeCurrentPreview = () => {
    setCapturedPreview(null);
  };

  const handleCloseCamera = () => {
    stopCameraStream();
    setCapturedPreview(null);
    setRetakeTargetId(null);
    setCameraOpen(false);
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setErrorMsg(null);

    const remaining = Math.max(0, 8 - attachments.length);
    const selected = files.slice(0, remaining);

    const loaded: ScannedAttachment[] = [];
    for (const file of selected) {
      if (!file.type.startsWith('image/')) continue;
      const dataUrl = await fileToBase64(file);
      loaded.push({
        id: `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'image',
        source: 'gallery',
        name: file.name,
        mimeType: file.type || 'image/jpeg',
        base64Data: dataUrl,
        previewUrl: dataUrl,
      });
    }
    setAttachments((prev) => [...prev, ...loaded]);
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setErrorMsg(null);

    const remaining = Math.max(0, 8 - attachments.length);
    const selected = files.slice(0, remaining);

    const loaded: ScannedAttachment[] = [];
    for (const file of selected) {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        setErrorMsg('Solo se permiten archivos en formato PDF en esta opción.');
        continue;
      }
      if (file.size > 15 * 1024 * 1024) {
        setErrorMsg(`El archivo "${file.name}" supera los 15 MB permitidos.`);
        continue;
      }
      const dataUrl = await fileToBase64(file);
      loaded.push({
        id: `pdf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'pdf',
        source: 'pdf',
        name: file.name,
        mimeType: 'application/pdf',
        base64Data: dataUrl,
      });
    }
    setAttachments((prev) => [...prev, ...loaded]);
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  const handleGenerateFromNotes = async () => {
    if (attachments.length === 0) {
      setErrorMsg('Toma al menos una foto de tus apuntes o sube un archivo PDF para continuar.');
      return;
    }

    setErrorMsg(null);
    setProcessing(true);
    onCompanionEvent('scanning');
    try {
      const response = await fetch('/api/scan-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attachments: attachments.map((a) => ({
            mimeType: a.mimeType,
            data: a.base64Data,
            name: a.name,
          })),
          questionCount,
          purpose,
          titleHint: titleHint.trim(),
          subjectHint: subjectHint.trim(),
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'No fue posible analizar los apuntes.');
      }

      const savedQuiz = await onQuizGenerated({
        title: payload.title,
        subject: payload.subject,
        description: payload.description,
        questions: payload.questions,
      });

      setScanResult({
        quiz: savedQuiz,
        summaryPoints: Array.isArray(payload.summaryPoints) ? payload.summaryPoints : [],
        savedToCloud: isSignedIn && !savedQuiz.isStarterSample,
      });
      onCompanionEvent('scan_done');
    } catch (err) {
      onCompanionEvent('mistake');
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Error de conexión al analizar tus apuntes. Intenta nuevamente.'
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-6 items-start">
      <div className="space-y-6">
      {/* Top Return */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            handleCloseCamera();
            onBackHome();
          }}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al inicio</span>
        </button>

        <span className="text-xs font-medium text-slate-500 tabular-nums">
          {attachments.length} / 8 páginas o archivos cargados
        </span>
      </div>

      {/* Main Scanner Header */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Escanear apuntes y PDFs
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Toma fotos de tus apuntes escritos a mano con la cámara, selecciona imágenes de tu
              galería o sube un PDF. Generamos al instante juegos de Verdadero o Falso, test de
              estudio y exámenes con calificación automática.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start shrink-0">
            <button
              type="button"
              onClick={() => setPurpose('student')}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                purpose === 'student'
                  ? 'bg-white text-[#1D4ED8] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Soy Estudiante (Estudiar)
            </button>
            <button
              type="button"
              onClick={() => setPurpose('teacher')}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                purpose === 'teacher'
                  ? 'bg-white text-[#1D4ED8] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Soy Profesor (Evaluar)
            </button>
          </div>
        </div>

        {/* 3 Capture Sources */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => startCamera(null)}
            className="flex flex-col items-center justify-center gap-2.5 p-5 rounded-xl border border-[#1D4ED8]/30 bg-blue-50/50 hover:bg-blue-50 text-center transition-colors cursor-pointer"
          >
            <div className="w-11 h-11 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">Abrir cámara</div>
              <div className="text-xs text-slate-600 mt-0.5">
                Tomar foto de apuntes a mano
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            className="flex flex-col items-center justify-center gap-2.5 p-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-center transition-colors cursor-pointer"
          >
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-[#1D4ED8] flex items-center justify-center">
              <ImagePlus className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">Desde galería</div>
              <div className="text-xs text-slate-600 mt-0.5">
                Seleccionar fotos o capturas
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => pdfInputRef.current?.click()}
            className="flex flex-col items-center justify-center gap-2.5 p-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-center transition-colors cursor-pointer"
          >
            <div className="w-11 h-11 rounded-xl bg-[#F3E8FF] text-[#6D28D9] flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">Subir PDF</div>
              <div className="text-xs text-slate-600 mt-0.5">
                Guías, lecturas o diapositivas
              </div>
            </div>
          </button>

          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleGalleryUpload}
            className="hidden"
          />
          <input
            ref={pdfInputRef}
            type="file"
            accept="application/pdf"
            multiple
            onChange={handlePdfUpload}
            className="hidden"
          />
        </div>

        {cameraError && (
          <div
            role="alert"
            className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm"
          >
            {cameraError}
          </div>
        )}

        {/* Live In-App Camera Viewfinder & Retake Preview */}
        {cameraOpen && (
          <div className="bg-slate-900 rounded-xl overflow-hidden border border-slate-800">
            <div className="px-4 py-3 flex items-center justify-between bg-slate-950 text-white">
              <span className="text-xs font-semibold">
                {capturedPreview
                  ? 'Revisa la nitidez de tus apuntes'
                  : 'Apunta la cámara a tus apuntes escritos a mano'}
              </span>
              <button
                type="button"
                onClick={handleCloseCamera}
                className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Cerrar cámara</span>
              </button>
            </div>

            <div className="relative aspect-video bg-black flex items-center justify-center">
              {capturedPreview ? (
                <img
                  src={capturedPreview}
                  alt="Vista previa de apunte capturado"
                  className="w-full h-full object-contain"
                />
              ) : (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-contain"
                />
              )}
            </div>

            <div className="p-4 bg-slate-950 flex flex-wrap items-center justify-center gap-3">
              {capturedPreview ? (
                <>
                  <button
                    type="button"
                    onClick={handleRetakeCurrentPreview}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Volver a tomar foto</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmCapturedPhoto}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Usar esta foto</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleCapturePhoto}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-bold cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Tomar foto ahora</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Attached Pages / PDFs Preview List */}
        {attachments.length > 0 && (
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h2 className="font-display text-sm font-bold text-slate-900">
              Material listo para analizar ({attachments.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="border border-slate-200 rounded-xl p-3 bg-slate-50 flex items-center gap-3"
                >
                  {att.kind === 'image' && att.previewUrl ? (
                    <img
                      src={att.previewUrl}
                      alt={att.name}
                      className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-lg bg-[#F3E8FF] text-[#6D28D9] flex items-center justify-center shrink-0">
                      <FileText className="w-6 h-6" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-semibold text-slate-900 truncate">{att.name}</p>
                    <div className="flex items-center gap-2">
                      {att.kind === 'image' && (
                        <button
                          type="button"
                          onClick={() => startCamera(att.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>Volver a tomar</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(att.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Quitar</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Configuration Options */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Título opcional
            </label>
            <input
              type="text"
              maxLength={120}
              value={titleHint}
              onChange={(e) => setTitleHint(e.target.value)}
              placeholder="Ej. Apuntes Unidad 3"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Materia opcional
            </label>
            <input
              type="text"
              maxLength={60}
              value={subjectHint}
              onChange={(e) => setSubjectHint(e.target.value)}
              placeholder="Detectada automáticamente"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Cantidad de preguntas
            </label>
            <select
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value={5}>5 preguntas (Repaso rápido)</option>
              <option value={8}>8 preguntas (Recomendado)</option>
              <option value={12}>12 preguntas (Completo)</option>
              <option value={15}>15 preguntas (Examen extenso)</option>
            </select>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm font-medium"
          >
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <p className="text-xs text-slate-500">
            {isSignedIn
              ? 'El examen generado se guardará automáticamente en tu historial.'
              : 'Puedes probar y jugar al instante; inicia sesión con Google para guardarlo en tu cuenta.'}
          </p>
          <button
            type="button"
            disabled={processing || attachments.length === 0}
            onClick={handleGenerateFromNotes}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
          >
            {processing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Analizando apuntes y creando actividades...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generar juegos, test y examen</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Generated Output Hub (Soft Purple Feedback + Direct Launchers) */}
      {scanResult && (
        <section className="bg-[#F3E8FF] border border-[#DDD6FE] rounded-xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#6D28D9]">
                <CheckCircle2 className="w-4 h-4 text-[#7C3AED]" />
                <span>
                  ¡Apuntes procesados correctamente!
                  {scanResult.savedToCloud ? ' · Guardado en tu historial' : ''}
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#4C1D95]">
                {scanResult.quiz.title}
              </h2>
              <p className="text-xs font-medium text-[#5B21B6] tabular-nums">
                {scanResult.quiz.subject} · {scanResult.quiz.questionCount} preguntas listas para
                jugar o evaluar
              </p>
            </div>
          </div>

          {scanResult.summaryPoints.length > 0 && (
            <div className="bg-white/90 border border-[#DDD6FE] rounded-xl p-5 space-y-2.5">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Ideas clave detectadas en tus apuntes
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                {scanResult.summaryPoints.map((point, idx) => (
                  <li key={idx}>{point}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-3">
            <h3 className="font-display text-sm font-bold text-[#4C1D95]">
              ¿Qué quieres hacer ahora con este material?
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => onPlayStudyGame(scanResult.quiz, 'true_false_game')}
                className="flex flex-col items-start gap-2 p-4 rounded-xl bg-white border border-[#DDD6FE] hover:border-[#7C3AED] text-left transition-colors cursor-pointer"
              >
                <Gamepad2 className="w-5 h-5 text-[#7C3AED]" />
                <div>
                  <div className="text-sm font-bold text-slate-900">Juego Verdadero / Falso</div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Tarjetas dinámicas con racha
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onPlayStudyGame(scanResult.quiz, 'flashcards')}
                className="flex flex-col items-start gap-2 p-4 rounded-xl bg-white border border-[#DDD6FE] hover:border-[#7C3AED] text-left transition-colors cursor-pointer"
              >
                <Layers className="w-5 h-5 text-[#7C3AED]" />
                <div>
                  <div className="text-sm font-bold text-slate-900">Tarjetas de Memoria</div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Repaso activo por conceptos
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onPlayExam(scanResult.quiz, 'practice')}
                className="flex flex-col items-start gap-2 p-4 rounded-xl bg-white border border-[#DDD6FE] hover:border-[#1D4ED8] text-left transition-colors cursor-pointer"
              >
                <BookOpen className="w-5 h-5 text-[#1D4ED8]" />
                <div>
                  <div className="text-sm font-bold text-slate-900">Test de Práctica</div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Corrección inmediata para estudiar
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onPlayExam(scanResult.quiz, 'evaluation')}
                className="flex flex-col items-start gap-2 p-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-left transition-colors cursor-pointer"
              >
                <ClipboardCheck className="w-5 h-5 text-white" />
                <div>
                  <div className="text-sm font-bold">Examen de Evaluación</div>
                  <div className="text-xs text-blue-100 mt-0.5">
                    Calificación automática exacta
                  </div>
                </div>
              </button>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onEditInBuilder(scanResult.quiz)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#C4B5FD] hover:bg-white/80 text-[#5B21B6] text-xs font-semibold cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Editar preguntas / Publicar como Profesor</span>
              </button>
            </div>
          </div>
        </section>
      )}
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
