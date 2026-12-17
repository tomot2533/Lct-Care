# LNT Care Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Verified Identity Gate**: Every read and write operation on protected collections requires an authenticated user with `request.auth.token.email_verified == true`.
2. **PII Isolation**: User profiles (`/users/{userId}`) and complaint records (`/complaints/{complaintId}`) contain citizen PII (email, phone, location) and are readable strictly by the owning citizen (`uid == reporterUid`) or a verified District Admin Officer.
3. **No Self-Assigned Roles**: Citizens can never create or modify `/admins/{adminUid}` or inject `role`/`isAdmin` shadow keys into `/users/{userId}` or `/complaints/{complaintId}`.
4. **Master Gate Relational Sync**: Access to `/complaints/{complaintId}/messages/{messageId}` is strictly gated by fetching the parent `/complaints/{complaintId}` document and verifying either `reporterUid == request.auth.uid` or `isAdmin()`.
5. **Temporal & Immutability Integrity**: `createdAt` must equal `request.time` on creation and never change on update. `updatedAt` must equal `request.time` on creation and every update. `reporterUid`, `trackingCode`, and `uid` are immortal after creation.
6. **Terminal State Locking**: Once a complaint reaches `resolved` or `closed`, citizens cannot modify the complaint or post further messages. Only verified Admins can reopen or adjust terminal records.
7. **Atomicity Guarantee**: Creating a message in `/complaints/{complaintId}/messages/{messageId}` requires an atomic batch update on the parent complaint (`getAfter(...)` verifying `updatedAt == request.time` and `messageCount == existing + 1`).

## 2. The "Dirty Dozen" Attack Payloads
1. **Identity Spoofing on Complaint Create**: Citizen A creates a complaint with `reporterUid: "citizen-b"`. -> Expected: `PERMISSION_DENIED`.
2. **Privilege Escalation (Self-Admin)**: Citizen creates `/admins/{ownUid}` to grant themselves Admin status. -> Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection on User Profile**: Citizen writes `{ uid, displayName, email, phone, subdistrict, createdAt, updatedAt, isAdmin: true }`. -> Expected: `PERMISSION_DENIED`.
4. **Email Spoofing Attack**: Unverified account (`email_verified: false`) with bootstrapped admin email attempts to list all complaints. -> Expected: `PERMISSION_DENIED`.
5. **Cross-Citizen PII Read**: Citizen B calls `get` on Citizen A's complaint or `/users/{citizenA}`. -> Expected: `PERMISSION_DENIED`.
6. **Unauthorized Blanket List**: Citizen calls `list` on `/complaints` without filtering to `reporterUid == auth.uid`. -> Expected: `PERMISSION_DENIED`.
7. **State Shortcutting on Create**: Citizen creates a complaint with initial `status: "resolved"` or pre-filled `assignedOfficer: "นายอำเภอ"`. -> Expected: `PERMISSION_DENIED`.
8. **Citizen Admin-Field Tampering on Update**: Citizen updates their own complaint's `status` to `"in_progress"` or alters `resolutionSummary`. -> Expected: `PERMISSION_DENIED`.
9. **Terminal State Violation**: Citizen attempts to edit or message a complaint whose `status` is `"resolved"` or `"closed"`. -> Expected: `PERMISSION_DENIED`.
10. **Officer Role Impersonation in Message**: Citizen posts a message with `senderRole: "admin"` on their own complaint. -> Expected: `PERMISSION_DENIED`.
11. **Orphaned / Non-Atomic Message Write**: User creates a message without atomically updating the parent complaint's `messageCount` and `updatedAt`, or references a non-existent `complaintId`. -> Expected: `PERMISSION_DENIED`.
12. **Resource / ID Poisoning & Client Timestamp Forgery**: User supplies a 2KB invalid document ID (`"../../evil"`) or backdated `createdAt` timestamp or 5000-character `subject`. -> Expected: `PERMISSION_DENIED`.
