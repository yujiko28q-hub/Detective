import type { CaseData, EvidenceItem, Suspect } from '../types/game';

interface AIContext {
  caseData: CaseData;
  discoveredEvidenceIds: string[];
  scannedEvidenceIds: string[];
  inspectedZoneIds: string[];
  solvedDeductionIds: string[];
  contradictedTimelineIds: string[];
}

export async function queryGeminiAPI(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string | null> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.5,
            maxOutputTokens: 500,
          },
        }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return typeof text === 'string' && text.trim().length > 0 ? text.trim() : null;
  } catch {
    return null;
  }
}

export function generateLocalCrossCheck(ctx: AIContext): string {
  const { caseData, discoveredEvidenceIds, scannedEvidenceIds, contradictedTimelineIds } = ctx;
  const discovered = caseData.evidence.filter((e) => discoveredEvidenceIds.includes(e.id));

  const findings: string[] = [];

  if (caseData.id === 'case-obsidian-vault') {
    if (discoveredEvidenceIds.includes('ev-vault-log') && discoveredEvidenceIds.includes('ev-gate-log')) {
      findings.push(
        '• **ความขัดแย้งเวลา 20:30 vs 21:54 น.**: บันทึกประตูหน้าระบุว่าคิรินทร์ออกตึกไปแล้ว แต่ Token `#MNT-04` ที่เปิดห้องนิรภัยตอน 21:54 น. ใช้ได้เฉพาะเครื่องมือของฝ่ายช่างเท่านั้น'
      );
    }
    if (discoveredEvidenceIds.includes('ev-wedge')) {
      findings.push(
        '• **ช่องโหว่ประตูหนีไฟ**: ลิ่มไม้ที่ประตูหนีไฟชั้นใต้ดินทำให้คนร้ายสามารถสแกนออกหน้าตึกแล้วแอบกลับเข้ามาโดยไม่ทิ้ง Log ได้'
      );
    }
    if (
      scannedEvidenceIds.includes('ev-autopsy') &&
      discoveredEvidenceIds.includes('ev-shoeprint')
    ) {
      findings.push(
        '• **สารเคมีตรงกัน**: คราบแกรไฟต์และจาระบีบนบาดแผลของ ดร.กวินท์ ตรงกับรอยรองเท้าเซฟตี้เบอร์ 42 ที่บันไดหนีไฟ'
      );
    }
    if (discoveredEvidenceIds.includes('ev-fake-appraisal') && !contradictedTimelineIds.includes('tl-wipada-claim')) {
      findings.push(
        '• **ข้อสงสัยเรื่องวิภาดา**: คุณพบเอกสารประเมินราคาปลอมแล้ว ลองนำไปยื่นจี้ถามวิภาดาในห้องสอบสวนดูครับว่าเธอโกหกเรื่องอยู่ชั้น 2 หรือไม่'
      );
    }
  } else {
    if (discoveredEvidenceIds.includes('ev2-tea-cup') && discoveredEvidenceIds.includes('ev2-phone-log')) {
      findings.push(
        '• **ไทม์ไลน์สารพิษ**: คุณหญิงยังคุยโทรศัพท์ได้ปกติถึง 20:48 น. ดังนั้นพิษไม่ได้อยู่ในชาตอน 20:30 น. แน่นอน'
      );
    }
    if (discoveredEvidenceIds.includes('ev2-water-glass') && scannedEvidenceIds.includes('ev2-water-glass')) {
      findings.push(
        '• **จุดพบไซยาไนด์**: ผลแล็บพบไซยาไนด์ใน **แก้วน้ำแร่** ไม่ใช่ถ้วยชา แปลว่าคนร้ายลงมือในช่วงไฟดับ (20:50–20:58 น.)'
      );
    }
    if (discoveredEvidenceIds.includes('ev2-candle-wax')) {
      findings.push(
        '• **รอยเทียนบนบันไดคนใช้**: มีคนเดินจากห้องครัวขึ้นชั้น 2 ในช่วงไฟดับ ลองนำไปจี้ถามคนที่อ้างว่าอยู่ในครัวตลอดเวลาครับ'
      );
    }
    if (discoveredEvidenceIds.includes('ev2-brooch')) {
      findings.push(
        '• **เข็มกลัดเพชรหักงอ**: มีรอยยื้อยุดในความมืด ลองสังเกตว่าผู้ต้องสงสัยคนไหนมีบาดแผลที่มือหรือข้อมือ'
      );
    }
  }

  if (findings.length === 0) {
    return `จากการตรวจสอบหลักฐานที่มีอยู่ (${discovered.length} ชิ้น) ยังไม่พบจุดขัดแย้งที่ชัดเจนพอครับ\n\n**คำแนะนำ:** ลองไปตรวจ **พื้นที่เกิดเหตุ** เพื่อหาหลักฐานเพิ่ม และกด **สแกนนิติเวช** บนหลักฐานที่มีเพื่อดูข้อมูลที่ซ่อนอยู่`;
  }

  return `**📊 รายงาน Cross-Check ความขัดแย้ง (จากหลักฐานที่คุณพบแล้ว):**\n\n${findings.join(
    '\n\n'
  )}\n\n*หมายเหตุ: ลองนำหลักฐานที่ขัดแย้งไป **ยื่นจี้ถามผู้ต้องสงสัย** หรือ **เชื่อมโยงคู่หลักฐานบนกระดานสืบสวน** เพื่อเปิดเผยความจริงทั้งหมดครับ*`;
}

export function generateLocalNudge(ctx: AIContext): string {
  const { caseData, discoveredEvidenceIds, scannedEvidenceIds, inspectedZoneIds, solvedDeductionIds } = ctx;

  const uninspectedZone = caseData.sceneZones.find((z) => !inspectedZoneIds.includes(z.id));
  if (uninspectedZone) {
    return `💡 **คำแนะนำจาก Detective AI:**\nคุณยังไม่ได้ตรวจสอบพื้นที่ **"${uninspectedZone.name}"** เลยครับ ลองเข้าไปค้นหาหลักฐานในจุดนั้นดูก่อน อาจมีเบาะแสสำคัญซ่อนอยู่`;
  }

  const unscanned = caseData.evidence.find(
    (e) => discoveredEvidenceIds.includes(e.id) && !scannedEvidenceIds.includes(e.id)
  );
  if (unscanned) {
    return `💡 **คำแนะนำจาก Detective AI:**\nหลักฐาน **"${unscanned.title}"** ยังไม่ได้ผ่านการสแกนนิติเวชครับ ลองกดปุ่ม **ตรวจนิติเวช** ในแฟ้มหลักฐานเพื่อดูข้อมูลเชิงลึก`;
  }

  const unsolvedDeduction = caseData.deductionLinks.find(
    (d) =>
      !solvedDeductionIds.includes(d.id) &&
      d.pair.every((id) => id.startsWith('sus') || discoveredEvidenceIds.includes(id))
  );
  if (unsolvedDeduction) {
    return `💡 **คำแนะนำจาก Detective AI:**\nตอนนี้คุณมีหลักฐานเพียงพอที่จะเชื่อมโยงความสัมพันธ์ใหม่บน **กระดานสืบสวน (Case Board)** แล้วครับ ลองจับคู่หลักฐานที่เกี่ยวข้องกับเวลาเกิดเหตุหรืออาวุธ/สารพิษดู!`;
  }

  return `💡 **คำแนะนำจาก Detective AI:**\nคุณรวบรวมเบาะแสสำคัญได้เกือบครบแล้วครับ ลองทบทวนคำให้การใน **ห้องสอบสวน** โดยนำหลักฐานมัดตัวไป **ยื่นจี้ถาม** ผู้ต้องสงสัยที่มีพิรุธที่สุด จากนั้นกด **ยื่นฟ้อง / ปิดคดี** ได้เลย!`;
}

export async function askDetectiveAI(
  question: string,
  ctx: AIContext,
  apiKey?: string
): Promise<string> {
  const q = question.toLowerCase();

  // Strict non-spoiler rule check
  if (
    q.includes('ใครคือฆาตกร') ||
    q.includes('ใครฆ่า') ||
    q.includes('เฉลย') ||
    q.includes('who is the killer') ||
    q.includes('บอกคำตอบ')
  ) {
    return '🕵️‍♂️ **กฎของนักสืบ:** ผมไม่สามารถบอกชื่อฆาตกรหรือเฉลยคดีให้คุณตรงๆ ได้ครับ!\n\nภารกิจนี้ **คุณต้องใช้หลักฐานและเหตุผลไขคดีด้วยตัวเอง** แต่ถ้าคุณอยากรู้ว่าหลักฐานชิ้นไหนขัดแย้งกับคำให้การของใคร ลองถามเจาะจงมาได้เลย หรือกดปุ่ม **Cross-Check ความขัดแย้ง** ด้านบนครับ';
  }

  if (apiKey && apiKey.trim().length > 10) {
    const discoveredText = ctx.caseData.evidence
      .filter((e) => ctx.discoveredEvidenceIds.includes(e.id))
      .map(
        (e) =>
          `- ${e.title}: ${e.description}${
            ctx.scannedEvidenceIds.includes(e.id) ? ` [ผลนิติเวช: ${e.forensicNote}]` : ''
          }`
      )
      .join('\n');

    const suspectsText = ctx.caseData.suspects
      .map((s) => `- ${s.name} (${s.role}): ${s.alibi}`)
      .join('\n');

    const sysPrompt = `คุณคือ "Detective AI" ผู้ช่วยนักสืบอัจฉริยะในเกมสืบสวนสอบสวน ตอบเป็นภาษาไทยที่กระชับ ชัดเจน และน่าตื่นเต้น
กฎเหล็ก: ห้ามเฉลยหรือฟันธงว่าใครคือฆาตกรโดยเด็ดขาด ให้วิเคราะห์เฉพาะข้อมูลที่นักสืบค้นพบแล้ว ช่วยชี้จุดขัดแย้ง ตั้งคำถามชวนคิด และแนะนำขั้นตอนการสืบสวนต่อ

ข้อมูลคดี: ${ctx.caseData.title} - ${ctx.caseData.briefing}
ผู้ต้องสงสัย:
${suspectsText}

หลักฐานที่นักสืบค้นพบแล้ว:
${discoveredText}`;

    const aiRes = await queryGeminiAPI(apiKey.trim(), sysPrompt, question);
    if (aiRes) return aiRes;
  }

  // Smart local matching
  const matchedEvidence: EvidenceItem[] = ctx.caseData.evidence.filter(
    (e) =>
      ctx.discoveredEvidenceIds.includes(e.id) &&
      (q.includes(e.title.toLowerCase()) || e.tags.some((t) => q.includes(t.toLowerCase())))
  );

  const matchedSuspect: Suspect | undefined = ctx.caseData.suspects.find(
    (s) =>
      q.includes(s.name.split(' ')[0].toLowerCase()) ||
      q.includes(s.role.toLowerCase())
  );

  if (matchedSuspect) {
    return `🔎 **วิเคราะห์ข้อมูลของ ${matchedSuspect.name} (${matchedSuspect.role}):**\n• **คำให้การที่อยู่:** ${matchedSuspect.alibi}\n• **ข้อสังเกตเบื้องต้น:** ${matchedSuspect.motiveHint}\n\nลองตรวจสอบว่าหลักฐานที่คุณมีสามารถหักล้างคำให้การช่วงเวลาดังกล่าวได้หรือไม่ โดยนำหลักฐานไป **ยื่นจี้ถาม** ในห้องสอบสวนครับ`;
  }

  if (matchedEvidence.length > 0) {
    const ev = matchedEvidence[0];
    const isScanned = ctx.scannedEvidenceIds.includes(ev.id);
    return `🧪 **วิเคราะห์หลักฐาน "${ev.title}":**\n${ev.description}\n\n${
      isScanned
        ? `**ผลนิติเวช:** ${ev.forensicNote}`
        : '⚠️ *หลักฐานนี้ยังไม่ได้สแกนนิติเวช ลองกดปุ่มสแกนในแฟ้มหลักฐานเพื่อดูเบาะแสเชิงลึกครับ*'
    }`;
  }

  if (q.includes('ขัดแย้ง') || q.includes('พิรุธ') || q.includes('โกหก')) {
    return generateLocalCrossCheck(ctx);
  }

  if (q.includes('ทำยังไง') || q.includes('ไปต่อ') || q.includes('ใบ้') || q.includes('hint')) {
    return generateLocalNudge(ctx);
  }

  return `ผมรับทราบประเด็น **"${question}"** แล้วครับ\n\nในขั้นตอนนี้แนะนำให้คุณ:\n1. เช็ค **ความขัดแย้งของเวลา** ในแท็บ *ไทม์ไลน์*\n2. นำหลักฐานที่สแกนแล้วไป **ยื่นจี้ถามผู้ต้องสงสัย** ใน *ห้องสอบสวน*\n3. ใช้ปุ่ม **Cross-Check** หรือ **ขอคำใบ้** ด้านบนเพื่อให้ผมช่วยประมวลผลหลักฐานที่มีอยู่ตอนนี้ครับ`;
}

export async function askSuspectFreeform(
  suspect: Suspect,
  question: string,
  caseData: CaseData,
  apiKey?: string
): Promise<{ text: string; stressDelta: number }> {
  if (apiKey && apiKey.trim().length > 10) {
    const isCulprit = caseData.solution.culpritId === suspect.id;
    const sysPrompt = `คุณสวมบทบาทเป็น "${suspect.name}" (${suspect.role}) ผู้ต้องสงสัยในคดี "${caseData.title}"
บุคลิก: ${suspect.personality}
คำให้การที่อยู่ของคุณ: ${suspect.alibi}
สถานะความจริง: ${
      isCulprit
        ? 'คุณคือคนร้ายตัวจริง แต่คุณต้องพยายามปฏิเสธและรักษาคำให้การไว้ ห้ามสารภาพง่ายๆ เว้นแต่ถูกหลักฐานมัดตัวแน่นหนา'
        : 'คุณไม่ใช่ฆาตกร แต่อาจมีความลับเล็กน้อยที่ไม่อยากเปิดเผย'
    }
ตอบคำถามนักสืบเป็นภาษาไทย 1-3 ประโยคให้สมจริงตามบทบาท`;

    const aiRes = await queryGeminiAPI(apiKey.trim(), sysPrompt, question);
    if (aiRes) return { text: aiRes, stressDelta: 5 };
  }

  const q = question.toLowerCase();
  for (const kr of suspect.keywordResponses) {
    if (kr.keywords.some((k) => q.includes(k.toLowerCase()))) {
      return { text: kr.response, stressDelta: kr.stressDelta ?? 10 };
    }
  }

  return { text: suspect.defaultEvadeResponse, stressDelta: 0 };
}
