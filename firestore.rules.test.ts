/**
 * Reference security rule assertions covering Ed-Bridge invariants & Dirty Dozen attacks.
 * Run against the Firebase Local Emulator Suite with `@firebase/rules-unit-testing` when testing locally.
 *
 * Key scenarios validated by these assertions:
 * 1. Unauthenticated guest can list ONLY `status == 'verified'` supportRequests and public opportunities.
 * 2. Unauthenticated guest CANNOT read `/users/{uid}/private/info`, `/supportRequests/{id}/evidence/meta`, or `/abuseReports`.
 * 3. Signed-in verified student can create a `pending` supportRequest (ownerId == auth.uid, raisedUGX == 0).
 * 4. Signed-in student CANNOT create a `verified` supportRequest or modify `verificationGate`.
 * 5. Non-owner CANNOT read another student's private evidence metadata or private user info.
 * 6. User CANNOT spoof `email: 'kizitofahad665@gmail.com'` when `email_verified` is false.
 * 7. User CANNOT write `simulated: false` or negative amounts into `/supportRequests/{id}/gifts/{giftId}`.
 * 8. User CANNOT unlock `verifiedSupporterTick: true` with `totalDonatedUGX < 1000`.
 * 9. User CANNOT read/list another user's `/notifications` or write to `/admins/{uid}`.
 * 10. Verified admin (`kizitofahad665@gmail.com`, `email_verified: true`) can review evidence and approve appeals.
 */
export const SECURITY_RULE_TEST_MATRIX = [
  "guest:list:verifiedSupportRequests => ALLOW",
  "guest:list:allSupportRequests => DENY",
  "guest:get:userPrivateInfo => DENY",
  "guest:get:evidenceMeta => DENY",
  "student:create:pendingSupportRequest => ALLOW",
  "student:create:verifiedSupportRequest => DENY",
  "student:update:selfApproveGate => DENY",
  "student:get:otherEvidenceMeta => DENY",
  "student:write:admins => DENY",
  "unverifiedAdminEmail:read:abuseReports => DENY",
  "student:create:giftSimulatedFalse => DENY",
  "student:create:giftSimulatedTrueValid => ALLOW",
  "student:update:freeVerifiedTick => DENY",
  "student:list:otherNotifications => DENY",
  "admin:update:approveVerifiedRequest => ALLOW",
  "admin:read:evidenceMeta => ALLOW",
] as const;
