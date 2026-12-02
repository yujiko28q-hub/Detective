export type EvidenceCategory = 'forensic' | 'digital' | 'document' | 'physical';

export interface EvidenceItem {
  id: string;
  title: string;
  category: EvidenceCategory;
  summary: string;
  /** Detailed description visible immediately upon collection */
  description: string;
  /** Unlocked after running Detective AI Forensic Scan */
  forensicNote: string;
  /** Whether the player starts with this evidence or must discover it */
  initiallyDiscovered: boolean;
  /** Optional location or source label */
  foundAt: string;
  /** Timestamp relevant to this evidence (e.g., "21:54 น.") */
  timestamp?: string;
  /** Keywords for AI & interrogation matching */
  tags: string[];
}

export interface SceneZone {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  /** Evidence IDs unlocked when inspecting this zone */
  unlocksEvidenceIds: string[];
  /** Inspection flavor text shown when searched */
  inspectionResult: string;
}

export interface GuidedQuestion {
  id: string;
  question: string;
  answer: string;
  /** Optional evidence ID required to unlock this question */
  requiresEvidenceId?: string;
  /** Optional evidence ID unlocked by asking this question */
  unlocksEvidenceId?: string;
  /** Stress increase (0-100) when asked */
  stressDelta?: number;
  /** Marks a timeline event ID as contradicted if relevant */
  contradictsTimelineId?: string;
}

export interface ConfrontationRule {
  evidenceId: string;
  reaction: string;
  /** Whether this evidence directly exposes a lie/contradiction */
  isContradiction: boolean;
  stressDelta: number;
  unlocksEvidenceId?: string;
  contradictsTimelineId?: string;
}

export interface KeywordResponse {
  keywords: string[];
  response: string;
  stressDelta?: number;
}

export interface Suspect {
  id: string;
  name: string;
  role: string;
  age: number;
  avatarColor: string;
  initials: string;
  alibi: string;
  motiveHint: string;
  personality: string;
  initialStress: number;
  guidedQuestions: GuidedQuestion[];
  confrontations: ConfrontationRule[];
  keywordResponses: KeywordResponse[];
  defaultEvadeResponse: string;
}

export interface TimelineEvent {
  id: string;
  time: string;
  title: string;
  description: string;
  source: string;
  /** 'confirmed' | 'claim' | 'gap' */
  status: 'confirmed' | 'claim' | 'gap';
  relatedSuspectId?: string;
  /** If true, can be marked contradicted during gameplay */
  canBeContradicted?: boolean;
}

export interface DeductionLink {
  id: string;
  /** Two IDs (can be evidence IDs or suspect IDs) in any order */
  pair: [string, string];
  title: string;
  insight: string;
  /** Optional evidence ID unlocked when the player connects these two on the board */
  unlocksEvidenceId?: string;
}

export interface MotiveOption {
  id: string;
  label: string;
}

export interface CaseSolution {
  culpritId: string;
  motiveId: string;
  keyEvidenceIds: string[];
  /** Minimum 2 key evidence items needed, or exact match scoring */
  summaryNarrative: string;
  stepByStepTruth: string[];
}

export interface CaseData {
  id: string;
  caseNumber: string;
  title: string;
  subtitle: string;
  difficulty: 1 | 2 | 3;
  difficultyLabel: string;
  location: string;
  incidentTime: string;
  victimName: string;
  victimRole: string;
  briefing: string;
  aiInitialBrief: string;
  sceneZones: SceneZone[];
  evidence: EvidenceItem[];
  suspects: Suspect[];
  timeline: TimelineEvent[];
  deductionLinks: DeductionLink[];
  motiveOptions: MotiveOption[];
  solution: CaseSolution;
}

export interface AIMessage {
  id: string;
  sender: 'user' | 'ai' | 'system';
  text: string;
  timestamp: string;
  badge?: string;
}

export interface InterrogationMessage {
  id: string;
  sender: 'detective' | 'suspect' | 'system';
  text: string;
  evidenceUsed?: string;
  isContradiction?: boolean;
}

export interface UserProfile {
  id?: string;
  name: string;
  email: string;
  picture?: string;
  initials: string;
  isGoogleAuth: boolean;
  accessToken?: string;
}
