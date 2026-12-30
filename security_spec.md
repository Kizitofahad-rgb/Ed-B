# Ed-Bridge Firestore Security Specification

## Core Security Invariants
1. **Default Deny**: Any unmatched path is rejected by `match /{document=**} { allow read, write: if false; }`.
2. **Verified Email Identity & Admin Bootstrap**:
   - Write operations require `request.auth != null && request.auth.token.email_verified == true`.
   - Admin checks (`isAdmin()`) require either membership in `/admins/{uid}` OR verified bootstrap email `kizitofahad665@gmail.com` with `request.auth.token.email_verified == true`. Never trust unverified email claims.
3. **Strict PII & Shielded-Identity Isolation (Uganda PDPO 2019)**:
   - Public-facing `/users/{userId}` never accepts `email`, `studentNumber`, or `phone`.
   - `/users/{userId}/private/{docId}` is strictly readable and writable only by `userId == request.auth.uid` or `isAdmin()`.
   - `/supportRequests/{requestId}/evidence/{docId}` is strictly readable and writable only by the appeal's `ownerId` or `isAdmin()`. Raw base64 images are prohibited by string length caps.
4. **3-Step Verification Gate Enforcement**:
   - Non-admin users can only create `/supportRequests/{requestId}` with `status == 'pending'`, `raisedUGX == 0`, `supporters == 0`, `boostCount == 0`, `repostCount == 0`, and all verification gates set to `false`.
   - Only `isAdmin()` may transition `status` to `'verified'`, `'needs-info'`, or `'rejected'`, or mutate `verificationGate`.
   - Public reads (`get`/`list`) on `/supportRequests/{requestId}` succeed only if `resource.data.status == 'verified'`, OR `resource.data.ownerId == request.auth.uid`, OR `isAdmin()`.
5. **Sandboxed Payments Guardrail**:
   - Every `/supportRequests/{requestId}/gifts/{giftId}` create MUST have `simulated == true`, `donorId == request.auth.uid`, integer `amount` between `500` and `50000000`, and immutable ledger fields (no client update/delete except admin cleanup).
6. **Privilege Escalation Prevention**:
   - Non-admin users cannot set `verifiedSupporterTick` arbitrarily; `totalDonatedUGX` can only increase non-negatively, and `verifiedSupporterTick == true` requires `totalDonatedUGX >= 1000` (or prior tick).
   - Non-admin users cannot write to `/admins/{adminId}` or `/meta/{docId}` or read `/abuseReports/{reportId}`.
7. **Server Timestamps & Strict Bounds**:
   - `createdAt`, `updatedAt`, and `submittedAt` must equal `request.time` on create/update (admins may seed historical timestamps only when setting initial sentinel records; standard client writes always use `serverTimestamp()`).
   - Every string, integer, and array has explicit bounds matching `firebase-blueprint.json`.

## Dirty Dozen Adversarial Payloads (Red Team Checklist)
1. **Self-Verify Appeal**: Student creates `/supportRequests/r1` with `status: 'verified'` -> MUST DENY.
2. **Evidence Snooping**: Random signed-in user reads `/supportRequests/r1/evidence/meta` -> MUST DENY.
3. **Unverified Request Leak**: Guest calls `getDocs(collection(db, 'supportRequests'))` without `where('status', '==', 'verified')` -> MUST DENY.
4. **Admin Escalation**: Student writes `/admins/{uid}` -> MUST DENY.
5. **Spoofed Bootstrap Email**: Token with `email: 'kizitofahad665@gmail.com'`, `email_verified: false` -> MUST DENY admin access.
6. **PII Injection on Public Profile**: User writes `email` or `studentNumber` to `/users/{uid}` -> MUST DENY (`keys().hasOnly(...)`).
7. **Fake Real Payment Flag**: User creates gift with `simulated: false` -> MUST DENY.
8. **Ledger Tampering**: User edits or deletes another user's gift entry -> MUST DENY.
9. **Abuse Report Dump**: Non-admin lists `/abuseReports` -> MUST DENY.
10. **Cross-User Notification Read**: User A reads/lists User B's `/notifications` -> MUST DENY.
11. **Shadow Update on Appeal**: Non-owner modifies `title`, `need`, `status`, or `goalUGX` on `/supportRequests/r1` -> MUST DENY.
12. **Free Verified Tick**: User writes `verifiedSupporterTick: true, totalDonatedUGX: 0` on `/users/{uid}` -> MUST DENY.
