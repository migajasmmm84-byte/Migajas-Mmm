import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AgendaItem,
  AgendaItemInput,
  Attempt,
  BLUEPRINT_LIMITS,
  MonthlySubjectScore,
  Quiz,
  QuizComment,
  QuizInput,
  QuizQuestion,
  ReminderLeadMinutes,
  StudyMode,
  SubjectPlanRecord,
  UserProfile,
  UserRole,
} from '../types/quiz';

function generateId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function generateShareCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function sanitizeText(text: string, maxLen: number): string {
  return text.trim().slice(0, maxLen);
}

function sanitizeQuestions(questions: QuizQuestion[]): QuizQuestion[] {
  return questions.slice(0, BLUEPRINT_LIMITS.MAX_QUESTIONS).map((q, idx) => {
    const cleanOptions =
      q.type === 'true_false'
        ? ['Verdadero', 'Falso']
        : q.options
            .map((opt) => sanitizeText(opt, 180))
            .filter((opt) => opt.length > 0)
            .slice(0, 4);

    const safeOptions = cleanOptions.length >= 2 ? cleanOptions : ['Opción A', 'Opción B'];
    const safeCorrectIndex = Math.min(Math.max(0, Math.floor(q.correctIndex)), safeOptions.length - 1);

    return {
      id: q.id && BLUEPRINT_LIMITS.ID_REGEX.test(q.id) ? q.id : `q_${idx + 1}`,
      type: q.type === 'true_false' ? 'true_false' : 'multiple_choice',
      prompt: sanitizeText(q.prompt, 300) || `Pregunta ${idx + 1}`,
      options: safeOptions,
      correctIndex: safeCorrectIndex,
      explanation: sanitizeText(q.explanation || '', 300),
    };
  });
}

function mapQuizDoc(id: string, data: Record<string, unknown>): Quiz {
  return {
    id,
    title: String(data.title ?? ''),
    subject: String(data.subject ?? 'General'),
    description: String(data.description ?? ''),
    authorId: String(data.authorId ?? ''),
    authorName: String(data.authorName ?? 'Usuario'),
    shareCode: String(data.shareCode ?? 'EDU000'),
    isPublic: Boolean(data.isPublic),
    questionCount: Number(data.questionCount ?? 0),
    questions: Array.isArray(data.questions) ? (data.questions as QuizQuestion[]) : [],
    likesCount: Number(data.likesCount ?? 0),
    playsCount: Number(data.playsCount ?? 0),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export async function ensureUserProfile(user: User, preferredRole: UserRole = 'teacher'): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: user.uid,
        displayName: String(data.displayName || user.displayName || 'Educador'),
        email: String(data.email || user.email || ''),
        role: data.role === 'student' ? 'student' : 'teacher',
      };
    }

    const displayName = sanitizeText(user.displayName || user.email?.split('@')[0] || 'Usuario EduQuiz', BLUEPRINT_LIMITS.MAX_AUTHOR_NAME_LENGTH);
    const email = sanitizeText(user.email || '', 160);
    await setDoc(userRef, {
      uid: user.uid,
      displayName,
      email,
      role: preferredRole,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      uid: user.uid,
      displayName,
      email,
      role: preferredRole,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserRole(profile: UserProfile, role: UserRole): Promise<UserProfile> {
  const path = `users/${profile.uid}`;
  try {
    await updateDoc(doc(db, 'users', profile.uid), {
      role,
      updatedAt: serverTimestamp(),
    });
    return { ...profile, role };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeMyQuizzes(
  uid: string,
  onData: (quizzes: Quiz[]) => void
): () => void {
  const path = 'quizzes';
  const q = query(collection(db, path), where('authorId', '==', uid), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => mapQuizDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribePublicQuizzes(onData: (quizzes: Quiz[]) => void): () => void {
  const path = 'quizzes';
  const q = query(collection(db, path), where('isPublic', '==', true), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => mapQuizDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeMyAttempts(
  uid: string,
  onData: (attempts: Attempt[]) => void
): () => void {
  const path = 'attempts';
  const q = query(collection(db, path), where('userId', '==', uid), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Attempt[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            quizId: String(data.quizId ?? ''),
            quizTitle: String(data.quizTitle ?? ''),
            quizSubject: String(data.quizSubject ?? ''),
            quizIsPublic: Boolean(data.quizIsPublic),
            userId: String(data.userId ?? ''),
            userName: String(data.userName ?? ''),
            mode: (data.mode as StudyMode) || 'exam',
            score: Number(data.score ?? 0),
            correctCount: Number(data.correctCount ?? 0),
            totalCount: Number(data.totalCount ?? 1),
            streakMax: Number(data.streakMax ?? 0),
            durationSeconds: Number(data.durationSeconds ?? 0),
            createdAtMs: toMillis(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribePublicAttempts(onData: (attempts: Attempt[]) => void): () => void {
  const path = 'attempts';
  const q = query(collection(db, path), where('quizIsPublic', '==', true), limit(150));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Attempt[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            quizId: String(data.quizId ?? ''),
            quizTitle: String(data.quizTitle ?? ''),
            quizSubject: String(data.quizSubject ?? ''),
            quizIsPublic: Boolean(data.quizIsPublic),
            userId: String(data.userId ?? ''),
            userName: String(data.userName ?? ''),
            mode: (data.mode as StudyMode) || 'exam',
            score: Number(data.score ?? 0),
            correctCount: Number(data.correctCount ?? 0),
            totalCount: Number(data.totalCount ?? 1),
            streakMax: Number(data.streakMax ?? 0),
            durationSeconds: Number(data.durationSeconds ?? 0),
            createdAtMs: toMillis(data.createdAt),
          };
        })
        .sort((a, b) => b.score - a.score || b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeQuizComments(
  quizId: string,
  onData: (comments: QuizComment[]) => void
): () => void {
  const path = `quizzes/${quizId}/comments`;
  const q = query(collection(db, 'quizzes', quizId, 'comments'), where('quizIsPublic', '==', true), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: QuizComment[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          const authorRole: UserRole = data.authorRole === 'student' ? 'student' : 'teacher';
          return {
            id: d.id,
            quizId: String(data.quizId ?? quizId),
            quizIsPublic: Boolean(data.quizIsPublic),
            authorId: String(data.authorId ?? ''),
            authorName: String(data.authorName ?? 'Usuario'),
            authorRole,
            text: String(data.text ?? ''),
            createdAtMs: toMillis(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveQuiz(
  input: QuizInput,
  user: UserProfile,
  existingQuiz?: Quiz | null
): Promise<string> {
  const cleanTitle = sanitizeText(input.title, BLUEPRINT_LIMITS.MAX_TITLE_LENGTH);
  const cleanSubject = sanitizeText(input.subject, BLUEPRINT_LIMITS.MAX_SUBJECT_LENGTH) || 'General';
  const cleanDesc = sanitizeText(input.description, BLUEPRINT_LIMITS.MAX_DESC_LENGTH);
  const cleanQuestions = sanitizeQuestions(input.questions);

  if (cleanTitle.length < BLUEPRINT_LIMITS.MIN_TITLE_LENGTH) {
    throw new Error('El título del examen debe tener al menos 2 caracteres.');
  }
  if (cleanQuestions.length === 0) {
    throw new Error('Agrega al menos una pregunta para guardar el examen.');
  }

  if (existingQuiz && !existingQuiz.isStarterSample && existingQuiz.authorId === user.uid) {
    const path = `quizzes/${existingQuiz.id}`;
    try {
      await updateDoc(doc(db, 'quizzes', existingQuiz.id), {
        title: cleanTitle,
        subject: cleanSubject,
        description: cleanDesc,
        isPublic: input.isPublic,
        questionCount: cleanQuestions.length,
        questions: cleanQuestions,
        updatedAt: serverTimestamp(),
      });
      return existingQuiz.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    const quizId = generateId('quiz');
    const path = `quizzes/${quizId}`;
    try {
      await setDoc(doc(db, 'quizzes', quizId), {
        title: cleanTitle,
        subject: cleanSubject,
        description: cleanDesc,
        authorId: user.uid,
        authorName: sanitizeText(user.displayName, BLUEPRINT_LIMITS.MAX_AUTHOR_NAME_LENGTH),
        shareCode: generateShareCode(),
        isPublic: input.isPublic,
        questionCount: cleanQuestions.length,
        questions: cleanQuestions,
        likesCount: 0,
        playsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return quizId;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

export async function deleteQuiz(quizId: string): Promise<void> {
  const path = `quizzes/${quizId}`;
  try {
    await deleteDoc(doc(db, 'quizzes', quizId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloneQuizToAccount(quiz: Quiz, user: UserProfile): Promise<string> {
  return saveQuiz(
    {
      title: `${quiz.title} (Copia)`.slice(0, BLUEPRINT_LIMITS.MAX_TITLE_LENGTH),
      subject: quiz.subject,
      description: quiz.description,
      isPublic: false,
      questions: quiz.questions,
    },
    user
  );
}

export async function checkUserLikedQuiz(quizId: string, uid: string): Promise<boolean> {
  const path = `quizzes/${quizId}/likes/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'quizzes', quizId, 'likes', uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function toggleQuizLike(quiz: Quiz, uid: string, currentlyLiked: boolean): Promise<boolean> {
  const quizRef = doc(db, 'quizzes', quiz.id);
  const likeRef = doc(db, 'quizzes', quiz.id, 'likes', uid);
  const path = `quizzes/${quiz.id}/likes/${uid}`;
  try {
    const batch = writeBatch(db);
    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(quizRef, {
        likesCount: Math.max(0, quiz.likesCount - 1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(likeRef, {
        userId: uid,
        createdAt: serverTimestamp(),
      });
      batch.update(quizRef, {
        likesCount: quiz.likesCount + 1,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return !currentlyLiked;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function incrementQuizPlays(quiz: Quiz): Promise<void> {
  if (quiz.isStarterSample) return;
  const path = `quizzes/${quiz.id}`;
  try {
    await updateDoc(doc(db, 'quizzes', quiz.id), {
      playsCount: quiz.playsCount + 1,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addQuizComment(
  quizId: string,
  user: UserProfile,
  text: string
): Promise<void> {
  const cleanText = sanitizeText(text, BLUEPRINT_LIMITS.MAX_COMMENT_LENGTH);
  if (!cleanText) return;
  const commentId = generateId('cmt');
  const path = `quizzes/${quizId}/comments/${commentId}`;
  try {
    await setDoc(doc(db, 'quizzes', quizId, 'comments', commentId), {
      quizId,
      quizIsPublic: true,
      authorId: user.uid,
      authorName: sanitizeText(user.displayName, BLUEPRINT_LIMITS.MAX_AUTHOR_NAME_LENGTH),
      authorRole: user.role,
      text: cleanText,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteQuizComment(quizId: string, commentId: string): Promise<void> {
  const path = `quizzes/${quizId}/comments/${commentId}`;
  try {
    await deleteDoc(doc(db, 'quizzes', quizId, 'comments', commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordAttempt(
  quiz: Quiz,
  user: UserProfile,
  mode: StudyMode,
  correctCount: number,
  totalCount: number,
  streakMax: number,
  durationSeconds: number
): Promise<void> {
  if (quiz.isStarterSample) return;
  const safeTotal = Math.max(1, Math.min(100, Math.round(totalCount)));
  const safeCorrect = Math.max(0, Math.min(safeTotal, Math.round(correctCount)));
  const score = Math.max(0, Math.min(100, Math.round((safeCorrect / safeTotal) * 100)));
  const attemptId = generateId('att');
  const path = `attempts/${attemptId}`;
  try {
    await setDoc(doc(db, 'attempts', attemptId), {
      quizId: quiz.id,
      quizTitle: sanitizeText(quiz.title, BLUEPRINT_LIMITS.MAX_TITLE_LENGTH) || 'Examen',
      quizSubject: sanitizeText(quiz.subject, BLUEPRINT_LIMITS.MAX_SUBJECT_LENGTH) || 'General',
      quizIsPublic: quiz.isPublic,
      userId: user.uid,
      userName: sanitizeText(user.displayName, BLUEPRINT_LIMITS.MAX_AUTHOR_NAME_LENGTH),
      mode,
      score,
      correctCount: safeCorrect,
      totalCount: safeTotal,
      streakMax: Math.max(0, Math.min(100, Math.round(streakMax))),
      durationSeconds: Math.max(0, Math.min(86400, Math.round(durationSeconds))),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function normalizeReminderMinutes(val: unknown): ReminderLeadMinutes {
  const n = Number(val);
  if (n === 0 || n === 10 || n === 30 || n === 60 || n === 1440) {
    return n;
  }
  return 10;
}

export function subscribeAgendaItems(
  uid: string,
  onData: (items: AgendaItem[]) => void
): () => void {
  const path = 'agendaItems';
  const q = query(collection(db, path), where('userId', '==', uid), limit(150));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: AgendaItem[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId ?? uid),
            title: String(data.title ?? ''),
            description: String(data.description ?? ''),
            scheduledAtMs: Math.max(0, Math.round(Number(data.scheduledAtMs ?? Date.now()))),
            reminderEnabled: Boolean(data.reminderEnabled),
            reminderMinutesBefore: normalizeReminderMinutes(data.reminderMinutesBefore),
            completed: Boolean(data.completed),
            createdAtMs: toMillis(data.createdAt),
            updatedAtMs: toMillis(data.updatedAt),
          };
        })
        .sort((a, b) => a.scheduledAtMs - b.scheduledAtMs);
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveAgendaItem(
  uid: string,
  input: AgendaItemInput,
  existingItem?: AgendaItem | null
): Promise<string> {
  const cleanTitle = sanitizeText(input.title, BLUEPRINT_LIMITS.MAX_TITLE_LENGTH);
  if (cleanTitle.length < BLUEPRINT_LIMITS.MIN_TITLE_LENGTH) {
    throw new Error('El nombre de la actividad debe tener al menos 2 caracteres.');
  }
  const cleanDesc = sanitizeText(input.description || '', BLUEPRINT_LIMITS.MAX_DESC_LENGTH);
  const safeScheduledAtMs = Math.max(0, Math.round(Number(input.scheduledAtMs) || Date.now()));
  const safeReminderLead = normalizeReminderMinutes(input.reminderMinutesBefore);

  if (existingItem && existingItem.userId === uid) {
    const path = `agendaItems/${existingItem.id}`;
    try {
      await updateDoc(doc(db, 'agendaItems', existingItem.id), {
        title: cleanTitle,
        description: cleanDesc,
        scheduledAtMs: safeScheduledAtMs,
        reminderEnabled: Boolean(input.reminderEnabled),
        reminderMinutesBefore: safeReminderLead,
        completed: input.completed !== undefined ? Boolean(input.completed) : existingItem.completed,
        updatedAt: serverTimestamp(),
      });
      return existingItem.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    const itemId = generateId('ag');
    const path = `agendaItems/${itemId}`;
    try {
      await setDoc(doc(db, 'agendaItems', itemId), {
        userId: uid,
        title: cleanTitle,
        description: cleanDesc,
        scheduledAtMs: safeScheduledAtMs,
        reminderEnabled: Boolean(input.reminderEnabled),
        reminderMinutesBefore: safeReminderLead,
        completed: Boolean(input.completed),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return itemId;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

export async function toggleAgendaItemCompleted(
  item: AgendaItem,
  completed: boolean
): Promise<void> {
  const path = `agendaItems/${item.id}`;
  try {
    await updateDoc(doc(db, 'agendaItems', item.id), {
      completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAgendaItem(itemId: string): Promise<void> {
  const path = `agendaItems/${itemId}`;
  try {
    await deleteDoc(doc(db, 'agendaItems', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeAgendaTitle(
  uid: string,
  onTitle: (title: string) => void
): () => void {
  const path = `users/${uid}/agendaSettings/main`;
  return onSnapshot(
    doc(db, 'users', uid, 'agendaSettings', 'main'),
    (snap) => {
      if (snap.exists()) {
        const val = String(snap.data().agendaTitle || '').trim();
        if (val) onTitle(val);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveAgendaTitle(uid: string, title: string): Promise<void> {
  const cleanTitle = sanitizeText(title, 80) || 'Mi Agenda';
  const path = `users/${uid}/agendaSettings/main`;
  const ref = doc(db, 'users', uid, 'agendaSettings', 'main');
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        agendaTitle: cleanTitle,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        userId: uid,
        agendaTitle: cleanTitle,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function makeSubjectPlanDocId(uid: string, subject: string): string {
  const slug = subject
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return `${uid}_${slug || 'materia'}`.slice(0, 120);
}

export function subscribeSubjectPlans(
  uid: string,
  onData: (plans: SubjectPlanRecord[]) => void
): () => void {
  const path = 'subjectPlans';
  const q = query(collection(db, path), where('userId', '==', uid), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: SubjectPlanRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        const rawHist = Array.isArray(data.monthlyHistory) ? data.monthlyHistory : [];
        const monthlyHistory: MonthlySubjectScore[] = rawHist.slice(0, 36).map((item) => {
          const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
          return {
            monthKey: String(rec.monthKey ?? ''),
            monthLabel: String(rec.monthLabel ?? ''),
            scorePct: Math.max(0, Math.min(100, Math.round(Number(rec.scorePct ?? 0)))),
            evaluatedAtMs: Math.max(0, Math.round(Number(rec.evaluatedAtMs ?? 0))),
          };
        });
        return {
          id: d.id,
          userId: String(data.userId ?? uid),
          subject: String(data.subject ?? 'General'),
          knowledgePct: Math.max(0, Math.min(100, Math.round(Number(data.knowledgePct ?? 0)))),
          streakDays: Math.max(0, Math.min(3650, Math.round(Number(data.streakDays ?? 0)))),
          lastStudiedDate: String(data.lastStudiedDate ?? '').slice(0, 20),
          studyGoalMinutes: Math.max(1, Math.min(240, Math.round(Number(data.studyGoalMinutes ?? 15)))),
          reminderEnabled: Boolean(data.reminderEnabled),
          reminderTime: String(data.reminderTime || '17:00').slice(0, 10),
          lastMonthlyEvalAtMs: Math.max(0, Math.round(Number(data.lastMonthlyEvalAtMs ?? 0))),
          monthlyHistory,
          updatedAtMs: toMillis(data.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function upsertSubjectPlan(
  uid: string,
  plan: Omit<SubjectPlanRecord, 'id' | 'userId' | 'updatedAtMs'>
): Promise<void> {
  const cleanSubject = sanitizeText(plan.subject, BLUEPRINT_LIMITS.MAX_SUBJECT_LENGTH) || 'General';
  const docId = makeSubjectPlanDocId(uid, cleanSubject);
  const path = `subjectPlans/${docId}`;
  const ref = doc(db, 'subjectPlans', docId);
  const payload = {
    knowledgePct: Math.max(0, Math.min(100, Math.round(plan.knowledgePct))),
    streakDays: Math.max(0, Math.min(3650, Math.round(plan.streakDays))),
    lastStudiedDate: sanitizeText(plan.lastStudiedDate || '', 20),
    studyGoalMinutes: Math.max(1, Math.min(240, Math.round(plan.studyGoalMinutes || 15))),
    reminderEnabled: Boolean(plan.reminderEnabled),
    reminderTime: sanitizeText(plan.reminderTime || '17:00', 10) || '17:00',
    lastMonthlyEvalAtMs: Math.max(0, Math.round(plan.lastMonthlyEvalAtMs || 0)),
    monthlyHistory: (plan.monthlyHistory || []).slice(-36).map((h) => ({
      monthKey: sanitizeText(h.monthKey, 20),
      monthLabel: sanitizeText(h.monthLabel, 40),
      scorePct: Math.max(0, Math.min(100, Math.round(h.scorePct))),
      evaluatedAtMs: Math.max(0, Math.round(h.evaluatedAtMs)),
    })),
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        userId: uid,
        subject: cleanSubject,
        ...payload,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
