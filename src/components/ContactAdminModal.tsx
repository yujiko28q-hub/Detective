import React, { useState } from 'react';
import { Mail, UserCheck, Copy, Check, ExternalLink, X } from 'lucide-react';

interface ContactAdminModalProps {
  onClose: () => void;
}

const ADMIN_NAME = 'นายอับดุลฮาเล็ม เระสะอะ';
const ADMIN_EMAIL = '684234038@parichat.skru.ac.th';

export const ContactAdminModal: React.FC<ContactAdminModalProps> = ({ onClose }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(ADMIN_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#11151f] border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-5">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-amber-400" />
            <h2 className="text-base font-bold text-slate-100">
              ติดต่อแอดมิน / ผู้ดูแลระบบ
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-[#161b28] border border-slate-800 flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-500 to-orange-700 flex items-center justify-center text-sm font-bold text-white shrink-0">
              อฮ
            </div>
            <div>
              <div className="text-sm font-bold text-slate-100">{ADMIN_NAME}</div>
              <div className="text-xs text-amber-300/90 mt-0.5">
                ผู้ดูแลระบบ Detective AI
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#090b10] border border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Mail className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="text-xs font-mono text-slate-200 truncate">
                {ADMIN_EMAIL}
              </span>
            </div>
            <button
              onClick={handleCopyEmail}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-slate-200 flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">คัดลอกแล้ว</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>คัดลอก</span>
                </>
              )}
            </button>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            หากพบปัญหาในการใช้งาน เสนอแนะคดีใหม่ หรือต้องการสอบถามข้อมูลเพิ่มเติม สามารถติดต่อแอดมินได้ทางอีเมลด้านบนครับ
          </p>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              ปิด
            </button>
            <a
              href={`mailto:${ADMIN_EMAIL}?subject=${encodeURIComponent(
                '[Detective AI] ติดต่อสอบถามผู้ดูแลระบบ'
              )}`}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              ส่งอีเมลหาแอดมิน
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
