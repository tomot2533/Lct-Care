import { useEffect, useState, type FormEvent } from 'react';
import { ChevronDown, Clock, MapPin, Phone, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { updateUserProfile } from '../services/lntCareService';
import {
  FIELD_LIMITS,
  LOENG_NOK_THA_SUBDISTRICTS,
  type AppView,
} from '../types/lntCare';

interface HelpGuideViewProps {
  onNavigate: (view: AppView) => void;
}

const FAQS = [
  {
    q: 'สามารถแจ้งเรื่องร้องเรียนประเภทใดผ่านระบบ LNT Care ได้บ้าง?',
    a: 'ครอบคลุมปัญหาสาธารณูปโภค ถนน ไฟฟ้า ประปา ปัญหาทะเบียนราษฎรและบัตรประชาชน เหตุเดือดร้อนรำคาญและความสงบเรียบร้อย การขอรับความช่วยเหลือผู้ประสบภัยและสวัสดิการสังคม รวมถึงการขอไกล่เกลี่ยข้อพิพาทและหนี้นอกระบบผ่านศูนย์ดำรงธรรมอำเภอเลิงนกทา',
  },
  {
    q: 'ข้อมูลชื่อ เบอร์โทรศัพท์ และเรื่องที่แจ้งจะถูกเปิดเผยเป็นสาธารณะหรือไม่?',
    a: 'ไม่เปิดเผยเป็นสาธารณะ ระบบ LNT Care ออกแบบให้คุ้มครองข้อมูลส่วนบุคคลอย่างเข้มงวด ผู้ที่สามารถเข้าถึงรายละเอียดคำร้องได้มีเพียงเจ้าของบัญชีผู้แจ้งเรื่องและเจ้าหน้าที่ที่ทำการปกครองอำเภอเลิงนกทาที่ได้รับมอบหมายเท่านั้น',
  },
  {
    q: 'หลังจากส่งเรื่องแล้ว จะทราบความคืบหน้าหรือสอบถามเจ้าหน้าที่ได้อย่างไร?',
    a: 'ท่านจะได้รับรหัสติดตาม (เช่น LNT-2569-XXXXX) ทันที และสามารถเข้ามาตรวจสอบสถานะการดำเนินการ อ่านสรุปผลการช่วยเหลือ และพิมพ์ข้อความสอบถามพูดคุยกับเจ้าหน้าที่ได้โดยตรงที่หน้า “ติดตามเรื่อง”',
  },
  {
    q: 'หากเป็นเหตุฉุกเฉินร้ายแรงหรืออันตรายต่อชีวิตควรทำอย่างไร?',
    a: 'กรณีเหตุฉุกเฉินเร่งด่วนที่ต้องการความช่วยเหลือทันที เช่น อุบัติเหตุ อัคคีภัย หรือเหตุอาชญากรรม กรุณาโทรศัพท์แจ้งสายด่วน 191 (ตำรวจ), 1669 (การแพทย์ฉุกเฉิน), 199 (ดับเพลิง) หรือ 1567 (สายด่วนศูนย์ดำรงธรรม) โดยตรง',
  },
  {
    q: 'สามารถแก้ไขรายละเอียดหลังจากส่งเรื่องไปแล้วได้หรือไม่?',
    a: 'หากเรื่องยังอยู่ในสถานะ “รอรับเรื่อง” ท่านสามารถกดแก้ไขรายละเอียดหรือยกเลิกเรื่องได้ทันทีที่หน้า “ติดตามเรื่อง” และเมื่อเจ้าหน้าที่รับเรื่องแล้ว ท่านยังสามารถส่งข้อมูลเพิ่มเติมผ่านช่องสนทนาได้ตลอดเวลาจนกว่าเรื่องจะดำเนินการเสร็จสิ้น',
  },
];

export function HelpGuideView({ onNavigate }: HelpGuideViewProps) {
  const { user, profile, refreshProfile } = useAuth();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  // Citizen contact settings
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [subdistrict, setSubdistrict] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhone(profile.phone || '');
      setSubdistrict(profile.subdistrict || '');
    }
  }, [profile]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      await updateUserProfile(user, {
        displayName: displayName.trim() || user.displayName || 'ผู้ใช้งาน LNT Care',
        phone: phone.trim(),
        subdistrict,
      });
      await refreshProfile();
      setSaveMessage('บันทึกข้อมูลการติดต่อเรียบร้อยแล้ว');
    } catch (err) {
      console.error(err);
      setSaveMessage('ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-20">
      <div className="mb-10">
        <p className="text-sm text-[#9A6B2F] font-medium mb-1">คู่มือประชาชนและการติดต่อราชการ</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] mb-2">
          ศูนย์ช่วยเหลือและคำถามที่พบบ่อย
        </h1>
        <p className="text-sm text-[#57534E] max-w-2xl">
          ข้อมูลติดต่อที่ทำการปกครองอำเภอเลิงนกทา จังหวัดยโสธร แนวทางการใช้ระบบ LNT Care
          และหมายเลขสายด่วนสำหรับเหตุฉุกเฉิน
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: FAQs */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E5E2DA] rounded-xl divide-y divide-[#E5E2DA]">
            {FAQS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full text-left px-6 py-5 flex items-center justify-between gap-4 hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                  >
                    <span className="font-display text-base font-medium text-[#1C1917]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#78716C] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm text-[#57534E] leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Citizen Profile Editor if signed in */}
          {user && (
            <form
              onSubmit={(e) => void handleSaveProfile(e)}
              className="bg-white border border-[#E5E2DA] rounded-xl p-6 sm:p-7 space-y-4"
            >
              <div>
                <h2 className="font-display text-lg font-semibold text-[#1C1917]">
                  ข้อมูลการติดต่อส่วนตัวของฉัน
                </h2>
                <p className="text-xs text-[#78716C] mt-0.5">
                  ใช้สำหรับกรอกข้อมูลล่วงหน้าเมื่อแจ้งเรื่องร้องเรียน (บัญชี {user.email})
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="profName" className="block text-xs font-medium text-[#57534E] mb-1">
                    ชื่อ–นามสกุล
                  </label>
                  <input
                    id="profName"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.DISPLAY_NAME_MAX}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D6D3CB] rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="profPhone" className="block text-xs font-medium text-[#57534E] mb-1">
                    เบอร์โทรศัพท์
                  </label>
                  <input
                    id="profPhone"
                    type="tel"
                    maxLength={FIELD_LIMITS.PHONE_MAX}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08X-XXX-XXXX"
                    className="w-full px-3 py-2 text-sm font-mono-tabular border border-[#D6D3CB] rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="profSub" className="block text-xs font-medium text-[#57534E] mb-1">
                    ตำบลที่อยู่อาศัย
                  </label>
                  <select
                    id="profSub"
                    value={subdistrict}
                    onChange={(e) => setSubdistrict(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#D6D3CB] rounded-lg bg-white"
                  >
                    <option value="">ไม่ระบุ</option>
                    {LOENG_NOK_THA_SUBDISTRICTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-[#15803D]">{saveMessage || ''}</span>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] disabled:opacity-60 cursor-pointer"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  {saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูลติดต่อ'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right: Office Info & Emergency Numbers */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 sm:p-7 space-y-5">
            <h2 className="font-display text-lg font-semibold text-[#1C1917]">
              ที่ทำการปกครองอำเภอเลิงนกทา
            </h2>

            <div className="space-y-4 text-sm text-[#57534E]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#1B365D] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium text-[#1C1917]">สถานที่ตั้ง</p>
                  <p className="mt-0.5 leading-relaxed">
                    ศูนย์ดำรงธรรมอำเภอเลิงนกทา ชั้น 1 ที่ว่าการอำเภอเลิงนกทา ตำบลสวาท
                    อำเภอเลิงนกทา จังหวัดยโสธร 35120
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#1B365D] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium text-[#1C1917]">วันและเวลาทำการ</p>
                  <p className="mt-0.5">
                    วันจันทร์–วันศุกร์ เวลา 08.30–16.30 น. (เว้นวันหยุดราชการ)
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#1B365D] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-medium text-[#1C1917]">สายด่วนศูนย์ดำรงธรรม</p>
                  <p className="mt-0.5 font-mono-tabular text-[#1B365D] font-semibold">1567</p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5E2DA]">
              <button
                type="button"
                onClick={() => onNavigate('submit')}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] transition-colors cursor-pointer"
              >
                แจ้งเรื่องร้องเรียนออนไลน์ทันที
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#E5E2DA] rounded-xl p-6 sm:p-7">
            <h2 className="font-display text-base font-semibold text-[#1C1917] mb-4">
              หมายเลขโทรศัพท์ฉุกเฉิน
            </h2>
            <dl className="divide-y divide-[#F0EDE6] text-sm">
              {[
                { label: 'สายด่วนศูนย์ดำรงธรรม กระทรวงมหาดไทย', num: '1567' },
                { label: 'แจ้งเหตุด่วนเหตุร้าย (ตำรวจ)', num: '191' },
                { label: 'เจ็บป่วยฉุกเฉิน / รถพยาบาล', num: '1669' },
                { label: 'แจ้งเหตุเพลิงไหม้ / ดับเพลิง', num: '199' },
                { label: 'สายด่วนนิรภัย ปภ. (สาธารณภัย)', num: '1784' },
              ].map((item) => (
                <div key={item.num} className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#57534E]">{item.label}</dt>
                  <dd className="font-mono-tabular font-semibold text-[#1C1917] shrink-0">
                    {item.num}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
