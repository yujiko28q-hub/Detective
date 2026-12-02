import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquare,
  Send,
  ShieldAlert,
  FileWarning,
  Lock,
  Sparkles,
  Check,
} from 'lucide-react';
import type { CaseData, InterrogationMessage, Suspect } from '../types/game';
import { askSuspectFreeform } from '../utils/aiEngine';

interface InterrogationPanelProps {
  caseData: CaseData;
  discoveredEvidenceIds: string[];
  suspectStress: Record<string, number>;
  logs: Record<string, InterrogationMessage[]>;
  askedQuestionIds: string[];
  apiKey?: string;
  onAddLog: (suspectId: string, msg: InterrogationMessage) => void;
  onUpdateStress: (suspectId: string, delta: number) => void;
  onMarkQuestionAsked: (qId: string) => void;
  onUnlockEvidence: (evId: string) => void;
  onContradictTimeline: (tlId: string) => void;
}

export const InterrogationPanel: React.FC<InterrogationPanelProps> = ({
  caseData,
  discoveredEvidenceIds,
  suspectStress,
  logs,
  askedQuestionIds,
  apiKey,
  onAddLog,
  onUpdateStress,
  onMarkQuestionAsked,
  onUnlockEvidence,
  onContradictTimeline,
}) => {
  const [selectedSuspectId, setSelectedSuspectId] = useState<string>(
    caseData.suspects[0].id
  );
  const [showEvidenceDrawer, setShowEvidenceDrawer] = useState(false);
  const [freeInput, setFreeInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const suspect: Suspect =
    caseData.suspects.find((s) => s.id === selectedSuspectId) || caseData.suspects[0];
  const currentStress = Math.min(
    100,
    suspectStress[suspect.id] ?? suspect.initialStress
  );
  const currentLogs = logs[suspect.id] || [];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentLogs.length, selectedSuspectId]);

  const handleGuidedQuestion = (qId: string) => {
    const q = suspect.guidedQuestions.find((item) => item.id === qId);
    if (!q) return;

    onMarkQuestionAsked(q.id);
    onAddLog(suspect.id, {
      id: `det-${Date.now()}`,
      sender: 'detective',
      text: q.question,
    });

    setTimeout(() => {
      onAddLog(suspect.id, {
        id: `sus-${Date.now()}`,
        sender: 'suspect',
        text: q.answer,
      });
      if (q.stressDelta) onUpdateStress(suspect.id, q.stressDelta);
      if (q.unlocksEvidenceId) onUnlockEvidence(q.unlocksEvidenceId);
      if (q.contradictsTimelineId) onContradictTimeline(q.contradictsTimelineId);
    }, 300);
  };

  const handlePresentEvidence = (evidenceId: string) => {
    const ev = caseData.evidence.find((e) => e.id === evidenceId);
    if (!ev) return;

    setShowEvidenceDrawer(false);
    onAddLog(suspect.id, {
      id: `det-ev-${Date.now()}`,
      sender: 'detective',
      text: `ขอให้คุณอธิบายเกี่ยวกับหลักฐานชิ้นนี้: "${ev.title}"`,
      evidenceUsed: ev.title,
    });

    const rule = suspect.confrontations.find((c) => c.evidenceId === evidenceId);

    setTimeout(() => {
      if (rule) {
        onAddLog(suspect.id, {
          id: `sus-ev-${Date.now()}`,
          sender: 'suspect',
          text: rule.reaction,
          isContradiction: rule.isContradiction,
        });
        onUpdateStress(suspect.id, rule.stressDelta);
        if (rule.unlocksEvidenceId) {
          onUnlockEvidence(rule.unlocksEvidenceId);
          onAddLog(suspect.id, {
            id: `sys-ev-${Date.now()}`,
            sender: 'system',
            text: '🔓 ปลดล็อกหลักฐานใหม่เข้าสู่แฟ้มคดีแล้ว!',
          });
        }
        if (rule.contradictsTimelineId) {
          onContradictTimeline(rule.contradictsTimelineId);
        }
      } else {
        onAddLog(suspect.id, {
          id: `sus-ev-${Date.now()}`,
          sender: 'suspect',
          text: `ผม/ฉันไม่เห็นว่า "${ev.title}" จะเกี่ยวข้องกับผม/ฉันตรงไหนเลยครับ/ค่ะ`,
        });
      }
    }, 350);
  };

  const handleFreeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = freeInput.trim();
    if (!text || isTyping) return;

    setFreeInput('');
    onAddLog(suspect.id, {
      id: `det-free-${Date.now()}`,
      sender: 'detective',
      text,
    });

    setIsTyping(true);
    const res = await askSuspectFreeform(suspect, text, caseData, apiKey);
    setIsTyping(false);

    onAddLog(suspect.id, {
      id: `sus-free-${Date.now()}`,
      sender: 'suspect',
      text: res.text,
    });
    if (res.stressDelta > 0) {
      onUpdateStress(suspect.id, res.stressDelta);
    }
  };

  const discoveredEvidence = caseData.evidence.filter((e) =>
    discoveredEvidenceIds.includes(e.id)
  );

  return (
    <div className="space-y-4">
      {/* Suspect Selector Tabs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {caseData.suspects.map((s) => {
          const active = s.id === suspect.id;
          const stress = Math.min(100, suspectStress[s.id] ?? s.initialStress);
          return (
            <button
              key={s.id}
              onClick={() => {
                setSelectedSuspectId(s.id);
                setShowEvidenceDrawer(false);
              }}
              className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                active
                  ? 'bg-[#171d2c] border-amber-500/70 shadow-lg shadow-amber-500/10'
                  : 'bg-[#11151f] border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-2.5 mb-2">
                <div
                  className={`w-9 h-9 rounded-full bg-gradient-to-br ${s.avatarColor} flex items-center justify-center text-xs font-bold text-white shrink-0`}
                >
                  {s.initials}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-100 truncate">
                    {s.name}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{s.role}</div>
                </div>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    stress >= 70
                      ? 'bg-rose-500'
                      : stress >= 40
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${stress}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Suspect Profile & Stress Meter */}
      <div className="bg-[#11151f] border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-100">{suspect.name}</h3>
            <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
              อายุ {suspect.age} ปี
            </span>
          </div>
          <p className="text-xs text-amber-300/90">
            <span className="text-slate-400">คำให้การที่อยู่:</span> {suspect.alibi}
          </p>
          <p className="text-xs text-slate-400">
            <span>บุคลิก:</span> {suspect.personality}
          </p>
        </div>

        <div className="w-full md:w-56 shrink-0 bg-[#0b0e15] border border-slate-800 rounded-lg p-3">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-400 font-medium flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
              ระดับความกดดัน
            </span>
            <span
              className={`font-mono font-bold ${
                currentStress >= 70
                  ? 'text-rose-400'
                  : currentStress >= 40
                  ? 'text-amber-400'
                  : 'text-emerald-400'
              }`}
            >
              {currentStress}%
            </span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                currentStress >= 70
                  ? 'bg-rose-500'
                  : currentStress >= 40
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${currentStress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Interrogation Chat Box */}
      <div className="bg-[#0d1017] border border-slate-800 rounded-xl flex flex-col h-[340px]">
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {currentLogs.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 text-xs space-y-2">
              <MessageSquare className="w-8 h-8 text-slate-700" />
              <p>
                เริ่มสอบสวน <span className="text-slate-300 font-medium">{suspect.name}</span>{' '}
                โดยเลือกคำถามด้านล่าง หรือกด <span className="text-amber-400">ยื่นหลักฐานจี้จุด</span>
              </p>
            </div>
          ) : (
            currentLogs.map((msg) => {
              if (msg.sender === 'system') {
                return (
                  <div
                    key={msg.id}
                    className="text-center text-xs text-emerald-300 bg-emerald-950/30 border border-emerald-500/30 rounded-lg py-1.5 px-3"
                  >
                    {msg.text}
                  </div>
                );
              }
              const isDet = msg.sender === 'detective';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isDet ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      isDet
                        ? 'bg-amber-500/15 border border-amber-500/30 text-amber-100'
                        : msg.isContradiction
                        ? 'bg-rose-950/40 border border-rose-500/50 text-rose-100'
                        : 'bg-[#161b26] border border-slate-700/80 text-slate-200'
                    }`}
                  >
                    {msg.evidenceUsed && (
                      <div className="text-[11px] font-mono text-amber-300 mb-1 flex items-center gap-1">
                        <FileWarning className="w-3 h-3" />
                        ยื่นหลักฐาน: {msg.evidenceUsed}
                      </div>
                    )}
                    {msg.isContradiction && (
                      <div className="text-[11px] font-mono font-bold text-rose-400 mb-1 uppercase tracking-wider">
                        ⚡ จับพิรุธได้! คำให้การขัดแย้ง
                      </div>
                    )}
                    <p>{msg.text}</p>
                  </div>
                </div>
              );
            })
          )}
          {isTyping && (
            <div className="text-xs text-slate-400 italic">
              {suspect.name} กำลังคิดคำตอบ...
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Freeform Input */}
        <form
          onSubmit={handleFreeSubmit}
          className="p-2.5 border-t border-slate-800 flex items-center gap-2 bg-[#11151f] rounded-b-xl"
        >
          <input
            type="text"
            value={freeInput}
            onChange={(e) => setFreeInput(e.target.value)}
            placeholder={`พิมพ์คำถามถึง ${suspect.name}...`}
            className="flex-1 bg-[#0a0c10] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            disabled={!freeInput.trim() || isTyping}
            className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            ถาม
          </button>
        </form>
      </div>

      {/* Tactical Actions: Guided Questions & Present Evidence */}
      <div className="bg-[#11151f] border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-300 uppercase tracking-wide flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            หัวข้อสอบสวน &amp; ยื่นหลักฐาน
          </span>
          <button
            onClick={() => setShowEvidenceDrawer((v) => !v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
              showEvidenceDrawer
                ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                : 'bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/40 text-rose-300'
            }`}
          >
            <FileWarning className="w-3.5 h-3.5" />
            {showEvidenceDrawer ? 'ปิดรายการหลักฐาน' : 'ยื่นหลักฐานจี้จุด!'}
          </button>
        </div>

        {showEvidenceDrawer ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {discoveredEvidence.map((ev) => (
              <button
                key={ev.id}
                onClick={() => handlePresentEvidence(ev.id)}
                className="text-left p-2.5 rounded-lg bg-[#161b28] hover:bg-rose-950/30 border border-slate-700 hover:border-rose-500/50 transition-all cursor-pointer"
              >
                <div className="text-xs font-semibold text-slate-100">{ev.title}</div>
                <div className="text-[11px] text-slate-400 truncate">{ev.summary}</div>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {suspect.guidedQuestions.map((q) => {
              const locked =
                q.requiresEvidenceId &&
                !discoveredEvidenceIds.includes(q.requiresEvidenceId);
              const asked = askedQuestionIds.includes(q.id);

              if (locked) {
                return (
                  <div
                    key={q.id}
                    className="p-2.5 rounded-lg bg-slate-900/50 border border-slate-800/80 text-xs text-slate-500 flex items-center gap-2"
                  >
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>คำถามนี้จะปลดล็อกเมื่อค้นพบหลักฐานที่เกี่ยวข้องในพื้นที่เกิดเหตุ</span>
                  </div>
                );
              }

              return (
                <button
                  key={q.id}
                  onClick={() => handleGuidedQuestion(q.id)}
                  className={`w-full text-left p-2.5 rounded-lg border text-xs transition-all flex items-center justify-between gap-2 cursor-pointer ${
                    asked
                      ? 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                      : 'bg-[#161b28] border-slate-700/80 hover:border-amber-500/50 text-slate-200'
                  }`}
                >
                  <span>{q.question}</span>
                  {asked && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
