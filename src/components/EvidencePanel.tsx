import React, { useState } from 'react';
import {
  Search,
  Microscope,
  FileText,
  Cpu,
  Package,
  MapPin,
  Pin,
  Sparkles,
  CheckCircle2,
  Lock,
  Clock,
} from 'lucide-react';
import type { CaseData, EvidenceCategory, EvidenceItem } from '../types/game';

interface EvidencePanelProps {
  caseData: CaseData;
  discoveredEvidenceIds: string[];
  scannedEvidenceIds: string[];
  inspectedZoneIds: string[];
  pinnedIds: string[];
  onInspectZone: (zoneId: string) => void;
  onScanEvidence: (evidenceId: string) => void;
  onTogglePin: (id: string) => void;
  onAskAIAboutEvidence: (evidence: EvidenceItem) => void;
}

const categoryMeta: Record<
  EvidenceCategory,
  { label: string; color: string; icon: React.ReactNode }
> = {
  forensic: {
    label: 'นิติเวช',
    color: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    icon: <Microscope className="w-3.5 h-3.5" />,
  },
  digital: {
    label: 'ดิจิทัล/Log',
    color: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    icon: <Cpu className="w-3.5 h-3.5" />,
  },
  document: {
    label: 'เอกสาร',
    color: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    icon: <FileText className="w-3.5 h-3.5" />,
  },
  physical: {
    label: 'พยานวัตถุ',
    color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    icon: <Package className="w-3.5 h-3.5" />,
  },
};

export const EvidencePanel: React.FC<EvidencePanelProps> = ({
  caseData,
  discoveredEvidenceIds,
  scannedEvidenceIds,
  inspectedZoneIds,
  pinnedIds,
  onInspectZone,
  onScanEvidence,
  onTogglePin,
  onAskAIAboutEvidence,
}) => {
  const [scanningId, setScanningId] = useState<string | null>(null);
  const [zoneToast, setZoneToast] = useState<string | null>(null);

  const discoveredEvidence = caseData.evidence.filter((e) =>
    discoveredEvidenceIds.includes(e.id)
  );
  const lockedCount = caseData.evidence.length - discoveredEvidence.length;

  const handleZoneClick = (zoneId: string, resultText: string) => {
    if (inspectedZoneIds.includes(zoneId)) return;
    onInspectZone(zoneId);
    setZoneToast(resultText);
    setTimeout(() => setZoneToast(null), 6000);
  };

  const handleScan = (id: string) => {
    setScanningId(id);
    setTimeout(() => {
      onScanEvidence(id);
      setScanningId(null);
    }, 650);
  };

  return (
    <div className="space-y-6">
      {/* Crime Scene Inspection Zones */}
      <section className="bg-[#11151f] border border-slate-800/80 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-slate-100 tracking-wide uppercase">
              จุดตรวจค้นพื้นที่เกิดเหตุ (Crime Scene Zones)
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">
            ตรวจแล้ว {inspectedZoneIds.length}/{caseData.sceneZones.length} จุด
          </span>
        </div>

        {zoneToast && (
          <div className="mb-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/40 text-amber-200 text-xs flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{zoneToast}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {caseData.sceneZones.map((zone) => {
            const inspected = inspectedZoneIds.includes(zone.id);
            return (
              <button
                key={zone.id}
                onClick={() => handleZoneClick(zone.id, zone.inspectionResult)}
                disabled={inspected}
                className={`text-left p-3.5 rounded-lg border transition-all ${
                  inspected
                    ? 'bg-emerald-950/20 border-emerald-500/30 cursor-default'
                    : 'bg-[#161b28] border-slate-700/70 hover:border-amber-500/60 hover:bg-[#1b2233] cursor-pointer group'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-sm font-semibold text-slate-100 group-hover:text-amber-300 transition-colors">
                    {zone.name}
                  </span>
                  {inspected ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Search className="w-4 h-4 text-amber-400 shrink-0 group-hover:scale-110 transition-transform" />
                  )}
                </div>
                <p className="text-[11px] text-amber-400/80 font-mono mb-1.5">
                  {zone.subtitle}
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {inspected ? zone.inspectionResult : zone.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Collected Evidence List */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-100 tracking-wide uppercase flex items-center gap-2">
            <FileText className="w-4 h-4 text-amber-400" />
            แฟ้มหลักฐานที่รวบรวมได้ ({discoveredEvidence.length}/{caseData.evidence.length})
          </h3>
          {lockedCount > 0 && (
            <span className="text-xs text-slate-400 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-slate-500" />
              ยังซ่อนอยู่อีก {lockedCount} ชิ้น
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
          {discoveredEvidence.map((ev) => {
            const meta = categoryMeta[ev.category];
            const isScanned = scannedEvidenceIds.includes(ev.id);
            const isScanning = scanningId === ev.id;
            const isPinned = pinnedIds.includes(ev.id);

            return (
              <div
                key={ev.id}
                className="bg-[#11151f] border border-slate-800 rounded-xl p-4 flex flex-col justify-between hover:border-slate-700 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border ${meta.color}`}
                    >
                      {meta.icon}
                      {meta.label}
                    </span>
                    <div className="flex items-center gap-2">
                      {ev.timestamp && (
                        <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {ev.timestamp}
                        </span>
                      )}
                      <button
                        onClick={() => onTogglePin(ev.id)}
                        title={isPinned ? 'ถอดจากกระดานสืบสวน' : 'ปักหมุดลงกระดานสืบสวน'}
                        className={`p-1.5 rounded-md border transition-colors ${
                          isPinned
                            ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                            : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h4 className="text-base font-semibold text-slate-100 mb-1">
                    {ev.title}
                  </h4>
                  <p className="text-xs text-slate-400 mb-2">พบที่: {ev.foundAt}</p>
                  <p className="text-sm text-slate-300 leading-relaxed mb-3">
                    {ev.description}
                  </p>

                  {isScanned ? (
                    <div className="p-3 rounded-lg bg-cyan-950/30 border border-cyan-500/30 text-xs text-cyan-200 leading-relaxed mb-3">
                      <div className="font-semibold text-cyan-300 mb-1 flex items-center gap-1.5">
                        <Microscope className="w-3.5 h-3.5" />
                        ผลวิเคราะห์นิติเวช (Forensic Lab):
                      </div>
                      {ev.forensicNote}
                    </div>
                  ) : null}
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                  {!isScanned ? (
                    <button
                      onClick={() => handleScan(ev.id)}
                      disabled={isScanning}
                      className="flex-1 py-2 px-3 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Microscope className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                      {isScanning ? 'กำลังสแกนนิติเวช...' : 'สแกนนิติเวชเชิงลึก'}
                    </button>
                  ) : (
                    <span className="flex-1 py-2 px-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-medium flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      สแกนนิติเวชแล้ว
                    </span>
                  )}

                  <button
                    onClick={() => onAskAIAboutEvidence(ev)}
                    className="py-2 px-3 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    ถาม AI
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
