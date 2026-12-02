import { InciAnalysisResult, InciIngredientFinding } from "./types";

interface InciRule {
  pattern: RegExp;
  normalized: string;
  role: string;
  comedogenicity: number;
  irritancy: number;
  malasseziaFlag?: boolean;
  fragranceOrSensitizer?: boolean;
  pregnancyCaution?: boolean;
  conflictTag?: string;
  note: string;
}

const INCI_RULES: InciRule[] = [
  {
    pattern: /\b(retinol|tretinoin|retinaldehyde|adapalene|retinyl palmitate|bakuchiol|tazarotene)\b/i,
    normalized: "Retinoid / Vitamin A Derivative",
    role: "Cellular Turnover / Rx-Class Active",
    comedogenicity: 0,
    irritancy: 4,
    pregnancyCaution: true,
    conflictTag: "retinoid",
    note: "Accelerates epidermal turnover; avoid stacking simultaneously with AHA/BHA acids or benzoyl peroxide.",
  },
  {
    pattern: /\b(glycolic acid|lactic acid|mandelic acid|tartaric acid|malic acid)\b/i,
    normalized: "Alpha-Hydroxy Acid (AHA)",
    role: "Chemical Exfoliant",
    comedogenicity: 0,
    irritancy: 3,
    conflictTag: "exfoliant_acid",
    note: "Increases photosensitivity and transepidermal permeability; space away from prescription retinoids.",
  },
  {
    pattern: /\b(salicylic acid|beta hydroxy|betaine salicylate|willow bark)\b/i,
    normalized: "Salicylic Acid (BHA)",
    role: "Lipophilic Pore Exfoliant",
    comedogenicity: 0,
    irritancy: 3,
    conflictTag: "salicylate",
    note: "Dissolves intrafollicular sebum plugs; monitor for stinging when paired with retinoids or compromised barrier.",
  },
  {
    pattern: /\b(benzoyl peroxide)\b/i,
    normalized: "Benzoyl Peroxide",
    role: "Antimicrobial Oxidizer",
    comedogenicity: 0,
    irritancy: 4,
    conflictTag: "benzoyl_peroxide",
    note: "Degrades non-encapsulated tretinoin and oxidizes Vitamin C on direct co-application.",
  },
  {
    pattern: /\b(ascorbic acid|l-ascorbic|ethyl ascorbic|ascorbyl)\b/i,
    normalized: "Vitamin C / Ascorbic Derivative",
    role: "Antioxidant / Tyrosinase Modulator",
    comedogenicity: 0,
    irritancy: 2,
    conflictTag: "vitamin_c",
    note: "Best applied in AM under SPF; low-pH L-ascorbic can sting rosacea or barrier-compromised skin.",
  },
  {
    pattern: /\b(azelaic acid|potassium azeloyl)\b/i,
    normalized: "Azelaic Acid",
    role: "Anti-inflammatory / Pigment Modulator",
    comedogenicity: 0,
    irritancy: 1,
    note: "Pregnancy-safe dicarboxylic acid suitable for rosacea, acne, and melasma.",
  },
  {
    pattern: /\b(niacinamide|nicotinamide)\b/i,
    normalized: "Niacinamide (Vitamin B3)",
    role: "Barrier & Sebum Regulator",
    comedogenicity: 0,
    irritancy: 0,
    note: "Supports endogenous ceramide synthesis and reduces melanosome transfer.",
  },
  {
    pattern: /\b(ceramide|cholesterol|phytosphingosine|sphingosine)\b/i,
    normalized: "Physiologic Stratum Corneum Lipid",
    role: "Barrier Matrix Repair",
    comedogenicity: 0,
    irritancy: 0,
    note: "Rebuilds lamellar lipid bilayers and buffers retinoid irritation.",
  },
  {
    pattern: /\b(panthenol|madecassoside|centella|allantoin|bisabolol|ectoin)\b/i,
    normalized: "Soothing / Humectant Repair Agent",
    role: "Anti-Erythema / Calming",
    comedogenicity: 0,
    irritancy: 0,
    note: "Reduces neurogenic inflammation and supports barrier recovery.",
  },
  {
    pattern: /\b(squalane|glycerin|sodium hyaluronate|hyaluronic acid|propanediol|betaine)\b/i,
    normalized: "Non-Comedogenic Humectant / Emollient",
    role: "Hydration / Malassezia-Safe Lipid",
    comedogenicity: 0,
    irritancy: 0,
    note: "Hydrates without triggering Malassezia yeast proliferation or comedones.",
  },
  {
    pattern: /\b(isopropyl myristate|isopropyl palmitate|myristyl myristate|butyl stearate)\b/i,
    normalized: "Comedogenic Fatty Ester",
    role: "Heavy Emollient Ester",
    comedogenicity: 5,
    irritancy: 1,
    malasseziaFlag: true,
    conflictTag: "comedogenic_high",
    note: "High follicular comedogenicity (4–5/5) and Malassezia substrate; avoid in acne-prone areas.",
  },
  {
    pattern: /\b(cocos nucifera|coconut oil|cocoa butter|theobroma cacao|wheat germ oil|lauric acid)\b/i,
    normalized: "Comedogenic Plant Butter / Oil",
    role: "Occlusive Lipid",
    comedogenicity: 4,
    irritancy: 1,
    malasseziaFlag: true,
    conflictTag: "comedogenic_high",
    note: "High lauric/oleic ester load prone to clogging follicles and feeding seborrheic yeast.",
  },
  {
    pattern: /\b(lanolin|lanolin alcohol|acetylated lanolin)\b/i,
    normalized: "Lanolin Derivative",
    role: "Animal Wax Occlusive",
    comedogenicity: 3,
    irritancy: 2,
    fragranceOrSensitizer: true,
    conflictTag: "lanolin",
    note: "Known contact allergen for eczema/rosacea patients and moderately comedogenic.",
  },
  {
    pattern: /\b(polysorbate|stearic acid|oleic acid|caprylic\/capric triglyceride|shea butter|butyrospermum)\b/i,
    normalized: "Fatty Acid / Polysorbate Ester",
    role: "Emulsifier / Rich Emollient",
    comedogenicity: 2,
    irritancy: 0,
    malasseziaFlag: true,
    note: "Generally safe for dry skin, but polysorbates and long-chain fatty acids can flare seborrheic dermatitis.",
  },
  {
    pattern: /\b(parfum|fragrance|limonene|linalool|geraniol|citronellol|eugenol|lavender|lavandula|peppermint|menthol|eucalyptus|tea tree|citrus)\b/i,
    normalized: "Fragrance / Volatile Essential Oil",
    role: "Aromatic Sensitizer",
    comedogenicity: 0,
    irritancy: 4,
    fragranceOrSensitizer: true,
    conflictTag: "fragrance",
    note: "Frequent cause of allergic/irritant contact dermatitis, especially on rosacea or retinized skin.",
  },
  {
    pattern: /\b(alcohol denat|sd alcohol|ethanol|isopropyl alcohol|witch hazel|hamamelis)\b/i,
    normalized: "Volatile Short-Chain Alcohol / Astringent",
    role: "Solvent / Degreasing Agent",
    comedogenicity: 0,
    irritancy: 3,
    conflictTag: "drying_alcohol",
    note: "Strips stratum corneum lipids and worsens stinging when combined with Rx topicals.",
  },
  {
    pattern: /\b(sodium lauryl sulfate|sls)\b/i,
    normalized: "Sodium Lauryl Sulfate",
    role: "Harsh Anionic Surfactant",
    comedogenicity: 3,
    irritancy: 5,
    conflictTag: "harsh_surfactant",
    note: "Disrupts epidermal proteins and barrier lipids; avoid on facial skin.",
  },
  {
    pattern: /\b(hydroquinone|arbutin)\b/i,
    normalized: "Tyrosinase Depigmenting Agent",
    role: "Pigment Suppressor",
    comedogenicity: 0,
    irritancy: 2,
    pregnancyCaution: true,
    conflictTag: "hydroquinone",
    note: "Avoid hydroquinone during pregnancy; do not layer directly with peroxide agents (causes temporary staining).",
  },
];

export function analyzeInciList(params: {
  inciText: string;
  activeRxNames?: string[];
  allergies?: string[];
  pregnantOrNursing?: boolean;
  barrierCompromised?: boolean;
  acneProne?: boolean;
  seborrheic?: boolean;
}): InciAnalysisResult {
  const rawTokens = params.inciText
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1);

  const rxJoined = (params.activeRxNames ?? []).join(" ").toLowerCase();
  const hasRetinoidRx = /tretinoin|adapalene|retinoid|retinol/.test(rxJoined);
  const hasTretinoinRx = /tretinoin/.test(rxJoined);
  const hasBpoRx = /benzoyl/.test(rxJoined);

  const allergyJoined = (params.allergies ?? []).join(" ").toLowerCase();
  const allergicSalicylates = /salicylate|aspirin/.test(allergyJoined);
  const allergicFragrance = /fragrance|essential/.test(allergyJoined);
  const allergicLanolin = /lanolin/.test(allergyJoined);
  const allergicBpo = /benzoyl/.test(allergyJoined);

  const findings: InciIngredientFinding[] = [];
  const flaggedConflicts = new Set<string>();
  let penalty = 0;
  let barrierBonus = 0;
  let strippingCount = 0;

  for (const token of rawTokens) {
    const matched = INCI_RULES.find((rule) => rule.pattern.test(token));
    if (!matched) {
      findings.push({
        rawName: token,
        normalizedName: token,
        role: "Base / Vehicle / Inactive",
        comedogenicity: 0,
        irritancy: 0,
        malasseziaFlag: false,
        fragranceOrSensitizer: false,
        pregnancyCaution: false,
        rxConflicts: [],
        note: "Standard cosmetic solvent, thickener, or preservative without major active conflict flags.",
      });
      continue;
    }

    const rxConflicts: string[] = [];

    if (matched.conflictTag === "exfoliant_acid" && hasRetinoidRx) {
      const msg = "Additive irritation: AHA/BHA exfoliant overlaps with prescribed retinoid.";
      rxConflicts.push(msg);
      flaggedConflicts.add(msg);
      penalty += 18;
    }
    if (matched.conflictTag === "salicylate" && hasRetinoidRx) {
      const msg = "Salicylic acid + Rx retinoid increases barrier desquamation if used in same routine.";
      rxConflicts.push(msg);
      flaggedConflicts.add(msg);
      penalty += 14;
    }
    if (matched.conflictTag === "benzoyl_peroxide" && hasTretinoinRx) {
      const msg = "Chemical oxidation: Benzoyl peroxide inactivates non-microsphere tretinoin on co-application.";
      rxConflicts.push(msg);
      flaggedConflicts.add(msg);
      penalty += 24;
    }
    if (matched.conflictTag === "hydroquinone" && hasBpoRx) {
      const msg = "Benzoyl peroxide + Hydroquinone can cause temporary dark epidermal staining.";
      rxConflicts.push(msg);
      flaggedConflicts.add(msg);
      penalty += 18;
    }
    if (matched.conflictTag === "retinoid" && hasRetinoidRx) {
      const msg = "Duplicate retinoid stacking risks severe retinoid dermatitis.";
      rxConflicts.push(msg);
      flaggedConflicts.add(msg);
      penalty += 25;
    }
    if (params.barrierCompromised && matched.irritancy >= 3) {
      const msg = "High irritancy load unsuitable while stratum corneum barrier is compromised.";
      rxConflicts.push(msg);
      flaggedConflicts.add(msg);
      penalty += 18;
    }
    if (params.pregnantOrNursing && matched.pregnancyCaution) {
      const msg = "Pregnancy/lactation exclusion flagged for this ingredient.";
      rxConflicts.push(msg);
      flaggedConflicts.add(msg);
      penalty += 30;
    }
    if (allergicSalicylates && matched.conflictTag === "salicylate") {
      const msg = "Patient allergy alert: Salicylate sensitivity matched.";
      rxConflicts.push(msg);
      flaggedConflicts.add(msg);
      penalty += 35;
    }
    if (allergicFragrance && matched.fragranceOrSensitizer) {
      const msg = "Patient allergy alert: Fragrance / volatile oil sensitivity matched.";
      rxConflicts.push(msg);
      flaggedConflicts.add(msg);
      penalty += 30;
    }
    if (allergicLanolin && matched.conflictTag === "lanolin") {
      const msg = "Patient allergy alert: Lanolin sensitivity matched.";
      rxConflicts.push(msg);
      flaggedConflicts.add(msg);
      penalty += 30;
    }
    if (allergicBpo && matched.conflictTag === "benzoyl_peroxide") {
      const msg = "Patient allergy alert: Benzoyl peroxide sensitivity matched.";
      rxConflicts.push(msg);
      flaggedConflicts.add(msg);
      penalty += 35;
    }

    if (params.acneProne && matched.comedogenicity >= 3) {
      const msg = `Comedogenic rating ${matched.comedogenicity}/5 may worsen follicular clogging.`;
      rxConflicts.push(msg);
      flaggedConflicts.add(msg);
      penalty += 14;
    }
    if (params.seborrheic && matched.malasseziaFlag) {
      const msg = "Malassezia (seborrheic yeast) lipid substrate flagged.";
      rxConflicts.push(msg);
      flaggedConflicts.add(msg);
      penalty += 12;
    }

    if (matched.irritancy >= 3) strippingCount++;
    if (matched.normalized.includes("Lipid") || matched.normalized.includes("Repair") || matched.normalized.includes("Humectant")) {
      barrierBonus += 1;
    }
    if (matched.fragranceOrSensitizer) penalty += 7;

    findings.push({
      rawName: token,
      normalizedName: matched.normalized,
      role: matched.role,
      comedogenicity: matched.comedogenicity,
      irritancy: matched.irritancy,
      malasseziaFlag: Boolean(matched.malasseziaFlag),
      fragranceOrSensitizer: Boolean(matched.fragranceOrSensitizer),
      pregnancyCaution: Boolean(matched.pregnancyCaution),
      rxConflicts,
      note: matched.note,
    });
  }

  const compatibilityScore = Math.max(5, Math.min(100, 100 - penalty));
  const verdict: InciAnalysisResult["verdict"] =
    compatibilityScore >= 80 && flaggedConflicts.size === 0
      ? "Compatible"
      : compatibilityScore >= 55
        ? "Use With Caution"
        : "Conflict Detected";

  const barrierImpact: InciAnalysisResult["barrierImpact"] =
    strippingCount >= 2
      ? "Drying / Stripping"
      : barrierBonus >= 2 && strippingCount === 0
        ? "Supportive"
        : "Neutral";

  const recommendations: string[] = [];
  if (flaggedConflicts.size === 0) {
    recommendations.push(
      "No direct active clashes detected against your clinical profile; patch-test along jawline for 48 hours before full-face use."
    );
  } else {
    recommendations.push(
      "Separate exfoliating acids or peroxide washes to morning/alternate days rather than layering with PM retinoids."
    );
  }
  if (barrierImpact === "Drying / Stripping") {
    recommendations.push(
      "Follow or replace this formula with a fragrance-free 3:1:1 ceramide moisturizer to prevent transepidermal water loss."
    );
  }
  if (params.pregnantOrNursing && findings.some((f) => f.pregnancyCaution)) {
    recommendations.push(
      "Discontinue retinoid/hydroquinone-containing formulas during pregnancy or nursing; favor Azelaic Acid and Zinc Oxide SPF."
    );
  }

  return {
    totalIngredients: findings.length,
    compatibilityScore,
    verdict,
    barrierImpact,
    flaggedConflicts: Array.from(flaggedConflicts),
    findings,
    recommendations,
  };
}
