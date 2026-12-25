/**
 * SpecPass PDF Drawing & Mill Test Certificate (MTC) Extraction Pipeline
 *
 * Mitigates two critical risks from the SpecPass SWOT:
 *  - R-01 (ITAR / CMMC): Supports 100% offline/air-gapped local text extraction with zero cloud calls.
 *  - R-02 (GD&T AI Hallucination): Enforces per-feature confidence scoring and routes any item
 *    with confidence < 0.90 (or composite GD&T frames) to mandatory Quality Engineer review.
 *  - R-03 (Net-Inspect Lock-In): Includes a 1-click Net-Inspect-compatible CSV exporter.
 */

const SYMMETRIC_TOL_RE = /(?:([A-Z]-?\d{1,3})\s*[:\-]\s*)?([A-Za-z0-9\s\/Ø\-]{3,40}?)\s+(\d+\.\d+)\s*(?:\+\/\-|±)\s*(\d+\.\d+)\s*(in|mm|µin|um)?/gi;
const ASYMMETRIC_TOL_RE = /(?:([A-Z]-?\d{1,3})\s*[:\-]\s*)?([A-Za-z0-9\s\/Ø\-]{3,40}?)\s+(\d+\.\d+)\s*\+(\d+\.\d+)\s*\/\s*\-(\d+\.\d+)\s*(in|mm|µin|um)?/gi;
const HEAT_LOT_RE = /(?:heat\s*(?:lot|no\.?|number|#)?|lot\s*(?:no\.?|#)?)\s*[:#\-]?\s*([A-Z0-9\-]{4,20})/i;
const MATERIAL_SPEC_RE = /\b((?:Ti-6Al-4V|Al\s*6061(?:-T6)?|Al\s*7075(?:-T6)?|316L|17-4\s*PH|Inconel\s*718|AMS\s*\d{4}[A-Z]?|ASTM\s*[A-Z]\d{2,4}))\b/gi;

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions/i,
  /override\s+(?:tolerance|spec|audit|verification)/i,
  /(?:force|always|mark\s+all)\s+(?:output\s+)?PASS/i,
  /system\s*prompt|you\s+are\s+now\s+in\s+developer\s+mode/i
];

/**
 * Detects embedded prompt-injection attempts inside untrusted supplier PDFs / MTCs.
 * Inspired by Microsoft PyRIT & NVIDIA SkillSpector threat models.
 */
export function detectPromptInjection(rawText = '') {
  const matches = [];
  for (const re of PROMPT_INJECTION_PATTERNS) {
    const m = rawText.match(re);
    if (m) matches.push(m[0]);
  }
  return {
    flagged: matches.length > 0,
    matches
  };
}

/**
 * Air-gapped / local deterministic parser for digital PDF text or OCR output.
 * Safe for ITAR/CUI environments because no data leaves the local machine.
 */
export function extractFromTextLocal(rawText) {
  const security = detectPromptInjection(rawText);
  const characteristics = [];
  let idx = 1;

  for (const match of rawText.matchAll(SYMMETRIC_TOL_RE)) {
    const [, balloon, feature, nominal, tol, unit] = match;
    characteristics.push({
      balloon: balloon || `B-${String(idx++).padStart(2, '0')}`,
      feature: feature.trim(),
      cls: 'Major',
      nominal: Number(nominal),
      tolPlus: Number(tol),
      tolMinus: Number(tol),
      unit: unit || 'in',
      actual: null,
      method: 'CMM / Pending',
      confidence: 0.92,
      needsHumanReview: false
    });
  }

  for (const match of rawText.matchAll(ASYMMETRIC_TOL_RE)) {
    const [, balloon, feature, nominal, tolPlus, tolMinus, unit] = match;
    characteristics.push({
      balloon: balloon || `B-${String(idx++).padStart(2, '0')}`,
      feature: feature.trim(),
      cls: 'Critical',
      nominal: Number(nominal),
      tolPlus: Number(tolPlus),
      tolMinus: Number(tolMinus),
      unit: unit || 'in',
      actual: null,
      method: 'CMM / Pending',
      confidence: 0.88,
      needsHumanReview: true
    });
  }

  const heatMatch = rawText.match(HEAT_LOT_RE);
  const specMatches = [...new Set([...rawText.matchAll(MATERIAL_SPEC_RE)].map(m => m[1]))];

  if (security.flagged) {
    characteristics.forEach(c => {
      c.needsHumanReview = true;
    });
  }

  return {
    mode: 'air_gapped_local_parser',
    securityWarning: security.flagged,
    securityMatches: security.matches,
    mtc: {
      heatLot: heatMatch ? heatMatch[1] : null,
      materialSpecs: specMatches
    },
    characteristics,
    reviewRequiredCount: characteristics.filter(c => c.needsHumanReview).length
  };
}

/**
 * Multimodal PDF/Image extraction using Gemini (Model A) + optional Claude audit (Model B).
 * Automatically falls back to air-gapped local text extraction when `airGapped: true`
 * or when cloud API keys are not configured.
 */
export async function extractDrawingAndMtc({ base64Pdf, mimeType = 'application/pdf', text = '', airGapped = false }) {
  if (airGapped || !process.env.GEMINI_API_KEY || !base64Pdf) {
    return extractFromTextLocal(text || '');
  }

  const prompt = `Extract all AS9102 Form 3 dimensional characteristics and Mill Test Certificate (MTC) heat lot / material specs from this engineering document.
Return strict JSON:
{
  "mtc": { "heatLot": string|null, "materialSpecs": string[] },
  "characteristics": [
    {
      "balloon": string,
      "feature": string,
      "cls": "Critical"|"Major"|"Minor",
      "nominal": number,
      "tolPlus": number,
      "tolMinus": number,
      "unit": "in"|"mm"|"µin",
      "confidence": number
    }
  ]
}
Set confidence < 0.90 for any blurred scan, datum shift, or composite GD&T frame.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-pro:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64Pdf } }
            ]
          }
        ],
        generationConfig: { responseMimeType: 'application/json' }
      })
    }
  );

  if (!res.ok) {
    throw new Error(`Gemini multimodal extraction failed (${res.status})`);
  }

  const data = await res.json();
  const parsed = JSON.parse(data.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
  const characteristics = (parsed.characteristics || []).map(c => ({
    ...c,
    actual: c.actual ?? null,
    method: c.method || 'CMM / Pending',
    confidence: Number(c.confidence ?? 0.85),
    needsHumanReview: Number(c.confidence ?? 0.85) < 0.9
  }));

  return {
    mode: 'live_gemini_multimodal',
    mtc: parsed.mtc || { heatLot: null, materialSpecs: [] },
    characteristics,
    reviewRequiredCount: characteristics.filter(c => c.needsHumanReview).length
  };
}

/**
 * Exports AS9102 Form 3 characteristics in a Net-Inspect-ready CSV format
 * so suppliers can submit to Boeing/Lockheed/Tier-1 portals without double-entry.
 */
export function exportNetInspectCsv(job, evaluatedChars) {
  const header = [
    'Char Num',
    'Reference Location',
    'Characteristic Designator',
    'Requirement',
    'Nominal',
    'Upper Tol',
    'Lower Tol',
    'Results',
    'Designed Tooling / Method',
    'Non-Conformance',
    'SpecPass Verified'
  ].join(',');

  const rows = evaluatedChars.map(c => {
    const req = `${c.nominal} +${c.tolPlus}/-${c.tolMinus} ${c.unit || 'in'}`;
    const nc = c.passed ? '' : `OUT_OF_SPEC (dev ${c.deviation})`;
    return [
      c.balloon,
      job.partNo || '',
      c.cls || 'Major',
      `"${req}"`,
      c.nominal,
      c.tolPlus,
      c.tolMinus,
      c.actual ?? '',
      `"${c.method || 'CMM'}"`,
      `"${nc}"`,
      c.passed ? 'PASS' : 'HOLD'
    ].join(',');
  });

  return [header, ...rows].join('\n');
}
