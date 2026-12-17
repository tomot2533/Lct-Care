import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Copy, LogIn, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { createComplaint, updateUserProfile } from '../services/lntCareService';
import {
  COMPLAINT_CATEGORIES,
  FIELD_LIMITS,
  LOENG_NOK_THA_SUBDISTRICTS,
  URGENCY_META,
  type AppView,
  type ComplaintCategory,
  type ComplaintUrgency,
} from '../types/lntCare';

interface SubmitComplaintViewProps {
  initialCategory: ComplaintCategory;
  onNavigate: (view: AppView) => void;
}

export function SubmitComplaintView({ initialCategory, onNavigate }: SubmitComplaintViewProps) {
  const { user, profile, authReady, signingIn, authError, signInWithGoogle, refreshProfile } =
    useAuth();

  const [reporterName, setReporterName] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>(initialCategory);
  const [urgency, setUrgency] = useState<ComplaintUrgency>('normal');
  const [subdistrict, setSubdistrict] = useState<string>(LOENG_NOK_THA_SUBDISTRICTS[0]);
  const [villageNo, setVillageNo] = useState('');
  const [locationDetail, setLocationDetail] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    id: string;
    trackingCode: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    if (profile) {
      setReporterName((prev) => prev || profile.displayName || '');
      setReporterPhone((prev) => prev || profile.phone || '');
      if (profile.subdistrict && LOENG_NOK_THA_SUBDISTRICTS.includes(profile.subdistrict)) {
        setSubdistrict(profile.subdistrict);
      }
    } else if (user) {
      setReporterName((prev) => prev || user.displayName || '');
    }
  }, [profile, user]);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleResetForm = () => {
    setSubject('');
    setDescription('');
    setVillageNo('');
    setLocationDetail('');
    setUrgency('normal');
    setSubmittedResult(null);
    setFormError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError(null);

    const cleanName = reporterName.trim();
    const cleanPhone = reporterPhone.trim();
    const cleanLocation = locationDetail.trim();
    const cleanSubject = subject.trim();
    const cleanDescription = description.trim();

    if (cleanName.length < FIELD_LIMITS.REPORTER_NAME_MIN) {
      setFormError('กรุณากรอกชื่อ–นามสกุลผู้แจ้งอย่างน้อย 2 ตัวอักษร');
      return;
    }
    if (cleanPhone.length < FIELD_LIMITS.PHONE_MIN || cleanPhone.length > FIELD_LIMITS.PHONE_MAX) {
      setFormError('กรุณากรอกหมายเลขโทรศัพท์ติดต่อกลับให้ครบถ้วน (9–20 ตัวอักษร)');
      return;
    }
    if (cleanLocation.length < FIELD_LIMITS.LOCATION_MIN) {
      setFormError('กรุณาระบุรายละเอียดสถานที่หรือจุดสังเกตที่ต้องการให้ตรวจสอบ');
      return;
    }
    if (cleanSubject.length < FIELD_LIMITS.SUBJECT_MIN) {
      setFormError('กรุณากรอกหัวข้อเรื่องร้องเรียนอย่างน้อย 4 ตัวอักษร');
      return;
    }
    if (cleanDescription.length < FIELD_LIMITS.DESCRIPTION_MIN) {
      setFormError('กรุณาอธิบายรายละเอียดปัญหาหรือสิ่งที่ต้องการให้ช่วยเหลืออย่างน้อย 10 ตัวอักษร');
      return;
    }

    setSubmitting(true);
    try {
      const result = await createComplaint(user, {
        reporterName: cleanName,
        reporterPhone: cleanPhone,
        category,
        urgency,
        subdistrict,
        villageNo: villageNo.trim(),
        locationDetail: cleanLocation,
        subject: cleanSubject,
        description: cleanDescription,
      });

      // Persist contact phone & default subdistrict to user profile for convenience next time
      if (
        profile &&
        (profile.phone !== cleanPhone ||
          profile.subdistrict !== subdistrict ||
          profile.displayName !== cleanName)
      ) {
        try {
          await updateUserProfile(user, {
            displayName: cleanName,
            phone: cleanPhone,
            subdistrict,
          });
          await refreshProfile();
        } catch {
          // Non-blocking profile sync failure
        }
      }

      setSubmittedResult(result);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error(err);
      setFormError('ไม่สามารถบันทึกเรื่องร้องเรียนได้ในขณะนี้ กรุณาตรวจสอบข้อมูลแล้วลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E5E2DA] rounded-xl p-8 animate-pulse space-y-4">
          <div className="h-6 w-48 bg-[#EFECE5] rounded" />
          <div className="h-4 w-96 bg-[#EFECE5] rounded" />
          <div className="h-32 w-full bg-[#EFECE5] rounded" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E5E2DA] rounded-xl p-8 sm:p-10">
          <p className="text-sm text-[#9A6B2F] font-medium mb-2">ยืนยันตัวตนก่อนส่งข้อมูล</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] mb-3">
            เข้าสู่ระบบเพื่อแจ้งเรื่องร้องเรียนและติดตามผล
          </h1>
          <p className="text-sm text-[#57534E] leading-relaxed mb-6 max-w-xl">
            เพื่อให้เจ้าหน้าที่ที่ทำการปกครองอำเภอเลิงนกทาสามารถติดต่อกลับ ตอบคำถาม
            และปกป้องความเป็นส่วนตัวของข้อมูลผู้ร้องเรียน กรุณาเข้าสู่ระบบด้วยบัญชี Google ของท่านก่อนกรอกแบบฟอร์ม
          </p>
          {authError && (
            <p className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3 mb-5">
              {authError}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={signingIn}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              {signingIn ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วยบัญชี Google'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('help')}
              className="px-4 py-3 text-sm font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
            >
              อ่านขั้นตอนการร้องเรียน
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (submittedResult) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E5E2DA] rounded-xl p-8 sm:p-10">
          <div className="w-12 h-12 rounded-full bg-[#DCFCE7] text-[#15803D] flex items-center justify-center mb-5">
            <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="text-sm text-[#15803D] font-medium mb-1">บันทึกข้อมูลเรียบร้อยแล้ว</p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] mb-3">
            ระบบ LNT Care ได้รับเรื่องของท่านแล้ว
          </h1>
          <p className="text-sm text-[#57534E] leading-relaxed mb-6">
            เจ้าหน้าที่ศูนย์ดำรงธรรมอำเภอเลิงนกทาจะตรวจสอบข้อมูลและดำเนินการตามลำดับ
            ท่านสามารถใช้รหัสติดตามด้านล่างเพื่อตรวจสอบความคืบหน้าหรือสนทนากับเจ้าหน้าที่ได้ตลอดเวลา
          </p>

          <div className="bg-[#FAF9F6] border border-[#E5E2DA] rounded-lg p-5 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#78716C] mb-1">รหัสติดตามเรื่องร้องเรียน</p>
              <p className="font-mono-tabular text-2xl font-semibold text-[#1B365D]">
                {submittedResult.trackingCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyCode(submittedResult.trackingCode)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-[#1C1917] bg-white border border-[#D6D3CB] rounded-lg hover:bg-[#F3F1EC] transition-colors cursor-pointer"
            >
              <Copy className="w-4 h-4" aria-hidden="true" />
              {copied ? 'คัดลอกรหัสแล้ว' : 'คัดลอกรหัส'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('my-cases')}
              className="px-6 py-2.5 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] transition-colors cursor-pointer"
            >
              ไปยังหน้าติดตามเรื่องของฉัน
            </button>
            <button
              type="button"
              onClick={handleResetForm}
              className="px-5 py-2.5 text-sm font-medium text-[#1C1917] bg-white border border-[#D6D3CB] rounded-lg hover:bg-[#F3F1EC] transition-colors cursor-pointer"
            >
              แจ้งเรื่องเพิ่มเติม
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-20">
      <div className="mb-8">
        <p className="text-sm text-[#9A6B2F] font-medium mb-1">
          ศูนย์ดำรงธรรม · ที่ทำการปกครองอำเภอเลิงนกทา
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] mb-2">
          ลงข้อมูลเรื่องร้องเรียนและขอความช่วยเหลือ
        </h1>
        <p className="text-sm text-[#57534E]">
          กรุณากรอกข้อมูลตามความเป็นจริงเพื่อให้เจ้าหน้าที่ตรวจสอบข้อเท็จจริงและช่วยเหลือได้อย่างรวดเร็ว
          ข้อมูลส่วนบุคคลของท่านจะถูกเก็บรักษาเป็นความลับ
        </p>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-white border border-[#E5E2DA] rounded-xl divide-y divide-[#E5E2DA]"
      >
        {/* Part 1: Reporter Contact Info */}
        <div className="p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#1C1917]">
              1. ข้อมูลผู้แจ้งเรื่อง
            </h2>
            <p className="text-xs text-[#78716C] mt-0.5">
              บัญชีที่เข้าสู่ระบบ: {user.email}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="reporterName"
                className="block text-sm font-medium text-[#1C1917] mb-1.5"
              >
                ชื่อ–นามสกุลผู้แจ้ง <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="reporterName"
                type="text"
                required
                maxLength={FIELD_LIMITS.REPORTER_NAME_MAX}
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="เช่น นายสมชาย ใจดี"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D6D3CB] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1B365D] focus:ring-2 focus:ring-[#1B365D]/15"
              />
            </div>

            <div>
              <label
                htmlFor="reporterPhone"
                className="block text-sm font-medium text-[#1C1917] mb-1.5"
              >
                หมายเลขโทรศัพท์ติดต่อกลับ <span className="text-[#B91C1C]">*</span>
              </label>
              <input
                id="reporterPhone"
                type="tel"
                required
                maxLength={FIELD_LIMITS.PHONE_MAX}
                value={reporterPhone}
                onChange={(e) => setReporterPhone(e.target.value)}
                placeholder="เช่น 081-234-5678"
                className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border border-[#D6D3CB] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1B365D] focus:ring-2 focus:ring-[#1B365D]/15"
              />
            </div>
          </div>
        </div>

        {/* Part 2: Category, Urgency, and Location */}
        <div className="p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#1C1917]">
            2. ประเภทเรื่องและพื้นที่เกิดเหตุ (อำเภอเลิงนกทา)
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="category"
                className="block text-sm font-medium text-[#1C1917] mb-1.5"
              >
                หมวดหมู่เรื่องร้องเรียน <span className="text-[#B91C1C]">*</span>
              </label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D6D3CB] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1B365D] focus:ring-2 focus:ring-[#1B365D]/15"
              >
                {COMPLAINT_CATEGORIES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-sm font-medium text-[#1C1917] mb-1.5">
                ระดับความเร่งด่วน <span className="text-[#B91C1C]">*</span>
              </span>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F3F1EC] rounded-lg">
                {(['normal', 'urgent', 'emergency'] as ComplaintUrgency[]).map((level) => {
                  const active = urgency === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setUrgency(level)}
                      className={`py-2 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#1C1917] shadow-xs'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      {URGENCY_META[level].label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#78716C] mt-1.5">{URGENCY_META[urgency].description}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="subdistrict"
                className="block text-sm font-medium text-[#1C1917] mb-1.5"
              >
                ตำบล <span className="text-[#B91C1C]">*</span>
              </label>
              <select
                id="subdistrict"
                value={subdistrict}
                onChange={(e) => setSubdistrict(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D6D3CB] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#1B365D] focus:ring-2 focus:ring-[#1B365D]/15"
              >
                {LOENG_NOK_THA_SUBDISTRICTS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="villageNo"
                className="block text-sm font-medium text-[#1C1917] mb-1.5"
              >
                หมู่ที่ / ชื่อหมู่บ้าน
              </label>
              <input
                id="villageNo"
                type="text"
                maxLength={FIELD_LIMITS.VILLAGE_MAX}
                value={villageNo}
                onChange={(e) => setVillageNo(e.target.value)}
                placeholder="เช่น หมู่ 4 บ้านสวาท"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D6D3CB] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1B365D] focus:ring-2 focus:ring-[#1B365D]/15"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="locationDetail"
              className="block text-sm font-medium text-[#1C1917] mb-1.5"
            >
              จุดสังเกต / รายละเอียดสถานที่เกิดเหตุ <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="locationDetail"
              type="text"
              required
              maxLength={FIELD_LIMITS.LOCATION_MAX}
              value={locationDetail}
              onChange={(e) => setLocationDetail(e.target.value)}
              placeholder="เช่น ถนนสายหลักหน้าวัดบ้านสวาท ซอย 3 หรือบริเวณใกล้โรงเรียน"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D6D3CB] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1B365D] focus:ring-2 focus:ring-[#1B365D]/15"
            />
          </div>
        </div>

        {/* Part 3: Complaint Details */}
        <div className="p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#1C1917]">
            3. รายละเอียดเรื่องร้องเรียนหรือสิ่งที่ต้องการให้ช่วยเหลือ
          </h2>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="subject" className="text-sm font-medium text-[#1C1917]">
                หัวข้อเรื่อง <span className="text-[#B91C1C]">*</span>
              </label>
              <span className="text-xs text-[#78716C] tabular-nums">
                {subject.length}/{FIELD_LIMITS.SUBJECT_MAX}
              </span>
            </div>
            <input
              id="subject"
              type="text"
              required
              maxLength={FIELD_LIMITS.SUBJECT_MAX}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="สรุปเรื่องให้กระชับ เช่น ไฟส่องสว่างริมทางชำรุด 4 ต้น ในเขตหมู่ 4"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D6D3CB] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1B365D] focus:ring-2 focus:ring-[#1B365D]/15"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="description" className="text-sm font-medium text-[#1C1917]">
                รายละเอียดเหตุการณ์และสิ่งที่ต้องการให้ดำเนินการ <span className="text-[#B91C1C]">*</span>
              </label>
              <span className="text-xs text-[#78716C] tabular-nums">
                {description.length}/{FIELD_LIMITS.DESCRIPTION_MAX}
              </span>
            </div>
            <textarea
              id="description"
              rows={6}
              required
              maxLength={FIELD_LIMITS.DESCRIPTION_MAX}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="ระบุรายละเอียดเหตุการณ์ ช่วงเวลาที่พบปัญหา ผลกระทบต่อประชาชน และความช่วยเหลือที่ต้องการ..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D6D3CB] rounded-lg text-[#1C1917] placeholder:text-[#A8A29E] leading-relaxed focus:outline-none focus:border-[#1B365D] focus:ring-2 focus:ring-[#1B365D]/15"
            />
          </div>

          {formError && (
            <p
              role="alert"
              className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-3"
            >
              {formError}
            </p>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#78716C]">
              เมื่อส่งเรื่องแล้ว ท่านสามารถติดตามความคืบหน้าและสนทนากับเจ้าหน้าที่ได้ทันที
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              {submitting ? 'กำลังส่งข้อมูล...' : 'ส่งเรื่องร้องเรียน'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
