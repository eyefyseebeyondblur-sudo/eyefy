# EYEFY Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every document path defaults to `allow read, write: if false;` unless explicitly matched.
2. **PII Isolation**: User phone numbers (`phoneNumber`) are stored strictly under `/users/{userId}/private/profile` and never in public collections.
3. **Owner-Only Identity Integrity**: `uid` must equal `request.auth.uid` and `{userId}`, and `phoneNumber` must match `request.auth.token.phone_number` when verified via phone auth.
4. **Immutable Creation Metadata & Server Timestamps**: `uid` and `createdAt` cannot change after creation; `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.

## 2. Adversarial Payloads Checked Against Rules
1. Unauthenticated read of `/users/userA/private/profile` -> Denied (`isSignedIn()`).
2. Cross-user read by `userB` of `/users/userA/private/profile` -> Denied (`isOwner(userId)`).
3. Unverified/anonymous write missing `phone_number` or `email_verified` claim -> Denied (`hasVerifiedIdentity()`).
4. Spoofed `uid` matching another user on create -> Denied (`data.uid == request.auth.uid && data.uid == userId`).
5. Spoofed `phoneNumber` not matching `request.auth.token.phone_number` -> Denied.
6. Ghost/shadow field injection (e.g. `isAdmin: true`) -> Denied (`hasOnly(['uid', 'phoneNumber', 'createdAt', 'updatedAt'])`).
7. Collection listing scrape on `/users/userA/private` -> Denied (`allow list: if false`).
8. Invalid path variable (>128 chars or special characters) -> Denied (`isValidId(userId)`).
9. Client-supplied fake `createdAt` / `updatedAt` timestamp -> Denied (`== request.time`).
10. Update mutating immutable `uid` or `createdAt` -> Denied (`incoming().uid == existing().uid && incoming().createdAt == existing().createdAt`).
11. Update adding unapproved key -> Denied (`affectedKeys().hasOnly(['phoneNumber', 'updatedAt'])`).
12. Delete attempt by client -> Denied (`allow delete: if false`).
