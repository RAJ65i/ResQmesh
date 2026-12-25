import type { AIPriorityResult, AlertCategory, PriorityLevel } from "@/types/resq";

export interface PriorityInput {
  category: AlertCategory;
  reportedSeverity: number; // 1-5
  affectedPeople: number;
  minutesSinceAlert?: number;
  environmentalConditions?: string;
  hazardNotes?: string;
  description?: string;
}

const HIGH_RISK_KEYWORDS: Array<{ term: string; points: number; label: string }> = [
  { term: "rising water", points: 14, label: "Rising water hazard" },
  { term: "submerged", points: 14, label: "Submersion risk" },
  { term: "trapped", points: 13, label: "Individuals trapped" },
  { term: "unconscious", points: 15, label: "Unconscious casualty" },
  { term: "bleeding", points: 12, label: "Severe bleeding reported" },
  { term: "collapse", points: 14, label: "Structural collapse hazard" },
  { term: "electric", points: 12, label: "Electrical hazard" },
  { term: "gas leak", points: 15, label: "Gas leak risk" },
  { term: "fire", points: 13, label: "Active fire indicator" },
  { term: "child", points: 8, label: "Vulnerable group (children)" },
  { term: "elderly", points: 8, label: "Vulnerable group (elderly)" },
  { term: "pregnant", points: 10, label: "Vulnerable medical condition" },
  { term: "oxygen", points: 10, label: "Medical oxygen dependency" },
  { term: "night", points: 5, label: "Low-visibility night conditions" },
  { term: "storm", points: 7, label: "Active severe weather" },
  { term: "flood", points: 9, label: "Flooded environment" },
  { term: "cyclone", points: 10, label: "Cyclone wind hazard" },
  { term: "landslide", points: 14, label: "Landslide / slope failure" },
  // Tamil keyword equivalents for bilingual SOS templates
  { term: "வெள்ளம்", points: 9, label: "Flooded environment (TA)" },
  { term: "மூழ்கி", points: 14, label: "Submersion risk (TA)" },
  { term: "சிக்கியுள்ள", points: 13, label: "Individuals trapped (TA)" },
  { term: "ஆக்சிஜன்", points: 10, label: "Medical oxygen dependency (TA)" },
  { term: "முதியவர்", points: 8, label: "Vulnerable group: elderly (TA)" },
  { term: "குழந்தை", points: 8, label: "Vulnerable group: children (TA)" },
  { term: "மின்", points: 12, label: "Electrical hazard (TA)" },
  { term: "எரிவாயு", points: 15, label: "Gas leak risk (TA)" },
  { term: "தீ", points: 13, label: "Active fire indicator (TA)" },
  { term: "நிலச்சரிவு", points: 14, label: "Landslide / slope failure (TA)" },
  { term: "புயல்", points: 10, label: "Cyclone / severe storm (TA)" },
];

const CATEGORY_BASE_SCORE: Record<AlertCategory, number> = {
  STRUCTURAL_COLLAPSE: 24,
  FIRE: 24,
  MEDICAL: 22,
  TRAPPED: 22,
  FLOOD_RESCUE: 19,
  GENERAL_SOS: 15,
  SUPPLIES: 8,
};

/**
 * Suggests an emergency category from free-text descriptions (rule-based, explainable).
 */
export function suggestCategoryFromText(text: string): AlertCategory {
  const lower = text.toLowerCase();
  if (/(heart|unconscious|bleeding|injur|insulin|oxygen|medical|ambulance|மருத்துவ|ஆக்சிஜன்|மூச்சு)/.test(lower)) {
    return "MEDICAL";
  }
  if (/(collapse|rubble|cracked|building fell|debris|landslide|நிலச்சரிவு|இடிபாடு)/.test(lower)) {
    return "STRUCTURAL_COLLAPSE";
  }
  if (/(fire|smoke|burn|explosion|gas leak|தீ|புகை|எரிவாயு)/.test(lower)) {
    return "FIRE";
  }
  if (/(flood|water|boat|drown|submerg|river|dam|வெள்ளம்|நீர்|படகு)/.test(lower)) {
    return "FLOOD_RESCUE";
  }
  if (/(trapped|stuck|elevator|roof|stranded|சிக்கியுள்ள|கூரை)/.test(lower)) {
    return "TRAPPED";
  }
  if (/(food|water bottle|medicine|blanket|battery|supply|supplies|நிவாரண|குடிநீர்|உணவு)/.test(lower)) {
    return "SUPPLIES";
  }
  return "GENERAL_SOS";
}

/**
 * ResQIntelligence — Explainable Emergency Prioritization Engine.
 * Produces deterministic, human-auditable priority scores (0-100) and explanations.
 * IMPORTANT: Never makes autonomous life-critical rescue decisions.
 */
export function computeExplainablePriority(input: PriorityInput): AIPriorityResult {
  const factors: AIPriorityResult["factors"] = [];

  // 1. Category base weight
  const categoryPts = CATEGORY_BASE_SCORE[input.category] ?? 15;
  factors.push({
    label: "Category Risk",
    points: categoryPts,
    detail: `${input.category.replaceAll("_", " ")} baseline risk weight`,
  });

  // 2. Reported severity (1-5 -> 6 to 30 pts)
  const clampedSeverity = Math.max(1, Math.min(5, Math.round(input.reportedSeverity)));
  const severityPts = clampedSeverity * 6;
  factors.push({
    label: "Reported Severity",
    points: severityPts,
    detail: `Reporter severity ${clampedSeverity}/5`,
  });

  // 3. Affected people count (capped at 20 pts)
  const people = Math.max(1, Math.round(input.affectedPeople));
  const peoplePts = people === 1 ? 3 : people <= 3 ? 8 : people <= 10 ? 14 : 20;
  factors.push({
    label: "Affected People",
    points: peoplePts,
    detail: `${people} ${people === 1 ? "person" : "people"} reported impacted`,
  });

  // 4. Time elapsed since alert (capped at 12 pts)
  const mins = Math.max(0, input.minutesSinceAlert ?? 0);
  const timePts = mins >= 45 ? 12 : mins >= 20 ? 8 : mins >= 10 ? 5 : 2;
  if (mins > 0) {
    factors.push({
      label: "Elapsed Time",
      points: timePts,
      detail: `${Math.round(mins)} min since alert creation`,
    });
  }

  // 5. Environmental conditions & hazard keywords (capped at 20 pts)
  const combinedText = [
    input.environmentalConditions ?? "",
    input.hazardNotes ?? "",
    input.description ?? "",
  ]
    .join(" ")
    .toLowerCase();

  let keywordPts = 0;
  const matchedLabels: string[] = [];
  for (const kw of HIGH_RISK_KEYWORDS) {
    if (combinedText.includes(kw.term)) {
      keywordPts += kw.points;
      matchedLabels.push(kw.label);
    }
  }
  const cappedKeywordPts = Math.min(20, keywordPts);
  if (cappedKeywordPts > 0) {
    factors.push({
      label: "Hazard & Conditions",
      points: cappedKeywordPts,
      detail: matchedLabels.slice(0, 4).join(", "),
    });
  }

  const totalRaw = factors.reduce((sum, f) => sum + f.points, 0);
  const score = Math.max(0, Math.min(100, totalRaw));

  let priority: PriorityLevel;
  if (score >= 72) priority = "CRITICAL";
  else if (score >= 52) priority = "HIGH";
  else if (score >= 34) priority = "MEDIUM";
  else priority = "LOW";

  const topReasons = factors
    .slice()
    .sort((a, b) => b.points - a.points)
    .slice(0, 3)
    .map((f) => `${f.label} (+${f.points}: ${f.detail})`);

  const explanation = `Suggested ${priority} (${score}/100) driven by ${topReasons.join("; ")}. Human commander confirmation is required before dispatching rescue assets.`;

  return {
    priority,
    score,
    explanation,
    factors,
    humanReviewRequired: true,
    suggestedCategory: suggestCategoryFromText(combinedText),
  };
}

/**
 * Simple CRC-16/CCITT checksum helper matching ESP32 firmware implementation.
 */
export function computeCrc16Hex(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}
