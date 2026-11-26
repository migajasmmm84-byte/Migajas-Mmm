# EduQuiz Firestore Security Specification

## Data Invariants
1. **PII Isolation**: User profile documents (`/users/{userId}`) store email addresses and can only be read or written by the authenticated owner (`request.auth.uid == userId`).
2. **Identity Integrity**: Every created quiz, like, comment, and attempt must bind `authorId` or `userId` strictly to `request.auth.uid` with `request.auth.token.email_verified == true`.
3. **Quiz Visibility**: A quiz is readable only if `authorId == request.auth.uid` or `isPublic == true`.
4. **Atomic Likes**: Liking or unliking a public quiz requires an atomic batch modifying both `/quizzes/{quizId}/likes/{userId}` and `quizzes/{quizId}.likesCount` (`+-1`).
5. **Comment Master Gate**: Comments can only be created on existing public quizzes (`isPublic == true`) and must match `quizId`.
6. **Attempt Referential Integrity**: Every attempt must reference an existing quiz in `/quizzes/{quizId}` and score values must remain within `[0, 100]`.
7. **Temporal Integrity**: `createdAt` and `updatedAt` fields must match `request.time` on creation, and `createdAt` / `authorId` / `shareCode` are immutable after creation.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read/write on `/quizzes/{quizId}`.
2. Unverified email user creating a quiz (`email_verified: false`).
3. Identity spoofing: User A creating a quiz with `authorId: "userB"`.
4. Shadow field injection: Creating a quiz with an extra ghost key `isAdmin: true`.
5. Oversized ID poisoning: Creating `/quizzes/{200-char-invalid-id}`.
6. Oversized title string (>120 chars) on quiz creation.
7. Mutating `authorId` or `createdAt` during a quiz update.
8. Non-owner editing a public quiz's `questions` or `title`.
9. Non-atomic like inflation: Updating `likesCount` without creating `/likes/{uid}`.
10. Reading another user's private PII document `/users/otherUid`.
11. Reading another user's private quiz (`isPublic: false`).
12. Creating a comment on a private or non-existent quiz.
