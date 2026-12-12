# Security Specification & Dirty Dozen Threat Model

## Data Invariants
1. A UserAccount document cannot self-assign `role: "admin"` or `role: "teacher"` on creation unless the caller is already a verified Admin.
2. All single-document operations enforce `isValidId()` (`<= 128` chars, `^[a-zA-Z0-9_\-]+$`) to prevent ID poisoning.
3. PII (`users`, `students`, `ledger`, `liaisonSubmissions`) is strictly readable only by the owning student (`ownerUid`/`studentUid == request.auth.uid`), authorized staff (`teacher` where permitted), or `admin`.
4. All `allow list` rules explicitly restrict `resource.data` against `request.auth.uid` or verified staff/admin status—never relying on client-side filtering.
5. All `create` and `update` timestamps (`createdAt`, `updatedAt`) must equal `request.time`, and `createdAt`/`studentUid`/`ownerUid` are immutable after creation.
6. Every update action uses `affectedKeys().hasOnly(...)` combined with `isValid[Entity](incoming())`.
7. Once a `liaisonSubmission` reaches a terminal state (`approved` or `rejected`), only an Admin can modify it.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Role Escalation**: User creates `/users/{uid}` with `role: "admin"` -> Denied by `isValidUserCreate` enforcing `role == "student"` for non-admins.
2. **Shadow Field Injection on Profile**: Student updates `/users/{uid}` with `{ displayName: "Test", isAdmin: true }` -> Denied by `hasOnly` and `affectedKeys().hasOnly(...)`.
3. **Unverified Email Spoofing**: Request with `email: "ohenebaquayson@gmail.com"` and `email_verified: false` -> Denied by `email_verified == true`.
4. **Cross-Student PII Read**: Student A runs `get` on `/students/BC-ITS-23-122` belonging to Student B -> Denied by `ownerUid == request.auth.uid || isStaff()`.
5. **Blanket List Scraping**: Student A runs `list` on `/ledger` without `where('studentUid', '==', uid)` -> Denied by `resource.data.studentUid == request.auth.uid || isAdmin()`.
6. **Fake Timestamp Backdating**: Student creates `/liaisonSubmissions/{id}` with `createdAt: "2020-01-01T00:00:00Z"` -> Denied by `incoming().createdAt == request.time`.
7. **Owner UID Spoofing**: Student creates `/enrollments/{id}` with `studentUid: "other_uid"` -> Denied by `incoming().studentUid == request.auth.uid`.
8. **Student Grade Tampering**: Student updates `/enrollments/{id}` with `{ totalScore: 95, grade: "A+" }` -> Denied by Teacher/Admin gate on grade updates.
9. **Resource Exhaustion String**: Caller submits a 10KB string in `companyName` -> Denied by `.size() <= 160`.
10. **ID Poisoning**: Caller attempts `get` or `create` with a 500-char document ID containing spaces/slashes -> Denied by `isValidId()`.
11. **Terminal State Bypass**: Student updates `/liaisonSubmissions/{id}` after `status == "approved"` -> Denied by terminal state lock.
12. **Unauthorized Fee Ledger Write**: Student or Teacher attempts to create `/ledger/{id}` -> Denied by `isAdmin()` restriction.
