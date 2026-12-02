import React, { useState } from 'react';
import { Key, X, CheckCircle2 } from 'lucide-react';

interface SettingsModalProps {
  apiKey: string;
  onSave: (key: string) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  apiKey,
  onSave,
  onClose,
}) => {
  const [value, setValue] = useState(apiKey);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(value.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#11151f] border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Key className="w-4 h-4 text-amber-400" />
            <h2 className="text-base font-bold text-slate-100">
              ตั้งค่า AI Engine (ไม่บังคับ)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <p className="text-xs text-slate-300 leading-relaxed">
            เกมนี้สามารถเล่นได้สมบูรณ์แบบ <span className="text-emerald-300 font-semibold">100% โดยไม่ต้องใช้ API Key</span> ผ่านระบบ Local Forensic Engine
            <br />
            <br />
            หากต้องการให้ <span className="text-amber-300">Detective AI</span> และ <span className="text-amber-300">ผู้ต้องสงสัย</span> ตอบคำถามอิสระแบบไดนามิกด้วย Gemini 2.5 Flash สามารถใส่ Google Gemini API Key ด้านล่างได้ (เก็บไว้ในเบราว์เซอร์ของคุณเท่านั้น)
          </p>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Gemini API Key (Optional)
            </label>
            <input
              type="password"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full bg-[#090b10] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              บันทึกการตั้งค่า
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
