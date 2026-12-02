import {
  ConcernCategory,
  ExtractedNlpSignals,
  FacialZoneId,
} from "./types";

interface PatternRule<T> {
  regex: RegExp;
  payload: T;
}

const MORPHOLOGY_RULES: PatternRule<{ label: string; category: ConcernCategory }>[] = [
  {
    regex: /\b(papule|pustule|pimple|whitehead|breakout|zit|blemish|acne|pus)\b/i,
    payload: { label: "Inflammatory Acne", category: "inflammatory_acne" },
  },
  {
    regex: /\b(blackhead|comedone|closed comedone|clogged pore|congestion|textured bump)\b/i,
    payload: { label: "Comedonal Congestion", category: "comedonal_acne" },
  },
  {
    regex: /\b(cyst|cystic|nodule|deep bump|under-skin|blind pimple|hormonal)\b/i,
    payload: { label: "Deep / Hormonal Nodules", category: "hormonal_cystic" },
  },
  {
    regex: /\b(red mark|pink mark|pie|post-inflammatory erythema|lingering redness)\b/i,
    payload: { label: "Post-Acne PIE Marks", category: "pie_red_marks" },
  },
  {
    regex: /\b(dark spot|hyperpigmentation|pih|brown mark|scar mark|discoloration)\b/i,
    payload: { label: "Post-Acne PIH", category: "pih_dark_spots" },
  },
  {
    regex: /\b(melasma|symmetric patch|brown patch|upper lip shadow|sun patch|mask of pregnancy)\b/i,
    payload: { label: "Melasma / Pigment Patch", category: "melasma" },
  },
  {
    regex: /\b(rosacea|flush|flushing|broken capillar|telangiectasia|redness|ruddy)\b/i,
    payload: { label: "Rosacea / Vascular Flushing", category: "rosacea_flushing" },
  },
  {
    regex: /\b(around mouth|around my mouth|perioral|nasolabial bump|lip border)\b/i,
    payload: { label: "Perioral Dermatitis", category: "perioral_dermatitis" },
  },
  {
    regex: /\b(flak|greasy scale|dandruff|seborrheic|peeling around nose|eyebrow flake)\b/i,
    payload: { label: "Seborrheic Scaling", category: "seborrheic_flaking" },
  },
  {
    regex: /\b(sting|burn|tight|dehydrat|barrier|over-exfoliat|raw|sensitiz)\b/i,
    payload: { label: "Barrier Compromise", category: "barrier_dehydration" },
  },
  {
    regex: /\b(oily|greasy|shine|shiny|enlarged pore|sebum)\b/i,
    payload: { label: "Seborrhea / Large Pores", category: "enlarged_pores_sebum" },
  },
  {
    regex: /\b(fine line|wrinkle|crow.?s feet|photoaging|sun damage|sagging|crepey)\b/i,
    payload: { label: "Photoaging / Fine Lines", category: "photoaging_lines" },
  },
];

const ZONE_RULES: PatternRule<FacialZoneId>[] = [
  { regex: /\b(forehead|brow line)\b/i, payload: "forehead" },
  { regex: /\b(between brow|between eyebrow|glabella|t-zone)\b/i, payload: "glabella" },
  { regex: /\b(temple|temples)\b/i, payload: "temples" },
  { regex: /\b(under.?eye|eye area|periorbital|eyelid)\b/i, payload: "periorbital" },
  { regex: /\b(nose|nasal|nostril)\b/i, payload: "nose" },
  { regex: /\b(cheek|cheeks|malar)\b/i, payload: "left_cheek" },
  { regex: /\b(cheek|cheeks|malar)\b/i, payload: "right_cheek" },
  { regex: /\b(nasolabial|smile line|nose crease)\b/i, payload: "nasolabial" },
  { regex: /\b(around mouth|upper lip|perioral|lip corner)\b/i, payload: "perioral" },
  { regex: /\b(chin|mentum)\b/i, payload: "chin" },
  { regex: /\b(jaw|jawline|lower face|neck line)\b/i, payload: "jawline" },
];

const TRIGGER_RULES: PatternRule<string>[] = [
  { regex: /\b(period|cycle|menstrual|pms|hormon|ovulat|luteal)\b/i, payload: "Hormonal cycle" },
  { regex: /\b(sun|uv|outdoor|heat|hot shower|sauna|humid)\b/i, payload: "Heat / UV exposure" },
  { regex: /\b(stress|exam|work|lack of sleep|insomnia)\b/i, payload: "Stress / poor sleep" },
  { regex: /\b(new product|acid|retinol|tretinoin|glycolic|salicylic|peel|scrub)\b/i, payload: "Active / product irritation" },
  { regex: /\b(spicy|alcohol|wine|caffeine|dairy|sugar)\b/i, payload: "Dietary / vasodilator trigger" },
  { regex: /\b(mask|helmet|chin strap|pillow|friction)\b/i, payload: "Mechanical friction" },
  { regex: /\b(steroid|hydrocortisone|cortisone)\b/i, payload: "Topical steroid exposure" },
];

const SYMPTOM_RULES: PatternRule<string>[] = [
  { regex: /\b(pain|painful|tender|throb|ache|sore)\b/i, payload: "Tender / painful lesions" },
  { regex: /\b(itch|itchy|prurit|scratch)\b/i, payload: "Pruritus (itch)" },
  { regex: /\b(sting|stinging|burn|burning|smarting)\b/i, payload: "Stinging / burning" },
  { regex: /\b(tight|dry|flak|peel|chapped)\b/i, payload: "Tightness / desquamation" },
  { regex: /\b(oily|shiny|greasy)\b/i, payload: "Excess sebum" },
];

const SAFETY_CUE_RULES: PatternRule<{
  label: string;
  severity: "caution" | "red_flag";
}>[] = [
  {
    regex: /\b(pregnan|nursing|breastfeed|trying to conceive|expecting)\b/i,
    payload: { label: "Pregnancy / Lactation Guardrail", severity: "caution" },
  },
  {
    regex: /\b(hydrocortisone|steroid cream|clobetasol|betamethasone|mometasone)\b/i,
    payload: { label: "Topical Steroid Rebound Risk", severity: "caution" },
  },
  {
    regex: /\b(bleeding mole|changing mole|asymmetric mole|growing dark lesion|oozing crust|fever|swollen eye|cellulitis|severe pus|rapid spreading)\b/i,
    payload: { label: "Red-Flag Lesion / Systemic Sign", severity: "red_flag" },
  },
];

export function extractClinicalSignals(description: string): ExtractedNlpSignals {
  const text = description.trim();
  if (!text) {
    return {
      matchedMorphologies: [],
      matchedZones: [],
      matchedTriggers: [],
      matchedSymptoms: [],
      matchedSafetyCues: [],
      inferredSeverityBoost: 0,
    };
  }

  const matchedMorphologies: ExtractedNlpSignals["matchedMorphologies"] = [];
  const seenCategories = new Set<ConcernCategory>();
  for (const rule of MORPHOLOGY_RULES) {
    const match = text.match(rule.regex);
    if (match && !seenCategories.has(rule.payload.category)) {
      seenCategories.add(rule.payload.category);
      matchedMorphologies.push({ ...rule.payload, term: match[0] });
    }
  }

  const matchedZones: ExtractedNlpSignals["matchedZones"] = [];
  const seenZones = new Set<FacialZoneId>();
  for (const rule of ZONE_RULES) {
    const match = text.match(rule.regex);
    if (match && !seenZones.has(rule.payload)) {
      seenZones.add(rule.payload);
      matchedZones.push({ zone: rule.payload, term: match[0] });
    }
  }

  const matchedTriggers = Array.from(
    new Set(
      TRIGGER_RULES.filter((r) => r.regex.test(text)).map((r) => r.payload)
    )
  );

  const matchedSymptoms = Array.from(
    new Set(
      SYMPTOM_RULES.filter((r) => r.regex.test(text)).map((r) => r.payload)
    )
  );

  const matchedSafetyCues: ExtractedNlpSignals["matchedSafetyCues"] = [];
  for (const rule of SAFETY_CUE_RULES) {
    const match = text.match(rule.regex);
    if (match) {
      matchedSafetyCues.push({ ...rule.payload, term: match[0] });
    }
  }

  const severeLexicon =
    /\b(severe|painful|deep|months|years|scarring|worsening|everything stings)\b/gi;
  const severeHits = text.match(severeLexicon)?.length ?? 0;

  return {
    matchedMorphologies,
    matchedZones,
    matchedTriggers,
    matchedSymptoms,
    matchedSafetyCues,
    inferredSeverityBoost: Math.min(20, severeHits * 5),
  };
}
