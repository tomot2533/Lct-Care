import type { Timestamp } from 'firebase/firestore';

export type ComplaintCategory =
  | 'infrastructure'
  | 'registration'
  | 'public_order'
  | 'welfare'
  | 'land_dispute'
  | 'other';

export type ComplaintUrgency = 'normal' | 'urgent' | 'emergency';

export type ComplaintStatus =
  | 'pending'
  | 'in_progress'
  | 'awaiting_info'
  | 'resolved'
  | 'closed';

export type SenderRole = 'citizen' | 'admin';

export type AppView = 'home' | 'submit' | 'my-cases' | 'help' | 'admin';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  subdistrict: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AdminOfficer {
  uid: string;
  email: string;
  officerName: string;
  department: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Complaint {
  id: string;
  trackingCode: string;
  reporterUid: string;
  reporterName: string;
  reporterEmail: string;
  reporterPhone: string;
  category: ComplaintCategory;
  urgency: ComplaintUrgency;
  subdistrict: string;
  villageNo: string;
  locationDetail: string;
  subject: string;
  description: string;
  status: ComplaintStatus;
  assignedOfficer: string;
  resolutionSummary: string;
  messageCount: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ComplaintMessage {
  id: string;
  complaintId: string;
  senderUid: string;
  senderName: string;
  senderRole: SenderRole;
  body: string;
  createdAt?: Timestamp | null;
}

export interface CreateComplaintInput {
  reporterName: string;
  reporterPhone: string;
  category: ComplaintCategory;
  urgency: ComplaintUrgency;
  subdistrict: string;
  villageNo: string;
  locationDetail: string;
  subject: string;
  description: string;
}

export interface AdminComplaintUpdateInput {
  status: ComplaintStatus;
  assignedOfficer: string;
  resolutionSummary: string;
  urgency: ComplaintUrgency;
}

// Validation limits synchronized verbatim with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 120,
  REPORTER_NAME_MIN: 2,
  REPORTER_NAME_MAX: 120,
  PHONE_MIN: 9,
  PHONE_MAX: 20,
  SUBDISTRICT_MIN: 2,
  SUBDISTRICT_MAX: 60,
  VILLAGE_MAX: 60,
  LOCATION_MIN: 2,
  LOCATION_MAX: 300,
  SUBJECT_MIN: 4,
  SUBJECT_MAX: 160,
  DESCRIPTION_MIN: 10,
  DESCRIPTION_MAX: 3000,
  OFFICER_NAME_MIN: 2,
  OFFICER_NAME_MAX: 120,
  DEPARTMENT_MIN: 2,
  DEPARTMENT_MAX: 120,
  RESOLUTION_MAX: 2000,
  MESSAGE_MIN: 1,
  MESSAGE_MAX: 2000,
  TRACKING_CODE_PATTERN: /^LNT-[0-9]{4}-[A-Z0-9]{4,8}$/,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
} as const;

// Bootstrapped primary admin email (matches firestore.rules)
export const BOOTSTRAPPED_ADMIN_EMAIL = 'toomk1990@gmail.com';

// Actual 10 subdistricts (ตำบล) of Loeng Nok Tha District, Yasothon Province
export const LOENG_NOK_THA_SUBDISTRICTS: readonly string[] = [
  'ตำบลสวาท',
  'ตำบลห้องแซง',
  'ตำบลสามัคคี',
  'ตำบลกุดเชียงหมี',
  'ตำบลบุ่งค้า',
  'ตำบลสร้างมิ่ง',
  'ตำบลโคกสำราญ',
  'ตำบลกุดแห่',
  'ตำบลศรีแก้ว',
  'ตำบลสามแยก',
] as const;

export interface CategoryMeta {
  id: ComplaintCategory;
  label: string;
  shortLabel: string;
  description: string;
  division: string;
}

export const COMPLAINT_CATEGORIES: readonly CategoryMeta[] = [
  {
    id: 'infrastructure',
    label: 'สาธารณูปโภค ถนน และไฟฟ้า',
    shortLabel: 'สาธารณูปโภค',
    description: 'ถนนชำรุด ไฟส่องสว่างดับ น้ำประปาไม่ไหล ระบบระบายน้ำ และโครงสร้างพื้นฐานชุมชน',
    division: 'กลุ่มงานบริหารงานปกครอง / ประสานงาน อปท.',
  },
  {
    id: 'registration',
    label: 'ทะเบียนราษฎรและบัตรประชาชน',
    shortLabel: 'ทะเบียนราษฎร',
    description: 'สอบถามปัญหาเอกสารการทะเบียน การทำบัตรประจำตัวประชาชน การแจ้งย้าย หรือข้อขัดข้องบริการ',
    division: 'สำนักทะเบียนอำเภอเลิงนกทา',
  },
  {
    id: 'public_order',
    label: 'ความสงบเรียบร้อยและเหตุเดือดร้อน',
    shortLabel: 'ความสงบเรียบร้อย',
    description: 'เหตุเดือดร้อนรำคาญ เสียงดัง เบาะแสยาเสพติด ความปลอดภัยในหมู่บ้านและพื้นที่สาธารณะ',
    division: 'ฝ่ายความมั่นคง อำเภอเลิงนกทา',
  },
  {
    id: 'welfare',
    label: 'สวัสดิการและช่วยเหลือผู้ประสบภัย',
    shortLabel: 'สวัสดิการ/ภัยพิบัติ',
    description: 'ขอรับความช่วยเหลือผู้ยากไร้ ผู้เปราะบาง ภัยแล้ง อุทกภัย วาตภัย และประสานงานด้านสังคม',
    division: 'กลุ่มงานศูนย์ดำรงธรรมและบรรเทาสาธารณภัย',
  },
  {
    id: 'land_dispute',
    label: 'ไกล่เกลี่ยข้อพิพาท ที่ดิน และหนี้สิน',
    shortLabel: 'ไกล่เกลี่ยข้อพิพาท',
    description: 'ขอรับการไกล่เกลี่ยข้อพิพาทในชุมชน ปัญหาแนวเขตที่ดิน และคำปรึกษาปัญหาหนี้นอกระบบ',
    division: 'ศูนย์ดำรงธรรมอำเภอเลิงนกทา',
  },
  {
    id: 'other',
    label: 'ข้อเสนอแนะและเรื่องร้องเรียนอื่น ๆ',
    shortLabel: 'เรื่องอื่น ๆ',
    description: 'ข้อเสนอแนะเพื่อพัฒนาการบริการภาครัฐ สอบถามข้อมูลราชการ หรือแจ้งปัญหาทั่วไปในพื้นที่',
    division: 'ที่ทำการปกครองอำเภอเลิงนกทา',
  },
] as const;

export const STATUS_META: Record<
  ComplaintStatus,
  { label: string; textClass: string; subtleBgClass: string; description: string }
> = {
  pending: {
    label: 'รอรับเรื่อง',
    textClass: 'text-[#B45309]',
    subtleBgClass: 'bg-[#FEF3C7]/60',
    description: 'ระบบได้รับข้อมูลแล้ว อยู่ระหว่างเจ้าหน้าที่ตรวจสอบและลงทะเบียนรับเรื่อง',
  },
  in_progress: {
    label: 'กำลังดำเนินการ',
    textClass: 'text-[#1D4ED8]',
    subtleBgClass: 'bg-[#DBEAFE]/60',
    description: 'เจ้าหน้าที่รับเรื่องและอยู่ระหว่างตรวจสอบข้อเท็จจริงหรือประสานหน่วยงานที่เกี่ยวข้อง',
  },
  awaiting_info: {
    label: 'ขอข้อมูลเพิ่มเติม',
    textClass: 'text-[#C2410C]',
    subtleBgClass: 'bg-[#FFEDD5]/70',
    description: 'เจ้าหน้าที่มีคำถามหรือขอรายละเอียดเพิ่มเติม กรุณาตอบกลับในช่องสนทนา',
  },
  resolved: {
    label: 'ดำเนินการเสร็จสิ้น',
    textClass: 'text-[#15803D]',
    subtleBgClass: 'bg-[#DCFCE7]/60',
    description: 'เจ้าหน้าที่ดำเนินการแก้ไขหรือให้คำแนะนำช่วยเหลือเรียบร้อยแล้ว',
  },
  closed: {
    label: 'ปิดเรื่อง',
    textClass: 'text-[#57534E]',
    subtleBgClass: 'bg-[#F3F1EC]',
    description: 'เรื่องนี้ถูกปิดการดำเนินการหรือผู้แจ้งขอยกเลิกเรื่องแล้ว',
  },
};

export const URGENCY_META: Record<
  ComplaintUrgency,
  { label: string; textClass: string; description: string }
> = {
  normal: {
    label: 'ปกติ',
    textClass: 'text-[#57534E]',
    description: 'ดำเนินการตามลำดับภายใน 3–5 วันทำการ',
  },
  urgent: {
    label: 'เร่งด่วน',
    textClass: 'text-[#B45309]',
    description: 'ส่งผลกระทบต่อชีวิตประจำวัน ควรตรวจสอบภายใน 24–48 ชั่วโมง',
  },
  emergency: {
    label: 'ฉุกเฉิน',
    textClass: 'text-[#B91C1C]',
    description: 'กระทบความปลอดภัยหรือภัยพิบัติเร่งด่วน (หากอันตรายถึงชีวิตกรุณาโทร 191 / 1669)',
  },
};

export const ADMIN_QUICK_REPLIES: readonly { label: string; body: string; suggestedStatus?: ComplaintStatus }[] = [
  {
    label: 'ยืนยันรับเรื่องและประสานหน่วยงาน',
    body: 'ศูนย์ดำรงธรรมอำเภอเลิงนกทาได้รับเรื่องของท่านเรียบร้อยแล้ว ขณะนี้อยู่ระหว่างประสานงานเจ้าหน้าที่ฝ่ายที่เกี่ยวข้องและองค์กรปกครองส่วนท้องถิ่นในพื้นที่เพื่อเข้าตรวจสอบข้อเท็จจริง หากมีความคืบหน้าจะแจ้งให้ทราบผ่านระบบ LNT Care ครับ',
    suggestedStatus: 'in_progress',
  },
  {
    label: 'ขอข้อมูลพิกัดหรือรายละเอียดเพิ่มเติม',
    body: 'เพื่อให้เจ้าหน้าที่สามารถเข้าตรวจสอบพื้นที่และให้ความช่วยเหลือได้อย่างถูกต้อง รบกวนท่านแจ้งจุดสังเกตใกล้เคียง ช่วงเวลาที่เกิดเหตุ หรือรายละเอียดเพิ่มเติมในช่องสนทนานี้ด้วยครับ',
    suggestedStatus: 'awaiting_info',
  },
  {
    label: 'นัดหมายเข้าพบที่ศูนย์ดำรงธรรมอำเภอ',
    body: 'เจ้าหน้าที่ได้พิจารณาเรื่องของท่านแล้ว เห็นควรเชิญท่านเข้าให้ข้อมูลเพิ่มเติมพร้อมเอกสารที่เกี่ยวข้อง ณ ศูนย์ดำรงธรรมอำเภอเลิงนกทา ชั้น 1 ในวันและเวลาราชการ (จันทร์–ศุกร์ 08.30–16.30 น.) หรือแจ้งช่วงเวลาที่สะดวกผ่านช่องทางนี้ครับ',
    suggestedStatus: 'awaiting_info',
  },
  {
    label: 'แจ้งผลการดำเนินการเสร็จสิ้น',
    body: 'เจ้าหน้าที่และหน่วยงานที่เกี่ยวข้องได้ดำเนินการตรวจสอบและแก้ไขปัญหาตามคำร้องของท่านเรียบร้อยแล้ว ท่านสามารถตรวจสอบรายละเอียดได้ในหัวข้อสรุปผลการดำเนินการ หากยังมีข้อสงสัยเพิ่มเติมสามารถติดต่อที่ทำการปกครองอำเภอเลิงนกทาได้ในวันและเวลาราชการครับ',
    suggestedStatus: 'resolved',
  },
];

export const DISTRICT_IMAGES = {
  hero: '/src/assets/images/hero_loeng_nok_tha_1797498754175.jpg',
  service: '/src/assets/images/service_damrongdhama_1797498755863.jpg',
  community: '/src/assets/images/community_loeng_nok_tha_1797498756333.jpg',
} as const;

export function getCategoryLabel(category: ComplaintCategory): string {
  return COMPLAINT_CATEGORIES.find((c) => c.id === category)?.label ?? 'เรื่องอื่น ๆ';
}

export function getCategoryShortLabel(category: ComplaintCategory): string {
  return COMPLAINT_CATEGORIES.find((c) => c.id === category)?.shortLabel ?? 'อื่น ๆ';
}

export function formatThaiDateTime(ts?: Timestamp | null): string {
  if (!ts) return 'เมื่อสักครู่';
  try {
    const date = ts.toDate();
    return new Intl.DateTimeFormat('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return 'เมื่อสักครู่';
  }
}

export function formatThaiDate(ts?: Timestamp | null): string {
  if (!ts) return 'วันนี้';
  try {
    const date = ts.toDate();
    return new Intl.DateTimeFormat('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date);
  } catch {
    return 'วันนี้';
  }
}
