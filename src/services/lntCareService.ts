import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  FIELD_LIMITS,
  type AdminComplaintUpdateInput,
  type AdminOfficer,
  type Complaint,
  type ComplaintStatus,
  type CreateComplaintInput,
  type SenderRole,
  type UserProfile,
} from '../types/lntCare';

function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function generateTrackingCode(): string {
  const thaiYear = new Date().getFullYear() + 543;
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 5; i += 1) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `LNT-${thaiYear}-${suffix}`;
}

export function generateSafeDocId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}_${randomPart}`;
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const displayName = sanitizeText(
      user.displayName || user.email?.split('@')[0] || 'ผู้ใช้งาน LNT Care',
      FIELD_LIMITS.DISPLAY_NAME_MAX,
    );
    const email = sanitizeText(user.email || '', 180);

    const payload = {
      uid: user.uid,
      displayName,
      email,
      phone: '',
      subdistrict: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return {
      uid: user.uid,
      displayName,
      email,
      phone: '',
      subdistrict: '',
      createdAt: null,
      updatedAt: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  user: User,
  updates: { displayName: string; phone: string; subdistrict: string },
): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    await updateDoc(ref, {
      displayName: sanitizeText(updates.displayName, FIELD_LIMITS.DISPLAY_NAME_MAX),
      email: sanitizeText(user.email || '', 180),
      phone: sanitizeText(updates.phone, FIELD_LIMITS.PHONE_MAX),
      subdistrict: sanitizeText(updates.subdistrict, FIELD_LIMITS.SUBDISTRICT_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function checkIsAdmin(user: User): Promise<boolean> {
  if (!user.emailVerified) return false;
  if (user.email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createComplaint(
  user: User,
  input: CreateComplaintInput,
): Promise<{ id: string; trackingCode: string }> {
  const id = generateSafeDocId('case');
  const trackingCode = generateTrackingCode();
  const path = `complaints/${id}`;
  const ref = doc(db, 'complaints', id);

  const payload = {
    trackingCode,
    reporterUid: user.uid,
    reporterName: sanitizeText(input.reporterName, FIELD_LIMITS.REPORTER_NAME_MAX),
    reporterEmail: sanitizeText(user.email || '', 180),
    reporterPhone: sanitizeText(input.reporterPhone, FIELD_LIMITS.PHONE_MAX),
    category: input.category,
    urgency: input.urgency,
    subdistrict: sanitizeText(input.subdistrict, FIELD_LIMITS.SUBDISTRICT_MAX),
    villageNo: sanitizeText(input.villageNo, FIELD_LIMITS.VILLAGE_MAX),
    locationDetail: sanitizeText(input.locationDetail, FIELD_LIMITS.LOCATION_MAX),
    subject: sanitizeText(input.subject, FIELD_LIMITS.SUBJECT_MAX),
    description: sanitizeText(input.description, FIELD_LIMITS.DESCRIPTION_MAX),
    status: 'pending' as ComplaintStatus,
    assignedOfficer: '',
    resolutionSummary: '',
    messageCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, payload);
    return { id, trackingCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateComplaintByCitizen(
  complaintId: string,
  input: CreateComplaintInput,
): Promise<void> {
  const path = `complaints/${complaintId}`;
  const ref = doc(db, 'complaints', complaintId);
  try {
    await updateDoc(ref, {
      reporterName: sanitizeText(input.reporterName, FIELD_LIMITS.REPORTER_NAME_MAX),
      reporterPhone: sanitizeText(input.reporterPhone, FIELD_LIMITS.PHONE_MAX),
      category: input.category,
      urgency: input.urgency,
      subdistrict: sanitizeText(input.subdistrict, FIELD_LIMITS.SUBDISTRICT_MAX),
      villageNo: sanitizeText(input.villageNo, FIELD_LIMITS.VILLAGE_MAX),
      locationDetail: sanitizeText(input.locationDetail, FIELD_LIMITS.LOCATION_MAX),
      subject: sanitizeText(input.subject, FIELD_LIMITS.SUBJECT_MAX),
      description: sanitizeText(input.description, FIELD_LIMITS.DESCRIPTION_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function withdrawComplaintByCitizen(complaintId: string): Promise<void> {
  const path = `complaints/${complaintId}`;
  const ref = doc(db, 'complaints', complaintId);
  try {
    await updateDoc(ref, {
      status: 'closed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateComplaintByAdmin(
  complaintId: string,
  patch: AdminComplaintUpdateInput,
): Promise<void> {
  const path = `complaints/${complaintId}`;
  const ref = doc(db, 'complaints', complaintId);
  try {
    await updateDoc(ref, {
      status: patch.status,
      assignedOfficer: sanitizeText(patch.assignedOfficer, FIELD_LIMITS.OFFICER_NAME_MAX),
      resolutionSummary: sanitizeText(patch.resolutionSummary, FIELD_LIMITS.RESOLUTION_MAX),
      urgency: patch.urgency,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function sendComplaintMessage(
  complaint: Complaint,
  user: User,
  senderName: string,
  senderRole: SenderRole,
  rawBody: string,
  nextAdminStatus?: ComplaintStatus,
): Promise<void> {
  const body = sanitizeText(rawBody, FIELD_LIMITS.MESSAGE_MAX);
  if (body.length < FIELD_LIMITS.MESSAGE_MIN) return;

  const messageId = generateSafeDocId('msg');
  const path = `complaints/${complaint.id}/messages/${messageId}`;
  const complaintRef = doc(db, 'complaints', complaint.id);
  const messageRef = doc(db, 'complaints', complaint.id, 'messages', messageId);

  const batch = writeBatch(db);
  batch.set(messageRef, {
    complaintId: complaint.id,
    senderUid: user.uid,
    senderName: sanitizeText(senderName, FIELD_LIMITS.DISPLAY_NAME_MAX),
    senderRole,
    body,
    createdAt: serverTimestamp(),
  });

  if (senderRole === 'admin' && nextAdminStatus && nextAdminStatus !== complaint.status) {
    batch.update(complaintRef, {
      status: nextAdminStatus,
      messageCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.update(complaintRef, {
      messageCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listAdminOfficers(): Promise<AdminOfficer[]> {
  const path = 'admins';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AdminOfficer);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminOfficer(input: {
  uid: string;
  email: string;
  officerName: string;
  department: string;
}): Promise<void> {
  const cleanUid = sanitizeText(input.uid, 128);
  const path = `admins/${cleanUid}`;
  const ref = doc(db, 'admins', cleanUid);
  try {
    await setDoc(ref, {
      uid: cleanUid,
      email: sanitizeText(input.email, 180),
      officerName: sanitizeText(input.officerName, FIELD_LIMITS.OFFICER_NAME_MAX),
      department: sanitizeText(input.department, FIELD_LIMITS.DEPARTMENT_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminOfficer(adminUid: string): Promise<void> {
  const path = `admins/${adminUid}`;
  try {
    await deleteDoc(doc(db, 'admins', adminUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
