import { ArrowRight, ChevronRight, Phone, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  COMPLAINT_CATEGORIES,
  DISTRICT_IMAGES,
  LOENG_NOK_THA_SUBDISTRICTS,
  type AppView,
  type ComplaintCategory,
} from '../types/lntCare';
import { ResilientImage } from './ResilientImage';

interface HomeViewProps {
  onNavigate: (view: AppView) => void;
  onSelectCategory: (category: ComplaintCategory) => void;
}

const PROCESS_STEPS = [
  {
    index: '01.',
    title: 'เข้าสู่ระบบและแจ้งเรื่อง',
    detail: 'ยืนยันตัวตนด้วยบัญชี Google กรอกรายละเอียดปัญหา พิกัดตำบลและหมู่บ้าน พร้อมหมายเลขติดต่อกลับ',
  },
  {
    index: '02.',
    title: 'รับเรื่องและออกรหัสติดตาม',
    detail: 'ระบบออกรหัสติดตามกรณีทันที (รูปแบบ LNT-2569-XXXXX) เพื่อใช้อ้างอิงและตรวจสอบความคืบหน้าได้ตลอดเวลา',
  },
  {
    index: '03.',
    title: 'เจ้าหน้าที่ตรวจสอบและสอบถาม',
    detail: 'เจ้าหน้าที่ศูนย์ดำรงธรรมอำเภอเลิงนกทาประสานหน่วยงานพื้นที่ และตอบคำถามหรือขอข้อมูลเพิ่มเติมผ่านระบบสนทนา',
  },
  {
    index: '04.',
    title: 'แจ้งผลการดำเนินการช่วยเหลือ',
    detail: 'เมื่อแก้ไขหรือให้คำแนะนำเรียบร้อย เจ้าหน้าที่จะบันทึกสรุปผลการดำเนินการอย่างเป็นทางการให้ผู้แจ้งรับทราบ',
  },
];

export function HomeView({ onNavigate, onSelectCategory }: HomeViewProps) {
  const { user, isAdmin } = useAuth();

  return (
    <div className="pb-20">
      {/* Institutional Hero Section — Balanced 2-Column Editorial Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 lg:pt-14 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-sm font-medium text-[#9A6B2F] mb-3">
                ที่ทำการปกครองอำเภอเลิงนกทา · จังหวัดยโสธร
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-semibold tracking-tight text-[#1C1917] leading-[1.2] text-balance mb-5">
                ศูนย์รับเรื่องร้องเรียนและช่วยเหลือประชาชน อำเภอเลิงนกทา
              </h1>
              <p className="text-base text-[#57534E] leading-relaxed max-w-xl mb-8">
                ช่องทางดิจิทัลสำหรับประชาชนในพื้นที่ 10 ตำบลของอำเภอเลิงนกทา ในการแจ้งปัญหาความเดือดร้อน
                สอบถามข้อมูลราชการ ติดตามสถานะการแก้ไข และสื่อสารโดยตรงกับเจ้าหน้าที่ศูนย์ดำรงธรรมอำเภอ
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('submit')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D]"
                >
                  แจ้งเรื่องร้องเรียน / ขอความช่วยเหลือ
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('my-cases')}
                  className="inline-flex items-center gap-1.5 px-5 py-3 text-sm font-medium text-[#1C1917] bg-white border border-[#D6D3CB] rounded-lg hover:bg-[#F3F1EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  ติดตามเรื่องของฉัน
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-medium text-[#1B365D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    เข้าสู่ระบบเจ้าหน้าที่
                  </button>
                )}
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-[#E5E2DA] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#57534E]">
              <span>เวลาทำการ จันทร์–ศุกร์ 08.30–16.30 น.</span>
              <span aria-hidden="true">·</span>
              <span>แจ้งเรื่องออนไลน์ได้ตลอด 24 ชั่วโมง</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-[#1C1917]">สายด่วนศูนย์ดำรงธรรม 1567</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] sm:min-h-[360px] rounded-xl overflow-hidden border border-[#E5E2DA] bg-[#EFECE5]">
              <ResilientImage
                src={DISTRICT_IMAGES.hero}
                alt="อาคารที่ทำการปกครองอำเภอเลิงนกทา จังหวัดยโสธร ในบรรยากาศยามเช้า"
                fallbackTitle="ที่ทำการปกครองอำเภอเลิงนกทา จังหวัดยโสธร"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-Width Operational Summary Strip Below Hero Split */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border-y border-[#E5E2DA] bg-white">
          <div className="p-5 sm:p-6 border-b lg:border-b-0 border-r border-[#E5E2DA]">
            <p className="text-xs text-[#78716C] mb-1">พื้นที่ให้บริการ</p>
            <p className="font-display text-2xl font-semibold text-[#1C1917] tabular-nums">10 ตำบล</p>
            <p className="text-xs text-[#57534E] mt-1">ครอบคลุมทุกหมู่บ้านใน อ.เลิงนกทา</p>
          </div>
          <div className="p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-[#E5E2DA]">
            <p className="text-xs text-[#78716C] mb-1">การคุ้มครองข้อมูล</p>
            <p className="font-display text-2xl font-semibold text-[#1C1917]">เป็นความลับ</p>
            <p className="text-xs text-[#57534E] mt-1">เข้าถึงได้เฉพาะผู้แจ้งและเจ้าหน้าที่</p>
          </div>
          <div className="p-5 sm:p-6 border-r border-[#E5E2DA]">
            <p className="text-xs text-[#78716C] mb-1">ระยะเวลาตอบรับเบื้องต้น</p>
            <p className="font-display text-2xl font-semibold text-[#1C1917] tabular-nums">1–2 วันทำการ</p>
            <p className="text-xs text-[#57534E] mt-1">กรณีเร่งด่วนประสานงานทันที</p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="text-xs text-[#78716C] mb-1">ช่องทางสื่อสาร</p>
            <p className="font-display text-2xl font-semibold text-[#1C1917]">ตอบกลับตรง</p>
            <p className="text-xs text-[#57534E] mt-1">สนทนาและส่งข้อมูลเพิ่มกับเจ้าหน้าที่ได้</p>
          </div>
        </div>
      </section>

      {/* Section 2: Complaint & Assistance Service Directory */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-sm text-[#9A6B2F] font-medium mb-1">ประเภทเรื่องที่เปิดรับ</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917]">
              เลือกหมวดหมู่เพื่อแจ้งเรื่องหรือขอคำปรึกษา
            </h2>
          </div>
          <p className="text-sm text-[#57534E] max-w-md">
            คลิกที่หมวดหมู่ที่ตรงกับความเดือดร้อนของท่านเพื่อเปิดแบบฟอร์มรับเรื่องพร้อมระบุกลุ่มงานรับผิดชอบโดยอัตโนมัติ
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#E5E2DA] bg-white">
          {COMPLAINT_CATEGORIES.map((category, idx) => (
            <button
              key={category.id}
              type="button"
              onClick={() => onSelectCategory(category.id)}
              className="group text-left p-6 sm:p-7 border-r border-b border-[#E5E2DA] hover:bg-[#FAF9F6] transition-colors flex flex-col justify-between cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1B365D]"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-[#78716C] mb-3">
                  <span className="font-mono-tabular">0{idx + 1}</span>
                  <span>{category.division}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-[#1C1917] group-hover:text-[#1B365D] transition-colors mb-2">
                  {category.label}
                </h3>
                <p className="text-sm text-[#57534E] leading-relaxed">
                  {category.description}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#F0EDE6] flex items-center justify-between text-sm font-medium text-[#1B365D]">
                <span>แจ้งเรื่องในหมวดนี้</span>
                <ChevronRight
                  className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section 3: How LNT Care Works + Editorial Documentary Visuals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-sm text-[#9A6B2F] font-medium mb-1">ขั้นตอนการดำเนินงาน</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1917] text-balance mb-3">
                โปร่งใส ตรวจสอบได้ ดูแลใกล้ชิดทุกขั้นตอน
              </h2>
              <p className="text-sm text-[#57534E] leading-relaxed">
                ทุกคำร้องที่ส่งผ่าน LNT Care จะถูกส่งตรงเข้าสู่ระบบงานเจ้าหน้าที่ศูนย์ดำรงธรรมอำเภอเลิงนกทา
                เพื่อให้คำปรึกษา ตอบข้อซักถาม และประสานการแก้ไขร่วมกับกำนัน ผู้ใหญ่บ้าน และองค์กรปกครองส่วนท้องถิ่น
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-5">
              <figure>
                <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E5E2DA] bg-[#EFECE5]">
                  <ResilientImage
                    src={DISTRICT_IMAGES.service}
                    alt="เจ้าหน้าที่ศูนย์ดำรงธรรมอำเภอให้คำปรึกษาและรับฟังปัญหาประชาชน"
                    fallbackTitle="จุดบริการศูนย์ดำรงธรรมอำเภอเลิงนกทา"
                    className="w-full h-full object-cover"
                  />
                </div>
                <figcaption className="mt-2 text-xs text-[#78716C]">
                  จุดบริการรับฟังปัญหาและให้คำปรึกษาประชาชน ศูนย์ดำรงธรรมอำเภอเลิงนกทา
                </figcaption>
              </figure>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E5E2DA] rounded-xl divide-y divide-[#E5E2DA]">
            {PROCESS_STEPS.map((step) => (
              <div key={step.index} className="p-6 sm:p-7 flex gap-5">
                <span className="font-mono-tabular text-base font-semibold text-[#9A6B2F] shrink-0 pt-0.5">
                  {step.index}
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#1C1917] mb-1.5">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#57534E] leading-relaxed">{step.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Loeng Nok Tha Community Coverage & Direct Contact */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-[#E5E2DA] rounded-xl overflow-hidden">
          <div className="lg:col-span-5 min-h-[240px]">
            <ResilientImage
              src={DISTRICT_IMAGES.community}
              alt="ภูมิทัศน์ชนบทและพื้นที่เกษตรกรรมอำเภอเลิงนกทา จังหวัดยโสธร"
              fallbackTitle="พื้นที่บริการ 10 ตำบล อำเภอเลิงนกทา"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
            <div>
              <p className="text-sm text-[#9A6B2F] font-medium mb-1">
                ครอบคลุมพื้นที่บริการ 10 ตำบล
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#1C1917] mb-3">
                พร้อมรับฟังทุกพื้นที่ในอำเภอเลิงนกทา
              </h2>
              <p className="text-sm text-[#57534E] leading-relaxed mb-6">
                ประชาชนสามารถระบุตำบลและหมู่บ้านที่เกิดปัญหาได้อย่างชัดเจน เพื่อให้เจ้าหน้าที่ฝ่ายปกครอง
                กำนัน และผู้ใหญ่บ้านในพื้นที่เข้าตรวจสอบและช่วยเหลือได้อย่างรวดเร็ว
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-y-2.5 gap-x-4 py-4 border-y border-[#E5E2DA] text-sm text-[#1C1917]">
                {LOENG_NOK_THA_SUBDISTRICTS.map((sub) => (
                  <span key={sub} className="truncate">
                    {sub}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-sm text-[#57534E]">
                <Phone className="w-4 h-4 text-[#1B365D]" aria-hidden="true" />
                <span>ที่ทำการปกครองอำเภอเลิงนกทา ต.สวาท อ.เลิงนกทา จ.ยโสธร 35120</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(user ? 'submit' : 'help')}
                className="text-sm font-medium text-[#1B365D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {user ? 'เริ่มกรอกเรื่องร้องเรียน →' : 'ดูข้อมูลติดต่อและคำถามที่พบบ่อย →'}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
