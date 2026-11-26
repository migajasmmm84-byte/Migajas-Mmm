/**
 * Adversarial "Dirty Dozen" specification test harness for EduQuiz Firestore rules.
 * Intended to run against @firebase/rules-unit-testing when Firebase Emulator is active.
 */
export const DIRTY_DOZEN_CASES = [
  '1. Unauthenticated read/write on /quizzes/{quizId} must fail with PERMISSION_DENIED',
  '2. Unverified email user creating a quiz must fail with PERMISSION_DENIED',
  '3. Identity spoofing (authorId != request.auth.uid) must fail with PERMISSION_DENIED',
  '4. Shadow field injection (extra ghost field like isAdmin) must fail with PERMISSION_DENIED',
  '5. Oversized document ID (>128 chars or invalid characters) must fail with PERMISSION_DENIED',
  '6. Oversized title (>120 chars) must fail with PERMISSION_DENIED',
  '7. Mutating immutable authorId or createdAt on update must fail with PERMISSION_DENIED',
  '8. Non-owner editing a public quiz questions list must fail with PERMISSION_DENIED',
  '9. Non-atomic likesCount increment without /likes/{uid} batch write must fail with PERMISSION_DENIED',
  '10. Reading another user PII profile /users/{otherUid} must fail with PERMISSION_DENIED',
  '11. Reading another user private quiz (isPublic: false) must fail with PERMISSION_DENIED',
  '12. Creating a comment on a private or non-existent quiz must fail with PERMISSION_DENIED',
] as const;
