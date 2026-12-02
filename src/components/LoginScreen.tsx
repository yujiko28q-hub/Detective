import React, { useEffect, useRef, useState } from 'react';
import { Search, ShieldCheck, Mail, UserCheck, Sparkles, ArrowRight, X } from 'lucide-react';
import type { UserProfile } from '../types/game';

interface LoginScreenProps {
  onLogin: (user: UserProfile) => void;
  onOpenContactAdmin: () => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: { theme?: string; size?: string; width?: number; text?: string }
          ) => void;
        };
      };
    };
  }
}

function decodeJwtPayload(token: string): Record<string, string> | null {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'DT';
}

const GoogleLogo = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLogin,
  onOpenContactAdmin,
}) => {
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const [gisReady, setGisReady] = useState(false);

  // Fallback Google Sign-In Modal when VITE_GOOGLE_CLIENT_ID is not configured
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customEmail, setCustomEmail] = useState('');

  useEffect(() => {
    if (!googleClientId || !window.google?.accounts?.id || !googleBtnRef.current) {
      return;
    }

    try {
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: (res) => {
          const payload = decodeJwtPayload(res.credential);
          if (payload) {
            const name = payload.name || payload.email || 'Detective';
            onLogin({
              name,
              email: payload.email || '',
              picture: payload.picture,
              initials: getInitials(name),
              isGoogleAuth: true,
            });
          }
        },
      });
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'filled_black',
        size: 'large',
        width: 340,
        text: 'signin_with',
      });
      setGisReady(true);
    } catch {
      setGisReady(false);
    }
  }, [googleClientId, onLogin]);

  const handleQuickGoogleAccount = (name: string, email: string) => {
    onLogin({
      name,
      email,
      initials: getInitials(name),
      isGoogleAuth: true,
    });
  };

  const handleCustomGoogleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const email = customEmail.trim();
    const name = customName.trim() || email.split('@')[0] || 'นักสืบ Google';
    if (!email) return;
    handleQuickGoogleAccount(name, email);
  };

  const handleGuestLogin = () => {
    onLogin({
      name: 'นักสืบรับเชิญ (Guest)',
      email: 'guest@detective-ai.local',
      initials: 'GS',
      isGoogleAuth: false,
    });
  };

  return (
    <div className="min-h-screen bg-[#080a0f] text-slate-100 flex flex-col relative overflow-hidden">
      {/* Subtle Background Glow */}
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[620px] h-[620px] rounded-full bg-amber-500/10 blur-[120px]" />

      {/* Top Bar */}
      <header className="border-b border-slate-800/80 bg-[#0b0e15]/80 backdrop-blur relative z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center amber-glow">
              <Search className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-100">
                DETECTIVE <span className="text-amber-400">AI</span>
              </h1>
              <p className="text-[11px] text-slate-400 font-mono">
                AGENT ACCESS PORTAL
              </p>
            </div>
          </div>

          <button
            onClick={onOpenContactAdmin}
            className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5 text-cyan-400" />
            ติดต่อแอดมิน
          </button>
        </div>
      </header>

      {/* Main Login Card */}
      <main className="flex-1 flex items-center justify-center p-4 relative z-10">
        <div className="max-w-md w-full bg-[#11151f] border border-slate-800 rounded-2xl p-7 shadow-2xl space-y-6">
          <div className="text-center space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              ยืนยันตัวตนนักสืบก่อนเข้าปฏิบัติหน้าที่
            </div>
            <h2 className="text-2xl font-extrabold text-slate-100">
              เข้าสู่ระบบ Detective AI
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              “คุณไม่ได้ถาม AI เพื่อหาคำตอบ แต่คุณต้องใช้ AI เพื่อไขคดีด้วยตัวเอง”
            </p>
          </div>

          {/* Real Google GIS Button Container (if VITE_GOOGLE_CLIENT_ID is set) */}
          {googleClientId && (
            <div className="flex justify-center">
              <div ref={googleBtnRef} />
            </div>
          )}

          {/* Primary Google Sign-In Button */}
          {(!googleClientId || !gisReady) && (
            <button
              onClick={() => setShowGoogleModal(true)}
              className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-semibold text-sm flex items-center justify-center gap-3 transition-all shadow-lg cursor-pointer"
            >
              <GoogleLogo />
              <span>เข้าสู่ระบบด้วย Google</span>
            </button>
          )}

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-800" />
            <span className="shrink mx-3 text-[11px] text-slate-500 uppercase font-mono">
              หรือ
            </span>
            <div className="flex-grow border-t border-slate-800" />
          </div>

          {/* Guest Play Button */}
          <button
            onClick={handleGuestLogin}
            className="w-full py-2.5 px-4 rounded-xl bg-[#161b28] hover:bg-[#1c2333] border border-slate-700/80 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <UserCheck className="w-4 h-4 text-amber-400" />
            เข้าเล่นแบบผู้เยี่ยมชม (ไม่ต้องล็อกอิน)
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </button>

          <div className="p-3 rounded-xl bg-[#0b0e15] border border-slate-800/80 flex items-start gap-2.5 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              ข้อมูลความคืบหน้าและบัญชีนักสืบจะถูกบันทึกไว้ในเบราว์เซอร์ของคุณอย่างปลอดภัย
            </span>
          </div>
        </div>
      </main>

      {/* Google Account Sign-In Dialog */}
      {showGoogleModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#161a24] border border-slate-700 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <GoogleLogo />
                <span className="text-sm font-bold text-slate-100">
                  ลงชื่อเข้าใช้ด้วย Google
                </span>
              </div>
              <button
                onClick={() => setShowGoogleModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCustomGoogleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  อีเมล Google (Gmail)
                </label>
                <input
                  type="email"
                  required
                  value={customEmail}
                  onChange={(e) => setCustomEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  className="w-full bg-[#0a0c10] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  ชื่อนักสืบที่แสดงในระบบ
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="เช่น นักสืบโคนัน / สมชาย"
                  className="w-full bg-[#0a0c10] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer transition-colors"
              >
                ดำเนินการต่อด้วยบัญชี Google
              </button>
            </form>

            <p className="text-[10px] text-slate-500 leading-relaxed border-t border-slate-800 pt-3">
              * สำหรับผู้ดูแลระบบ: หากต้องการเปิดใช้ Google OAuth 2.0 จริง ให้ตั้งค่า{' '}
              <code className="text-amber-300">VITE_GOOGLE_CLIENT_ID</code> ใน Environment Variables
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
