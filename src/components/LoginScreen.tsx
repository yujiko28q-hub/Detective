import React, { useState } from 'react';
import {
  Search,
  ShieldCheck,
  Mail,
  UserCheck,
  Sparkles,
  ArrowRight,
  X,
  KeyRound,
  ExternalLink,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import type { UserProfile } from '../types/game';
import {
  clearGoogleClientId,
  fetchGoogleProfile,
  getGoogleClientId,
  isEnvGoogleClientId,
  isValidGoogleClientId,
  saveGoogleClientId,
  startGoogleRedirectLogin,
} from '../utils/googleAuth';

interface LoginScreenProps {
  onLogin: (user: UserProfile) => void;
  onOpenContactAdmin: () => void;
  initialError?: string | null;
  isProcessingCallback?: boolean;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          disableAutoSelect?: () => void;
        };
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (tokenResponse: { access_token?: string; error?: string }) => void;
          }) => {
            requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
          };
          revoke?: (token: string, done: () => void) => void;
        };
      };
    };
  }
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
  initialError,
  isProcessingCallback,
}) => {
  const envConfigured = isEnvGoogleClientId();
  const [clientId, setClientId] = useState<string>(() => getGoogleClientId());
  const [isLoadingGoogle, setIsLoadingGoogle] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError || null);
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [clientIdInput, setClientIdInput] = useState(clientId);
  const [setupError, setSetupError] = useState<string | null>(null);

  const handleGoogleSignIn = () => {
    setErrorMsg(null);

    if (!clientId) {
      setShowSetupModal(true);
      return;
    }

    // Use GIS Popup if loaded; otherwise fall back seamlessly to OAuth 2.0 Redirect
    if (window.google?.accounts?.oauth2) {
      setIsLoadingGoogle(true);
      try {
        const tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: 'openid email profile',
          callback: async (tokenResponse) => {
            if (tokenResponse.error || !tokenResponse.access_token) {
              setIsLoadingGoogle(false);
              setErrorMsg(
                tokenResponse.error === 'access_denied'
                  ? 'คุณยกเลิกการเข้าสู่ระบบด้วย Google'
                  : 'ไม่สามารถเชื่อมต่อ Google OAuth ได้ กรุณาตรวจสอบ Authorized JavaScript origins ใน Google Cloud Console'
              );
              return;
            }

            try {
              const profile = await fetchGoogleProfile(tokenResponse.access_token);
              setIsLoadingGoogle(false);
              onLogin(profile);
            } catch (err) {
              setIsLoadingGoogle(false);
              setErrorMsg(
                err instanceof Error
                  ? err.message
                  : 'เกิดข้อผิดพลาดในการดึงข้อมูลโปรไฟล์จาก Google'
              );
            }
          },
        });
        tokenClient.requestAccessToken({ prompt: 'select_account' });
        return;
      } catch {
        setIsLoadingGoogle(false);
      }
    }

    // Redirect flow fallback (works even if GIS script is blocked/slow)
    startGoogleRedirectLogin(clientId);
  };

  const handleSaveClientId = (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError(null);
    const cleaned = clientIdInput.trim();
    if (!isValidGoogleClientId(cleaned)) {
      setSetupError(
        'รูปแบบ Client ID ไม่ถูกต้อง (ต้องลงท้ายด้วย .apps.googleusercontent.com)'
      );
      return;
    }
    saveGoogleClientId(cleaned);
    setClientId(cleaned);
    setShowSetupModal(false);
    setErrorMsg(null);
  };

  const handleClearClientId = () => {
    clearGoogleClientId();
    setClientId('');
    setClientIdInput('');
    setErrorMsg(null);
  };

  const handleGuestLogin = () => {
    onLogin({
      name: 'นักสืบรับเชิญ (Guest)',
      email: 'guest@detective-ai.local',
      initials: 'GS',
      isGoogleAuth: false,
    });
  };

  const busy = isLoadingGoogle || Boolean(isProcessingCallback);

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
                GOOGLE AUTHENTICATION PORTAL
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
              ระบบยืนยันตัวตนนักสืบด้วยบัญชี Google
            </div>
            <h2 className="text-2xl font-extrabold text-slate-100">
              เข้าสู่ระบบ Detective AI
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              “คุณไม่ได้ถาม AI เพื่อหาคำตอบ แต่คุณต้องใช้ AI เพื่อไขคดีด้วยตัวเอง”
            </p>
          </div>

          {/* Google Status Pill */}
          <div className="flex items-center justify-center">
            {clientId ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                เชื่อมต่อ Google OAuth 2.0 พร้อมใช้งาน
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300">
                <KeyRound className="w-3.5 h-3.5" />
                รอการตั้งค่า Google Client ID สำหรับ OAuth 2.0
              </span>
            )}
          </div>

          {/* Primary Google Sign-In Button */}
          <div className="space-y-2.5">
            <button
              onClick={handleGoogleSignIn}
              disabled={busy}
              className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-70 text-slate-900 font-semibold text-sm flex items-center justify-center gap-3 transition-all shadow-lg cursor-pointer"
            >
              {busy ? (
                <Loader2 className="w-5 h-5 animate-spin text-slate-700" />
              ) : (
                <GoogleLogo />
              )}
              <span>
                {isProcessingCallback
                  ? 'กำลังยืนยันตัวตนกับ Google...'
                  : isLoadingGoogle
                  ? 'กำลังดึงข้อมูลจาก Google...'
                  : 'เข้าสู่ระบบด้วยบัญชี Google'}
              </span>
            </button>

            {clientId && (
              <button
                type="button"
                onClick={() => startGoogleRedirectLogin(clientId)}
                disabled={busy}
                className="w-full py-2 text-[11px] text-slate-400 hover:text-amber-300 underline cursor-pointer"
              >
                หากหน้าต่างป๊อปอัปไม่ขึ้น คลิกที่นี่เพื่อล็อกอินผ่านหน้า Google โดยตรง
              </button>
            )}

            {(errorMsg || initialError) && (
              <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMsg || initialError}</span>
              </div>
            )}

            {clientId && !envConfigured && (
              <div className="text-center">
                <button
                  onClick={handleClearClientId}
                  className="text-[11px] text-slate-500 hover:text-slate-300 underline cursor-pointer"
                >
                  เปลี่ยน / ล้าง Google Client ID
                </button>
              </div>
            )}
          </div>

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
            disabled={busy}
            className="w-full py-2.5 px-4 rounded-xl bg-[#161b28] hover:bg-[#1c2333] border border-slate-700/80 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <UserCheck className="w-4 h-4 text-amber-400" />
            เข้าเล่นแบบผู้เยี่ยมชม (Guest)
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </button>

          <div className="p-3 rounded-xl bg-[#0b0e15] border border-slate-800/80 flex items-start gap-2.5 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              ระบบจะดึงชื่อ อีเมล และรูปโปรไฟล์จาก Google UserInfo API โดยตรงผ่านมาตรฐาน OAuth 2.0
            </span>
          </div>
        </div>
      </main>

      {/* Setup Google OAuth Client ID Modal */}
      {showSetupModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#161a24] border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-bold text-slate-100">
                  ตั้งค่า Google OAuth 2.0 Client ID
                </span>
              </div>
              <button
                onClick={() => setShowSetupModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-300 space-y-1.5 leading-relaxed bg-[#0c0f16] p-3.5 rounded-xl border border-slate-800">
              <p className="font-semibold text-amber-300">
                ขั้นตอนเชื่อมต่อบัญชี Google จริง:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-slate-300">
                <li>
                  ไปที่{' '}
                  <a
                    href="https://console.cloud.google.com/apis/credentials"
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-400 underline inline-flex items-center gap-1"
                  >
                    Google Cloud Credentials
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </li>
                <li>สร้าง <strong>OAuth client ID</strong> (Web application)</li>
                <li>
                  ใส่ <code className="text-amber-200">{window.location.origin}</code> ในทั้ง{' '}
                  <strong>Authorized JavaScript origins</strong> และ{' '}
                  <strong>Authorized redirect URIs</strong>
                </li>
                <li>
                  นำ Client ID มาวางด้านล่าง (หรือใส่ใน Vercel Env ชื่อ{' '}
                  <code className="text-amber-200">VITE_GOOGLE_CLIENT_ID</code>)
                </li>
              </ol>
            </div>

            <form onSubmit={handleSaveClientId} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Google OAuth Client ID
                </label>
                <input
                  type="text"
                  required
                  value={clientIdInput}
                  onChange={(e) => {
                    setClientIdInput(e.target.value);
                    setSetupError(null);
                  }}
                  placeholder="xxxxxxxxxxxx-xxxxxxxxxxxxxxxx.apps.googleusercontent.com"
                  className="w-full bg-[#0a0c10] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-amber-500"
                />
                {setupError && (
                  <p className="text-[11px] text-rose-400 mt-1">{setupError}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowSetupModal(false)}
                  className="px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer transition-colors"
                >
                  บันทึกและเปิดใช้งาน Google Login
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
