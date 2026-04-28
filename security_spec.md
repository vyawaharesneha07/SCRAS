# Security Specification: SCRAS

## Data Invariants
1. **User Identity Isolation**: A user can only access their own profile, sessions, notes, and folders.
2. **Relational Integrity**: Notes and Sessions must correctly reference the parent user's UID.
3. **Immutability**: Fields like `uid` on `UserProfile`, `id` on `Note`, and `senderId` on `ChatMessage` cannot be changed after creation.
4. **Strict Typing**: All fields must match their defined types and constraints (e.g., string sizes, enum values).
5. **Session Integrity**: Cognitive sessions must have valid timestamps and bounded battery levels (0-100).
6. **Chat Authorization**: Users can only see or message in conversations where they are a listed participant.
7. **Verified Identity**: All writes require a verified email address (`request.auth.token.email_verified == true`).

## The "Dirty Dozen" Payloads

1. **Identity Spoofing (UserProfile)**: Try to create a profile for another user's UID.
   - Expected: `PERMISSION_DENIED`
2. **Email Hijacking (UserProfile)**: Try to set an email that doesn't match the auth token.
   - Expected: `PERMISSION_DENIED`
3. **Unverified Write**: Try to create a note without a verified email.
   - Expected: `PERMISSION_DENIED`
4. **Id Poisoning**: Create a note with a 1MB string as the document ID.
   - Expected: `PERMISSION_DENIED`
5. **Shadow Field Injection**: Create a note with an extra field `isVerifiedByAdmin: true`.
   - Expected: `PERMISSION_DENIED`
6. **Relational Breakage**: Create a note for `userId2` while authenticated as `userId1`.
   - Expected: `PERMISSION_DENIED`
7. **Battery Overload**: Create a session with `batteryLevel: 9999`.
   - Expected: `PERMISSION_DENIED`
8. **Immutable Field Update**: Try to change `createdAt` on an existing note.
   - Expected: `PERMISSION_DENIED`
9. **Chat Eavesdropping**: Try to read a conversation where the user is not a participant.
   - Expected: `PERMISSION_DENIED`
10. **Message Impersonation**: Send a message in a chat with a `senderId` that doesn't match the authenticated user.
    - Expected: `PERMISSION_DENIED`
11. **Negative Severity**: Set `disorderSeverity` to an invalid value like `"extreme"`.
    - Expected: `PERMISSION_DENIED`
12. **Blanket List Attack**: Attempt an unsecured `list` query on `/users` to scrape emails.
    - Expected: `PERMISSION_DENIED`

## Test Coverage plan
The tests in `firestore.rules.test.ts` (if applicable) would verify these constraints. In this environment, we will apply the rules and ensure they meet these requirements.
