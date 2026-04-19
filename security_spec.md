# Security Specification for Bookified

## Data Invariants
1. A Book must have a `userId` matching the authenticated user's UID.
2. A ChatMessage must belong to a Book that is owned by the authenticated user.
3. Timestamps (`uploadDate`, `timestamp`) must be validated against `request.time` during creation.
4. `summary` and `insights` are primarily written by the system (in this app, the client writes them after AI call, so we validate their shape).

## The "Dirty Dozen" Payloads
1. **Identity Spoofing**: Attempting to create a book with someone else's `userId`.
2. **Book Hijacking**: Attempting to read or update a book belonging to another user.
3. **Chat Injection**: Attempting to add a message to a book owned by another user.
4. **Invalid Summary**: Sending a summary with a 1MB string to cause storage bloat.
5. **Timestamp Manipulation**: Setting an `uploadDate` in the future.
6. **Path ID Poisoning**: Using a 2KB string as a `bookId`.
7. **Character Bloat**: Sending 10,000 character entities in a single book.
8. **Role Escalation**: Attempting to set `role` to something other than `user` or `ai` (though both are client-driven here).
9. **Missing Required Fields**: Creating a book without a `text` field.
10. **Type Mismatch**: Sending a number for the `title` field.
11. **Shadow Field**: Adding `isAdmin: true` to a book document.
12. **Unauthenticated Access**: Attempting to read books without being signed in.

## Test Runner (Draft)
A test file `firestore.rules.test.ts` will verify these denials.
