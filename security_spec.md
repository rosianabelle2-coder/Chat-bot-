# Firestore Security Specification

## Data Invariants
1. **User Ownership**: All user-specific data (Credit Purchases, Tickets) must be linked to the `userId` in `request.auth.uid`.
2. **Page Ownership**: All page-specific sub-collections (Products, Orders, Q&A, Chats, Messages) must derive their access permissions from the parent `pages` document's `userId`.
3. **AI Task Integrity**: AI Tasks are linked to a `pageId`. Only the owner of that page can read or update their own tasks.
4. **Role Immutability**: Standard users cannot modify their own `role` or `totalCredits`.

## The "Dirty Dozen" Payloads (Expect PERMISSION_DENIED)

1. **Identity Spoofing**: `db.collection('pages').add({ userId: 'OTHER_USER_ID', pageName: 'Hacker Page' })`
2. **PII Leakage**: `db.collection('users').doc('OTHER_USER_ID').get()`
3. **Privilege Escalation**: `db.collection('users').doc('MY_ID').update({ role: 'admin' })`
4. **Credit Theft**: `db.collection('users').doc('MY_ID').update({ totalCredits: 999999 })`
5. **Orphaned Writes**: `db.collection('pages/NON_EXISTENT_PAGE/products').add({ name: 'Fake' })`
6. **Cross-Tenant Read**: `db.collection('pages/VICTIM_PAGE_ID/chats').get()`
7. **Resource Exhaustion**: `db.collection('pending_ai_tasks').add({ text: 'A'.repeat(1024 * 1024) })`
8. **State Shortcutting**: `db.collection('pending_ai_tasks').add({ status: 'completed', response: 'Free stuff' })`
9. **Relay Hijacking**: `db.collection('pending_ai_tasks').doc('TASK_ID_NOT_MINE').update({ relayed: true })`
10. **ID Poisoning**: `db.collection('pages').doc('..%2F..%2Fsys').set({ ... })`
11. **Shadow Field injection**: `db.collection('tickets').add({ userId: 'MY_ID', title: 'Help', isAdminVerified: true })`
12. **Bypassing Query Enforcement**: `db.collection('pending_ai_tasks').where('status', '==', 'pending').get()` (without filtering by page ownership)

## Test Plan
- Verify `isOwner()` and `isAdmin()` logic.
- Verify `isValidId()` for all document IDs.
- Verify `isValid[Entity]()` for all entity writes.
- Verify `affectedKeys().hasOnly()` for tiered updates.
