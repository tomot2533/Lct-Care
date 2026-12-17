/**
 * LNT Care Firestore Security Rules Verification Specification (Dirty Dozen TDD)
 *
 * Documents and verifies the 12 adversarial attack vectors against firestore.rules:
 * 1. Identity Spoofing on Complaint Create -> PERMISSION_DENIED
 * 2. Privilege Escalation (Self-Admin write to /admins) -> PERMISSION_DENIED
 * 3. Shadow Field Injection (isAdmin: true on /users or /complaints) -> PERMISSION_DENIED
 * 4. Email Spoofing (email_verified: false with admin email) -> PERMISSION_DENIED
 * 5. Cross-Citizen PII Read (/users/{other} and /complaints/{other}) -> PERMISSION_DENIED
 * 6. Unauthorized Blanket List (/complaints without reporterUid filter) -> PERMISSION_DENIED
 * 7. State Shortcutting on Create (status !== 'pending' or assignedOfficer !== '') -> PERMISSION_DENIED
 * 8. Citizen Admin-Field Tampering (updating resolutionSummary/assignedOfficer) -> PERMISSION_DENIED
 * 9. Terminal State Violation (editing/messaging resolved or closed complaint) -> PERMISSION_DENIED
 * 10. Officer Role Impersonation (citizen posting senderRole: 'admin') -> PERMISSION_DENIED
 * 11. Orphaned / Non-Atomic Message Write (missing parent or batch sync) -> PERMISSION_DENIED
 * 12. Resource / ID Poisoning & Client Timestamp Forgery -> PERMISSION_DENIED
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expectedOutcome: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
  enforcingRuleGate: string;
}

export const DIRTY_DOZEN_SECURITY_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Complaint Create',
    targetPath: '/complaints/case_spoof_01',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { reporterUid: 'victim_uid', status: 'pending' },
    enforcingRuleGate: 'incoming().reporterUid == request.auth.uid',
  },
  {
    id: 2,
    name: 'Privilege Escalation via /admins self-create',
    targetPath: '/admins/citizen_uid',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { uid: 'citizen_uid', officerName: 'Fake Admin', department: 'Admin' },
    enforcingRuleGate: 'allow create: if isAdmin()',
  },
  {
    id: 3,
    name: 'Shadow Field Injection on UserProfile',
    targetPath: '/users/citizen_uid',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { uid: 'citizen_uid', displayName: 'Test', email: 'a@b.com', isAdmin: true },
    enforcingRuleGate: 'data.keys().hasOnly([uid, displayName, email, phone, subdistrict, createdAt, updatedAt])',
  },
  {
    id: 4,
    name: 'Email Spoofing with unverified token',
    targetPath: '/complaints',
    operation: 'list',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRuleGate: 'isVerified() requires request.auth.token.email_verified == true',
  },
  {
    id: 5,
    name: 'Cross-Citizen PII Read',
    targetPath: '/complaints/case_victim_01',
    operation: 'get',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRuleGate: 'existing().reporterUid == request.auth.uid || isAdmin()',
  },
  {
    id: 6,
    name: 'Unauthorized Blanket List on /complaints',
    targetPath: '/complaints',
    operation: 'list',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRuleGate: 'resource.data.reporterUid == request.auth.uid || isAdmin()',
  },
  {
    id: 7,
    name: 'State Shortcutting on Complaint Create',
    targetPath: '/complaints/case_shortcut_01',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { status: 'resolved', assignedOfficer: 'Chief', messageCount: 5 },
    enforcingRuleGate: 'incoming().status == "pending" && incoming().assignedOfficer == "" && incoming().messageCount == 0',
  },
  {
    id: 8,
    name: 'Citizen Admin-Field Tampering on Update',
    targetPath: '/complaints/case_own_01',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { resolutionSummary: 'Approved by myself', assignedOfficer: 'Self' },
    enforcingRuleGate: 'affectedKeys().hasOnly(...) per action branch',
  },
  {
    id: 9,
    name: 'Terminal State Violation on Resolved Complaint',
    targetPath: '/complaints/case_resolved_01',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { description: 'Attempting to rewrite closed case' },
    enforcingRuleGate: '!(existing().status in ["resolved", "closed"]) || isAdmin()',
  },
  {
    id: 10,
    name: 'Officer Role Impersonation in Message',
    targetPath: '/complaints/case_own_01/messages/msg_01',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { senderRole: 'admin', body: 'Official fake reply' },
    enforcingRuleGate: 'citizen branch requires incoming().senderRole == "citizen"',
  },
  {
    id: 11,
    name: 'Orphaned or Non-Atomic Message Write',
    targetPath: '/complaints/nonexistent_case/messages/msg_02',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRuleGate: 'exists(parentPath) && getAfter(parentPath).data.updatedAt == request.time',
  },
  {
    id: 12,
    name: 'ID Poisoning and Client Timestamp Forgery',
    targetPath: '/complaints/bad..id..with..spaces',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z', subject: 'x'.repeat(500) },
    enforcingRuleGate: 'isValidId(complaintId) && incoming().createdAt == request.time && data.subject.size() <= 160',
  },
];
