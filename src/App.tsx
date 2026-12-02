import React, { useEffect, useState } from 'react';
import {
  Search,
  FolderSearch,
  Network,
  Users,
  Clock,
  Gavel,
  Settings,
  ChevronLeft,
  Star,
  MapPin,
  Skull,
  ShieldCheck,
  Sparkles,
  Mail,
  LogOut,
} from 'lucide-react';
import { CASES } from './data/cases';
import type { AIMessage, CaseData, EvidenceItem, InterrogationMessage, UserProfile } from './types/game';
import {
  askDetectiveAI,
  generateLocalCrossCheck,
  generateLocalNudge,
} from './utils/aiEngine';
import { EvidencePanel } from './components/EvidencePanel';
import { CaseBoardPanel } from './components/CaseBoardPanel';
import { InterrogationPanel } from './components/InterrogationPanel';
import { TimelinePanel } from './components/TimelinePanel';
import { DetectiveAIPanel } from './components/DetectiveAIPanel';
import { AccusationModal } from './components/AccusationModal';
import { SettingsModal } from './components/SettingsModal';
import { ContactAdminModal } from './components/ContactAdminModal';
import { LoginScreen } from './components/LoginScreen';
import { handleGoogleRedirectCallback, revokeGoogleSession } from './utils/googleAuth';

const UserAvatar: React.FC<{ user: UserProfile }> = ({ user }) => {
  const [imgFailed, setImgFailed] = useState(false);
  if (user.picture && !imgFailed) {
    return (
      <img
        src={user.picture}
        alt={user.name}
        onError={() => setImgFailed(true)}
        referrerPolicy="no-referrer"
        className="w-5 h-5 rounded-full object-cover"
      />
    );
  }
  return (
    <div className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold flex items-center justify-center">
      {user.initials}
    </div>
  );
};

type TabKey = 'evidence' | 'board' | 'interrogation' | 'timeline';

function formatTimeNow() {
  const now = new Date();
  return now.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
}

export function App() {
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('evidence');

  // Case Progress State
  const [discoveredEvidenceIds, setDiscoveredEvidenceIds] = useState<string[]>([]);
  const [scannedEvidenceIds, setScannedEvidenceIds] = useState<string[]>([]);
  const [inspectedZoneIds, setInspectedZoneIds] = useState<string[]>([]);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [solvedDeductionIds, setSolvedDeductionIds] = useState<string[]>([]);
  const [contradictedTimelineIds, setContradictedTimelineIds] = useState<string[]>([]);
  const [suspectStress, setSuspectStress] = useState<Record<string, number>>({});
  const [interrogationLogs, setInterrogationLogs] = useState<
    Record<string, InterrogationMessage[]>
  >({});
  const [askedQuestionIds, setAskedQuestionIds] = useState<string[]>([]);

  // Detective AI State
  const [aiMessages, setAiMessages] = useState<AIMessage[]>([]);
  const [aiThinking, setAiThinking] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);

  // Modals & Settings
  const [showAccusation, setShowAccusation] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showContactAdmin, setShowContactAdmin] = useState(false);
  const [apiKey, setApiKey] = useState<string>(
    () => localStorage.getItem('detective_ai_gemini_key') || ''
  );

  // User Auth State
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('detective_ai_user');
      return saved ? (JSON.parse(saved) as UserProfile) : null;
    } catch {
      return null;
    }
  });
  const [authError, setAuthError] = useState<string | null>(null);
  const [processingCallback, setProcessingCallback] = useState<boolean>(() =>
    window.location.hash.includes('access_token=')
  );

  const handleLogin = (profile: UserProfile) => {
    setAuthError(null);
    setUser(profile);
    localStorage.setItem('detective_ai_user', JSON.stringify(profile));
  };

  useEffect(() => {
    let active = true;
    handleGoogleRedirectCallback().then(({ user: redirectedUser, error }) => {
      if (!active) return;
      setProcessingCallback(false);
      if (error) {
        setAuthError(error);
      } else if (redirectedUser) {
        handleLogin(redirectedUser);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = () => {
    revokeGoogleSession(user?.accessToken);
    setUser(null);
    setActiveCaseId(null);
    localStorage.removeItem('detective_ai_user');
  };

  const activeCase: CaseData | undefined = CASES.find((c) => c.id === activeCaseId);

  const startCase = (c: CaseData) => {
    setActiveCaseId(c.id);
    setActiveTab('evidence');
    setDiscoveredEvidenceIds(
      c.evidence.filter((e) => e.initiallyDiscovered).map((e) => e.id)
    );
    setScannedEvidenceIds([]);
    setInspectedZoneIds([]);
    setPinnedIds([]);
    setSolvedDeductionIds([]);
    setContradictedTimelineIds([]);
    const initialStress: Record<string, number> = {};
    c.suspects.forEach((s) => {
      initialStress[s.id] = s.initialStress;
    });
    setSuspectStress(initialStress);
    setInterrogationLogs({});
    setAskedQuestionIds([]);
    setHintsUsed(0);
    setAiMessages([
      {
        id: 'ai-init',
        sender: 'ai',
        text: c.aiInitialBrief,
        timestamp: formatTimeNow(),
        badge: 'CASE BRIEFING',
      },
    ]);
  };

  const handleSaveApiKey = (key: string) => {
    setApiKey(key);
    if (key) {
      localStorage.setItem('detective_ai_gemini_key', key);
    } else {
      localStorage.removeItem('detective_ai_gemini_key');
    }
  };

  const unlockEvidence = (evId: string) => {
    setDiscoveredEvidenceIds((prev) => (prev.includes(evId) ? prev : [...prev, evId]));
  };

  const handleInspectZone = (zoneId: string) => {
    if (!activeCase || inspectedZoneIds.includes(zoneId)) return;
    const zone = activeCase.sceneZones.find((z) => z.id === zoneId);
    if (!zone) return;

    setInspectedZoneIds((prev) => [...prev, zoneId]);
    zone.unlocksEvidenceIds.forEach(unlockEvidence);

    setAiMessages((prev) => [
      ...prev,
      {
        id: `ai-zone-${Date.now()}`,
        sender: 'ai',
        text: `🔎 **พบเบาะแสใหม่จาก "${zone.name}"!**\n${zone.inspectionResult}\n\nคุณสามารถกด **สแกนนิติเวช** ในแฟ้มหลักฐานเพื่อตรวจสอบรายละเอียดเพิ่มเติมได้ครับ`,
        timestamp: formatTimeNow(),
        badge: 'SCENE DISCOVERY',
      },
    ]);
  };

  const handleScanEvidence = (evidenceId: string) => {
    if (!activeCase || scannedEvidenceIds.includes(evidenceId)) return;
    setScannedEvidenceIds((prev) => [...prev, evidenceId]);
    const ev = activeCase.evidence.find((e) => e.id === evidenceId);
    if (ev) {
      setAiMessages((prev) => [
        ...prev,
        {
          id: `ai-scan-${Date.now()}`,
          sender: 'ai',
          text: `🧪 **ผลแล็บนิติเวช "${ev.title}":**\n${ev.forensicNote}`,
          timestamp: formatTimeNow(),
          badge: 'FORENSIC LAB',
        },
      ]);
    }
  };

  const handleTogglePin = (id: string) => {
    setPinnedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSolveDeduction = (deductionId: string, unlocksEvidenceId?: string) => {
    if (!solvedDeductionIds.includes(deductionId)) {
      setSolvedDeductionIds((prev) => [...prev, deductionId]);
    }
    if (unlocksEvidenceId) {
      unlockEvidence(unlocksEvidenceId);
    }
  };

  const handleAddInterrogationLog = (suspectId: string, msg: InterrogationMessage) => {
    setInterrogationLogs((prev) => ({
      ...prev,
      [suspectId]: [...(prev[suspectId] || []), msg],
    }));
  };

  const handleUpdateStress = (suspectId: string, delta: number) => {
    setSuspectStress((prev) => ({
      ...prev,
      [suspectId]: Math.min(100, Math.max(0, (prev[suspectId] ?? 0) + delta)),
    }));
  };

  const handleMarkQuestionAsked = (qId: string) => {
    setAskedQuestionIds((prev) => (prev.includes(qId) ? prev : [...prev, qId]));
  };

  const handleContradictTimeline = (tlId: string) => {
    setContradictedTimelineIds((prev) => (prev.includes(tlId) ? prev : [...prev, tlId]));
  };

  const getAIContext = () => ({
    caseData: activeCase!,
    discoveredEvidenceIds,
    scannedEvidenceIds,
    inspectedZoneIds,
    solvedDeductionIds,
    contradictedTimelineIds,
  });

  const handleAskAI = async (text: string) => {
    if (!activeCase) return;
    setAiMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text, timestamp: formatTimeNow() },
    ]);
    setAiThinking(true);
    const reply = await askDetectiveAI(text, getAIContext(), apiKey);
    setAiThinking(false);
    setAiMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        sender: 'ai',
        text: reply,
        timestamp: formatTimeNow(),
      },
    ]);
  };

  const handleQuickCrossCheck = () => {
    if (!activeCase) return;
    const reply = generateLocalCrossCheck(getAIContext());
    setAiMessages((prev) => [
      ...prev,
      {
        id: `a-cc-${Date.now()}`,
        sender: 'ai',
        text: reply,
        timestamp: formatTimeNow(),
        badge: 'CROSS-CHECK',
      },
    ]);
  };

  const handleQuickNudge = () => {
    if (!activeCase) return;
    setHintsUsed((h) => h + 1);
    const reply = generateLocalNudge(getAIContext());
    setAiMessages((prev) => [
      ...prev,
      {
        id: `a-nudge-${Date.now()}`,
        sender: 'ai',
        text: reply,
        timestamp: formatTimeNow(),
        badge: 'INVESTIGATION NUDGE',
      },
    ]);
  };

  const handleAskAIAboutEvidence = (ev: EvidenceItem) => {
    handleAskAI(`ช่วยวิเคราะห์หลักฐาน "${ev.title}" ให้หน่อย`);
  };

  // ==================== LOGIN SCREEN ====================
  if (!user) {
    return (
      <>
        <LoginScreen
          onLogin={handleLogin}
          onOpenContactAdmin={() => setShowContactAdmin(true)}
          initialError={authError}
          isProcessingCallback={processingCallback}
        />
        {showContactAdmin && (
          <ContactAdminModal onClose={() => setShowContactAdmin(false)} />
        )}
      </>
    );
  }

  // ==================== CASE SELECTOR LANDING ====================
  if (!activeCase) {
    return (
      <div className="min-h-screen bg-[#080a0f] text-slate-100 flex flex-col">
        {/* Top Nav */}
        <header className="border-b border-slate-800/80 bg-[#0b0e15]/90 backdrop-blur">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center amber-glow">
                <Search className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h1 className="text-base font-bold tracking-tight text-slate-100">
                  DETECTIVE <span className="text-amber-400">AI</span>
                </h1>
                <p className="text-[11px] text-slate-400 font-mono">
                  INTERACTIVE MYSTERY &amp; FORENSIC DESK
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#121723] border border-slate-800 mr-1">
                <UserAvatar user={user} />
                <span className="text-xs text-slate-200 font-medium max-w-[120px] truncate">
                  {user.name}
                </span>
              </div>
              <button
                onClick={() => setShowContactAdmin(true)}
                className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden sm:inline">ติดต่อแอดมิน</span>
              </button>
              <button
                onClick={() => setShowSettings(true)}
                className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden md:inline">
                  ตั้งค่า AI {apiKey ? '(Gemini Active)' : '(Local)'}
                </span>
              </button>
              <button
                onClick={handleLogout}
                title="ออกจากระบบ"
                className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">ออก</span>
              </button>
            </div>
          </div>
        </header>

        {/* Hero */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              Interactive Investigation Game
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-100 leading-tight">
              “คุณไม่ได้ถาม AI เพื่อหาคำตอบ
              <br />
              <span className="text-amber-400">แต่คุณต้องใช้ AI เพื่อไขคดีด้วยตัวเอง”</span>
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              รับบทเป็นนักสืบคดีอาชญากรรม รวบรวมหลักฐานจากที่เกิดเหตุ สแกนนิติเวช
              สอบปากคำผู้ต้องสงสัย จับพิรุธไทม์ไลน์ และใช้ Detective AI เป็นคู่หูวิเคราะห์ความขัดแย้งเพื่อปิดคดี!
            </p>
          </div>

          {/* Case Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {CASES.map((c) => (
              <div
                key={c.id}
                className="bg-[#11151f] border border-slate-800 hover:border-amber-500/60 rounded-2xl p-6 flex flex-col justify-between transition-all group shadow-xl"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono px-2.5 py-1 rounded bg-slate-800 text-amber-300 border border-slate-700">
                      {c.caseNumber}
                    </span>
                    <div className="flex items-center gap-1 text-amber-400">
                      {Array.from({ length: 3 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`w-3.5 h-3.5 ${
                            idx < c.difficulty
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-700'
                          }`}
                        />
                      ))}
                      <span className="text-[11px] text-slate-400 ml-1">
                        {c.difficultyLabel}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-slate-100 group-hover:text-amber-300 transition-colors">
                      {c.title}
                    </h3>
                    <p className="text-xs font-mono text-slate-400 mt-0.5">{c.subtitle}</p>
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed">{c.briefing}</p>

                  <div className="grid grid-cols-2 gap-2 pt-2 text-xs text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="truncate">{c.location}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Skull className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span className="truncate">{c.victimName}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => startCase(c)}
                  className="mt-6 w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg shadow-amber-500/15"
                >
                  <FolderSearch className="w-4 h-4" />
                  เปิดแฟ้มคดี &amp; เริ่มสืบสวน
                </button>
              </div>
            ))}
          </div>

          {/* Features Highlight */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
            {[
              { title: 'ตรวจพื้นที่ & แล็บนิติเวช', desc: 'ค้นหาและสแกนหลักฐานที่ซ่อนอยู่' },
              { title: 'กระดานเชื่อมโยงคดี', desc: 'จับคู่เบาะแสเพื่อปลดล็อกความจริง' },
              { title: 'สอบสวน & ยื่นหลักฐาน', desc: 'กดดันผู้ต้องสงสัยจนจำนนต่อหลักฐาน' },
              { title: 'AI Partner แบบ No-Spoiler', desc: 'ช่วยวิเคราะห์ แต่ไม่เฉลยคำตอบ' },
            ].map((f, i) => (
              <div
                key={i}
                className="p-3.5 rounded-xl bg-[#0e121b] border border-slate-800/80 text-center"
              >
                <div className="text-xs font-semibold text-amber-300 mb-1">{f.title}</div>
                <div className="text-[11px] text-slate-400">{f.desc}</div>
              </div>
            ))}
          </div>
        </main>

        {showSettings && (
          <SettingsModal
            apiKey={apiKey}
            onSave={handleSaveApiKey}
            onClose={() => setShowSettings(false)}
          />
        )}

        {showContactAdmin && (
          <ContactAdminModal onClose={() => setShowContactAdmin(false)} />
        )}
      </div>
    );
  }

  // ==================== INVESTIGATION DESK ====================
  const tabs: { key: TabKey; label: string; icon: React.ReactNode; badge?: string }[] = [
    {
      key: 'evidence',
      label: 'หลักฐาน & พื้นที่',
      icon: <FolderSearch className="w-4 h-4" />,
      badge: `${discoveredEvidenceIds.length}/${activeCase.evidence.length}`,
    },
    {
      key: 'board',
      label: 'กระดานเชื่อมโยง',
      icon: <Network className="w-4 h-4" />,
      badge: `${solvedDeductionIds.length}/${activeCase.deductionLinks.length}`,
    },
    {
      key: 'interrogation',
      label: 'ห้องสอบสวน',
      icon: <Users className="w-4 h-4" />,
    },
    {
      key: 'timeline',
      label: 'ไทม์ไลน์',
      icon: <Clock className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#080a0f] text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-slate-800 bg-[#0c0f17]/95 backdrop-blur sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setActiveCaseId(null)}
              className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
              title="กลับไปหน้าเลือกคดี"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  {activeCase.caseNumber}
                </span>
                <h1 className="text-sm sm:text-base font-bold text-slate-100 truncate">
                  {activeCase.title}
                </h1>
              </div>
              <p className="text-[11px] text-slate-400 truncate hidden sm:block">
                ผู้เสียชีวิต: {activeCase.victimName} ({activeCase.victimRole}) •{' '}
                {activeCase.incidentTime}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden lg:flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#121723] border border-slate-800">
              <UserAvatar user={user} />
              <span className="text-xs text-slate-200 font-medium max-w-[110px] truncate">
                {user.name}
              </span>
            </div>

            <button
              onClick={() => setShowContactAdmin(true)}
              className="p-2 sm:px-3 sm:py-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer"
              title="ติดต่อแอดมิน"
            >
              <Mail className="w-4 h-4 text-cyan-400" />
              <span className="hidden md:inline">ติดต่อแอดมิน</span>
            </button>

            <button
              onClick={() => setShowSettings(true)}
              className="p-2 sm:px-3 sm:py-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer"
              title="ตั้งค่า AI"
            >
              <Settings className="w-4 h-4 text-amber-400" />
              <span className="hidden md:inline">ตั้งค่า AI</span>
            </button>

            <button
              onClick={handleLogout}
              className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 cursor-pointer"
              title="ออกจากระบบ"
            >
              <LogOut className="w-4 h-4" />
            </button>

            <button
              onClick={() => setShowAccusation(true)}
              className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-amber-500/20 cursor-pointer transition-colors"
            >
              <Gavel className="w-4 h-4" />
              ยื่นฟ้อง / ปิดคดี
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-[1440px] w-full mx-auto px-4 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1">
        {/* Left/Center Workspace */}
        <div className="lg:col-span-8 space-y-4">
          {/* Compact Case Summary Strip */}
          <div className="bg-[#11151f] border border-slate-800/90 rounded-xl p-3.5 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-300 leading-relaxed">
              <span className="font-semibold text-amber-300">สรุปเหตุการณ์: </span>
              {activeCase.briefing}
            </p>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {tabs.map((t) => {
              const active = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap border transition-all cursor-pointer ${
                    active
                      ? 'bg-amber-500/15 border-amber-500/60 text-amber-300'
                      : 'bg-[#11151f] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  {t.icon}
                  {t.label}
                  {t.badge && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">
                      {t.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Tab Panel */}
          {activeTab === 'evidence' && (
            <EvidencePanel
              caseData={activeCase}
              discoveredEvidenceIds={discoveredEvidenceIds}
              scannedEvidenceIds={scannedEvidenceIds}
              inspectedZoneIds={inspectedZoneIds}
              pinnedIds={pinnedIds}
              onInspectZone={handleInspectZone}
              onScanEvidence={handleScanEvidence}
              onTogglePin={handleTogglePin}
              onAskAIAboutEvidence={handleAskAIAboutEvidence}
            />
          )}

          {activeTab === 'board' && (
            <CaseBoardPanel
              caseData={activeCase}
              discoveredEvidenceIds={discoveredEvidenceIds}
              pinnedIds={pinnedIds}
              solvedDeductionIds={solvedDeductionIds}
              onSolveDeduction={handleSolveDeduction}
            />
          )}

          {activeTab === 'interrogation' && (
            <InterrogationPanel
              caseData={activeCase}
              discoveredEvidenceIds={discoveredEvidenceIds}
              suspectStress={suspectStress}
              logs={interrogationLogs}
              askedQuestionIds={askedQuestionIds}
              apiKey={apiKey}
              onAddLog={handleAddInterrogationLog}
              onUpdateStress={handleUpdateStress}
              onMarkQuestionAsked={handleMarkQuestionAsked}
              onUnlockEvidence={unlockEvidence}
              onContradictTimeline={handleContradictTimeline}
            />
          )}

          {activeTab === 'timeline' && (
            <TimelinePanel
              caseData={activeCase}
              contradictedTimelineIds={contradictedTimelineIds}
            />
          )}
        </div>

        {/* Right Sidebar: Detective AI Partner */}
        <div className="lg:col-span-4">
          <DetectiveAIPanel
            messages={aiMessages}
            isThinking={aiThinking}
            onSendMessage={handleAskAI}
            onQuickCrossCheck={handleQuickCrossCheck}
            onQuickNudge={handleQuickNudge}
            hasApiKey={apiKey.trim().length > 10}
          />
        </div>
      </div>

      {/* Modals */}
      {showAccusation && (
        <AccusationModal
          caseData={activeCase}
          discoveredEvidenceIds={discoveredEvidenceIds}
          solvedDeductionIds={solvedDeductionIds}
          hintsUsed={hintsUsed}
          onClose={() => setShowAccusation(false)}
          onResetCase={() => {
            setShowAccusation(false);
            startCase(activeCase);
          }}
        />
      )}

      {showSettings && (
        <SettingsModal
          apiKey={apiKey}
          onSave={handleSaveApiKey}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showContactAdmin && (
        <ContactAdminModal onClose={() => setShowContactAdmin(false)} />
      )}
    </div>
  );
}

export default App;
