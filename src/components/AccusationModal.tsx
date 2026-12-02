import React, { useState } from 'react';
import { Gavel, X, CheckCircle2, AlertTriangle, Award, RotateCcw } from 'lucide-react';
import type { CaseData } from '../types/game';

interface AccusationModalProps {
  caseData: CaseData;
  discoveredEvidenceIds: string[];
  solvedDeductionIds: string[];
  hintsUsed: number;
  onClose: () => void;
  onResetCase: () => void;
}

export const AccusationModal: React.FC<AccusationModalProps> = ({
  caseData,
  discoveredEvidenceIds,
  solvedDeductionIds,
  hintsUsed,
  onClose,
  onResetCase,
}) => {
  const [culpritId, setCulpritId] = useState<string>('');
  const [motiveId, setMotiveId] = useState<string>('');
  const [selectedEvidence, setSelectedEvidence] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const discoveredEvidence = caseData.evidence.filter((e) =>
    discoveredEvidenceIds.includes(e.id)
  );

  const toggleEvidence = (id: string) => {
    setSelectedEvidence((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const canSubmit = culpritId && motiveId && selectedEvidence.length === 2;

  const isCulpritCorrect = culpritId === caseData.solution.culpritId;
  const isMotiveCorrect = motiveId === caseData.solution.motiveId;
  const matchingKeyEvidenceCount = selectedEvidence.filter((id) =>
    caseData.solution.keyEvidenceIds.includes(id)
  ).length;

  const totalScore =
    (isCulpritCorrect ? 50 : 0) +
    (isMotiveCorrect ? 25 : 0) +
    matchingKeyEvidenceCount * 12.5 -
    Math.min(15, hintsUsed * 3);

  const rank =
    !isCulpritCorrect
      ? 'C'
      : totalScore >= 90 && solvedDeductionIds.length >= 2
      ? 'S'
      : totalScore >= 75
      ? 'A'
      : 'B';

  const culpritObj = caseData.suspects.find(
    (s) => s.id === caseData.solution.culpritId
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#11151f] border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl my-8">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
          <div className="flex items-center gap-2.5">
            <Gavel className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-bold text-slate-100">
              {submitted ? 'คำตัดสินและบทสรุปคดี' : 'ยื่นฟ้องผู้ต้องหา & ปิดคดี'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!submitted ? (
          <div className="space-y-5">
            {/* Step 1: Culprit */}
            <div>
              <label className="block text-xs font-semibold text-amber-300 uppercase mb-2">
                1. ระบุตัวฆาตกรตัวจริง
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {caseData.suspects.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setCulpritId(s.id)}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      culpritId === s.id
                        ? 'bg-amber-500/15 border-amber-400 text-amber-100'
                        : 'bg-[#161b26] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-sm font-semibold">{s.name}</div>
                    <div className="text-xs text-slate-400">{s.role}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Motive */}
            <div>
              <label className="block text-xs font-semibold text-amber-300 uppercase mb-2">
                2. แรงจูงใจในการก่อเหตุ
              </label>
              <div className="space-y-2">
                {caseData.motiveOptions.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMotiveId(m.id)}
                    className={`w-full text-left p-3 rounded-xl border text-xs transition-all cursor-pointer ${
                      motiveId === m.id
                        ? 'bg-amber-500/15 border-amber-400 text-amber-100'
                        : 'bg-[#161b26] border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 3: 2 Key Evidence */}
            <div>
              <label className="block text-xs font-semibold text-amber-300 uppercase mb-2">
                3. เลือกหลักฐานมัดตัวสำคัญ 2 ชิ้น ({selectedEvidence.length}/2)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                {discoveredEvidence.map((ev) => {
                  const selected = selectedEvidence.includes(ev.id);
                  return (
                    <button
                      key={ev.id}
                      onClick={() => toggleEvidence(ev.id)}
                      className={`text-left p-2.5 rounded-lg border text-xs transition-all cursor-pointer ${
                        selected
                          ? 'bg-cyan-500/15 border-cyan-400 text-cyan-100'
                          : 'bg-[#161b26] border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="font-semibold">{ev.title}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                กลับไปสืบสวนต่อ
              </button>
              <button
                onClick={() => setSubmitted(true)}
                disabled={!canSubmit}
                className={`px-5 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all ${
                  canSubmit
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer shadow-lg shadow-amber-500/20'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Gavel className="w-4 h-4" />
                ยืนยันคำฟ้องปิดคดี
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Result Banner */}
            <div
              className={`p-5 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${
                isCulpritCorrect
                  ? 'bg-emerald-950/30 border-emerald-500/40'
                  : 'bg-rose-950/30 border-rose-500/40'
              }`}
            >
              <div className="flex items-start gap-3">
                {isCulpritCorrect ? (
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="w-8 h-8 text-rose-400 shrink-0" />
                )}
                <div>
                  <h3 className="text-lg font-bold text-slate-100">
                    {isCulpritCorrect
                      ? 'ไขคดีสำเร็จ! จับกุมคนร้ายตัวจริงได้แล้ว'
                      : 'จับกุมผิดตัว! คนร้ายตัวจริงหลบหนีไปได้'}
                  </h3>
                  <p className="text-xs text-slate-300 mt-1">
                    คนร้ายตัวจริงคือ:{' '}
                    <span className="font-bold text-amber-300">
                      {culpritObj?.name} ({culpritObj?.role})
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center bg-[#0a0c10] border border-slate-700 rounded-xl px-5 py-3 shrink-0">
                <span className="text-[10px] font-mono text-slate-400 uppercase flex items-center gap-1">
                  <Award className="w-3 h-3 text-amber-400" />
                  RANK
                </span>
                <span className="text-3xl font-black text-amber-400 font-mono">
                  {rank}
                </span>
              </div>
            </div>

            {/* Score Breakdown */}
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-lg bg-[#161b26] border border-slate-800">
                <div className="text-[11px] text-slate-400">ระบุตัวคนร้าย</div>
                <div
                  className={`text-sm font-bold mt-1 ${
                    isCulpritCorrect ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {isCulpritCorrect ? 'ถูกต้อง' : 'ผิดพลาด'}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#161b26] border border-slate-800">
                <div className="text-[11px] text-slate-400">แรงจูงใจ</div>
                <div
                  className={`text-sm font-bold mt-1 ${
                    isMotiveCorrect ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {isMotiveCorrect ? 'ถูกต้อง' : 'คลาดเคลื่อน'}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#161b26] border border-slate-800">
                <div className="text-[11px] text-slate-400">หลักฐานมัดตัว</div>
                <div className="text-sm font-bold mt-1 text-cyan-300">
                  {matchingKeyEvidenceCount}/2 ชิ้น
                </div>
              </div>
            </div>

            {/* Full Narrative */}
            <div className="bg-[#0b0e15] border border-slate-800 rounded-xl p-4 space-y-3">
              <h4 className="text-xs font-semibold text-amber-300 uppercase">
                บทสรุปความจริงของคดี (Case Reconstruction)
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                {caseData.solution.summaryNarrative}
              </p>
              <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                {caseData.solution.stepByStepTruth.map((step, idx) => (
                  <div key={idx} className="text-xs text-slate-300 flex items-start gap-2">
                    <span className="font-mono text-amber-400 font-bold">{idx + 1}.</span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={onResetCase}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                เล่นคดีนี้ใหม่
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950 cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
