import React from 'react';
import { Clock, CheckCircle2, AlertTriangle, HelpCircle, XCircle } from 'lucide-react';
import type { CaseData } from '../types/game';

interface TimelinePanelProps {
  caseData: CaseData;
  contradictedTimelineIds: string[];
}

export const TimelinePanel: React.FC<TimelinePanelProps> = ({
  caseData,
  contradictedTimelineIds,
}) => {
  return (
    <div className="bg-[#11151f] border border-slate-800 rounded-xl p-5">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-sm font-semibold text-slate-100 uppercase tracking-wide flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400" />
            ไทม์ไลน์เหตุการณ์คืนเกิดเหตุ (Timeline Reconstruction)
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            ตรวจสอบลำดับเวลา ช่องว่างของหลักฐาน และคำให้การที่ถูกหักล้างแล้ว
          </p>
        </div>
      </div>

      <div className="relative pl-6 border-l border-slate-800 space-y-5">
        {caseData.timeline.map((ev) => {
          const isContradicted = contradictedTimelineIds.includes(ev.id);

          let badge = (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <CheckCircle2 className="w-3 h-3" /> ยืนยันแล้ว
            </span>
          );
          let dotColor = 'bg-emerald-400 border-emerald-950';
          let cardStyle = 'bg-[#151a26] border-slate-800';

          if (isContradicted) {
            badge = (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-rose-500/20 text-rose-300 border border-rose-500/40">
                <XCircle className="w-3 h-3" /> ขัดแย้งกับหลักฐาน! (โกหก)
              </span>
            );
            dotColor = 'bg-rose-500 border-rose-950';
            cardStyle = 'bg-rose-950/20 border-rose-500/40';
          } else if (ev.status === 'gap') {
            badge = (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-amber-500/20 text-amber-300 border border-amber-500/40">
                <AlertTriangle className="w-3 h-3" /> ช่วงเวลาเกิดเหตุ / ช่องโหว่
              </span>
            );
            dotColor = 'bg-amber-400 border-amber-950';
            cardStyle = 'bg-amber-950/15 border-amber-500/40';
          } else if (ev.status === 'claim') {
            badge = (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-700/50 text-slate-300 border border-slate-600/50">
                <HelpCircle className="w-3 h-3" /> คำให้การ (รอพิสูจน์)
              </span>
            );
            dotColor = 'bg-slate-400 border-slate-900';
          }

          return (
            <div key={ev.id} className="relative">
              <span
                className={`absolute -left-[31px] top-2 w-3.5 h-3.5 rounded-full border-2 ${dotColor}`}
              />
              <div className={`p-4 rounded-xl border ${cardStyle}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <span className="font-mono text-sm font-bold text-amber-300">
                    {ev.time}
                  </span>
                  {badge}
                </div>
                <h4
                  className={`text-sm font-semibold mb-1 ${
                    isContradicted ? 'line-through text-rose-200/80' : 'text-slate-100'
                  }`}
                >
                  {ev.title}
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed mb-2">
                  {ev.description}
                </p>
                <div className="text-[11px] text-slate-500 font-mono">
                  แหล่งข้อมูล: {ev.source}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
