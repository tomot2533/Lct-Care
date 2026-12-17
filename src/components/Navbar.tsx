import { useState } from 'react';
import { LogIn, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppView } from '../types/lntCare';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
}

export function Navbar({ currentView, onNavigate }: NavbarProps) {
  const { user, profile, isAdmin, authReady, signingIn, signInWithGoogle, signOutUser } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { id: AppView; label: string }[] = [
    { id: 'home', label: 'หน้าหลัก' },
    { id: 'submit', label: 'แจ้งเรื่อง' },
    { id: 'my-cases', label: 'ติดตามเรื่อง' },
    { id: 'help', label: 'ศูนย์ช่วยเหลือ' },
    ...(isAdmin ? [{ id: 'admin' as AppView, label: 'เจ้าหน้าที่' }] : []),
  ];

  const handleNavClick = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E5E2DA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="font-display text-xl font-bold tracking-tight text-[#1B365D] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B365D]"
        >
          LNT Care
        </button>

        {/* Zone 2: 4-5 concise single-line navigation links */}
        <nav aria-label="เมนูหลัก" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const active = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B365D] ${
                  active
                    ? 'text-[#1B365D] border-[#1B365D]'
                    : 'text-[#57534E] border-transparent hover:text-[#1C1917] hover:border-[#D6D3CB]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {!authReady ? (
            <span className="text-xs text-[#78716C] whitespace-nowrap shrink-0">
              กำลังตรวจสอบ...
            </span>
          ) : user ? (
            <button
              type="button"
              onClick={() => void signOutUser()}
              title={profile?.displayName || user.email || 'ออกจากระบบ'}
              className="hidden md:inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#1C1917] bg-white border border-[#D6D3CB] rounded-lg hover:bg-[#F3F1EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D]"
            >
              <span className="max-w-[140px] truncate">
                {profile?.displayName || user.displayName || 'บัญชีของฉัน'}
              </span>
              <LogOut className="w-4 h-4 text-[#57534E]" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={signingIn}
              className="hidden md:inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D]"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              {signingIn ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#1C1917] hover:bg-[#F3F1EC] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E5E2DA] bg-white px-4 py-4 space-y-2">
          {navItems.map((item) => {
            const active = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1B365D] text-white'
                    : 'text-[#1C1917] hover:bg-[#F3F1EC]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[#E5E2DA]">
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void signOutUser();
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium text-[#1C1917] bg-[#F3F1EC] rounded-lg cursor-pointer"
              >
                <span className="truncate">
                  ออกจากระบบ ({profile?.displayName || user.email})
                </span>
                <LogOut className="w-4 h-4 shrink-0 text-[#57534E]" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                disabled={signingIn}
                onClick={() => {
                  setMobileOpen(false);
                  void signInWithGoogle();
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1B365D] rounded-lg hover:bg-[#142947] disabled:opacity-60 cursor-pointer"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                {signingIn ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วยบัญชี Google'}
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
