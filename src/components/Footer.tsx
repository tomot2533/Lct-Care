import { useAuth } from '../context/AuthContext';
import type { AppView } from '../types/lntCare';

interface FooterProps {
  onNavigate: (view: AppView) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { isAdmin } = useAuth();

  const handleClick = (view: AppView) => {
    onNavigate(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-[#E5E2DA] bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-base font-bold text-[#1B365D]">LNT Care</p>
            <p className="text-xs text-[#57534E] mt-1">
              ระบบรับเรื่องร้องเรียนและช่วยเหลือประชาชน ที่ทำการปกครองอำเภอเลิงนกทา จังหวัดยโสธร
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#57534E]">
            <button
              type="button"
              onClick={() => handleClick('home')}
              className="hover:text-[#1C1917] cursor-pointer"
            >
              หน้าหลัก
            </button>
            <button
              type="button"
              onClick={() => handleClick('submit')}
              className="hover:text-[#1C1917] cursor-pointer"
            >
              แจ้งเรื่องร้องเรียน
            </button>
            <button
              type="button"
              onClick={() => handleClick('my-cases')}
              className="hover:text-[#1C1917] cursor-pointer"
            >
              ติดตามเรื่อง
            </button>
            <button
              type="button"
              onClick={() => handleClick('help')}
              className="hover:text-[#1C1917] cursor-pointer"
            >
              ศูนย์ช่วยเหลือ
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => handleClick('admin')}
                className="text-[#1B365D] font-medium hover:underline cursor-pointer"
              >
                ระบบเจ้าหน้าที่
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-[#F0EDE6] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#78716C]">
          <span>ที่ว่าการอำเภอเลิงนกทา ตำบลสวาท อำเภอเลิงนกทา จังหวัดยโสธร 35120</span>
          <span className="font-mono-tabular">สายด่วนศูนย์ดำรงธรรม 1567</span>
        </div>
      </div>
    </footer>
  );
}
