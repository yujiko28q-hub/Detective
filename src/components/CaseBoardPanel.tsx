import React, { useState } from 'react';
import { Link2, Sparkles, CheckCircle2, AlertCircle, User, FileText } from 'lucide-react';
import type { CaseData } from '../types/game';

interface CaseBoardPanelProps {
  caseData: CaseData;
  discoveredEvidenceIds: string[];
  pinnedIds: string[];
  solvedDeductionIds: string[];
  onSolveDeduction: (deductionId: string, unlocksEvidenceId?: string) => void;
}

export const CaseBoardPanel: React.FC<CaseBoardPanelProps> = ({
  caseData,
  discoveredEvidenceIds,
  pinnedIds,
  solvedDeductionIds,
  onSolveDeduction,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    title: string;
    message: string;
  } | null>(null);

  const discoveredEvidence = caseData.evidence.filter((e) =>
    discoveredEvidenceIds.includes(e.id)
  );

  const toggleSelect = (id: string) => {
    setFeedback(null);
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleLink = () => {
    if (selectedIds.length !== 2) return;
    const [a, b] = selectedIds;

    const match = caseData.deductionLinks.find(
      (d) =>
        (d.pair[0] === a && d.pair[1] === b) || (d.pair[0] === b && d.pair[1] === a)
    );

    if (match) {
      onSolveDeduction(match.id, match.unlocksEvidenceId);
      setFeedback({
        type: 'success',
        title: `เชื่อมโยงสำเร็จ: ${match.title}`,
        message: match.insight,
      });
      setSelectedIds([]);
    } else {
      setFeedback({
        type: 'error',
        title: 'ยังไม่พบความเชื่อมโยงโดยตรง',
        message:
          'ข้อมูล 2 ชิ้นนี้ยังไม่สามารถสรุปเป็นข้อเท็จจริงใหม่ได้ ลองจับคู่หลักฐานที่เกี่ยวข้องกับเวลา อาวุธ/พิษ หรือผู้ต้องสงสัยคนอื่นดูครับ',
      });
    }
  };

  const solvedDeductions = caseData.deductionLinks.filter((d) =>
    solvedDeductionIds.includes(d.id)
  );

  return (
    <div className="space-y-5">
      {/* Header & Link Action Bar */}
      <div className="bg-[#11151f] border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-100 uppercase tracking-wide flex items-center gap-2">
            <Link2 className="w-4 h-4 text-amber-400" />
            กระดานเชื่อมโยงคดี (Deduction Board)
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            เลือกการ์ด <span className="text-amber-300 font-medium">2 ใบ</span> (หลักฐาน + หลักฐาน หรือ หลักฐาน + ผู้ต้องสงสัย) เพื่อหาข้อเท็จจริงที่ซ่อนอยู่
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-mono text-slate-400">
            เลือกแล้ว {selectedIds.length}/2
          </span>
          <button
            onClick={handleLink}
            disabled={selectedIds.length !== 2}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              selectedIds.length === 2
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer shadow-lg shadow-amber-500/20'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            วิเคราะห์ความเชื่อมโยง
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border flex items-start gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
              : 'bg-rose-950/30 border-rose-500/40 text-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          )}
          <div>
            <div className="text-sm font-semibold mb-1">{feedback.title}</div>
            <p className="text-xs leading-relaxed opacity-90">{feedback.message}</p>
          </div>
        </div>
      )}

      {/* Tactical Grid: Suspects & Evidence */}
      <div
        className="rounded-xl border border-slate-800/90 p-4 space-y-5"
        style={{
          backgroundImage:
            'radial-gradient(rgba(148, 163, 184, 0.08) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
          backgroundColor: '#0c0f16',
        }}
      >
        <div>
          <div className="text-xs font-mono text-slate-400 uppercase mb-2.5 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-amber-400" />
            ผู้ต้องสงสัย
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {caseData.suspects.map((s) => {
              const selected = selectedIds.includes(s.id);
              return (
                <button
                  key={s.id}
                  onClick={() => toggleSelect(s.id)}
                  className={`text-left p-3 rounded-lg border transition-all cursor-pointer ${
                    selected
                      ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/50'
                      : 'bg-[#141925] border-slate-700/70 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-full bg-gradient-to-br ${s.avatarColor} flex items-center justify-center text-xs font-bold text-white shrink-0`}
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
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-xs font-mono text-slate-400 uppercase mb-2.5 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-cyan-400" />
            หลักฐานที่ค้นพบ ({discoveredEvidence.length})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {discoveredEvidence.map((ev) => {
              const selected = selectedIds.includes(ev.id);
              const isPinned = pinnedIds.includes(ev.id);
              return (
                <button
                  key={ev.id}
                  onClick={() => toggleSelect(ev.id)}
                  className={`text-left p-3 rounded-lg border transition-all cursor-pointer relative ${
                    selected
                      ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/50'
                      : isPinned
                      ? 'bg-[#171d2c] border-amber-500/40 hover:border-amber-400'
                      : 'bg-[#141925] border-slate-700/70 hover:border-slate-500'
                  }`}
                >
                  {isPinned && (
                    <span className="absolute top-2 right-2 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono">
                      PINNED
                    </span>
                  )}
                  <div className="text-xs font-semibold text-slate-100 pr-12 mb-1">
                    {ev.title}
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">
                    {ev.summary}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Solved Deductions Log */}
      <section className="bg-[#11151f] border border-slate-800 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wide">
            ข้อสรุปที่เชื่อมโยงได้แล้ว ({solvedDeductions.length}/{caseData.deductionLinks.length})
          </h4>
        </div>
        {solvedDeductions.length === 0 ? (
          <p className="text-xs text-slate-500 italic">
            ยังไม่มีข้อสรุป — ลองเลือกการ์ด 2 ใบด้านบนแล้วกด "วิเคราะห์ความเชื่อมโยง"
          </p>
        ) : (
          <div className="space-y-2.5">
            {solvedDeductions.map((d) => (
              <div
                key={d.id}
                className="p-3 rounded-lg bg-emerald-950/20 border border-emerald-500/30"
              >
                <div className="text-xs font-semibold text-emerald-300 mb-1 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {d.title}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{d.insight}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
