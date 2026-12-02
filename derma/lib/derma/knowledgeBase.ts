import {
  ClinicalIntake,
  ConcernCategory,
  FacialZoneId,
  FitzpatrickType,
  OpticalTelemetry,
} from "./types";

export const FACIAL_ZONES: {
  id: FacialZoneId;
  label: string;
  regionGroup: string;
}[] = [
  { id: "forehead", label: "Forehead", regionGroup: "Upper Face" },
  { id: "glabella", label: "Glabella / T-Zone", regionGroup: "Upper Face" },
  { id: "temples", label: "Temples", regionGroup: "Upper Face" },
  { id: "periorbital", label: "Periorbital / Under-Eye", regionGroup: "Mid Face" },
  { id: "nose", label: "Nasal Bridge & Ala", regionGroup: "Mid Face" },
  { id: "left_cheek", label: "Left Malar Cheek", regionGroup: "Mid Face" },
  { id: "right_cheek", label: "Right Malar Cheek", regionGroup: "Mid Face" },
  { id: "nasolabial", label: "Nasolabial Folds", regionGroup: "Lower Face" },
  { id: "perioral", label: "Perioral Area", regionGroup: "Lower Face" },
  { id: "chin", label: "Chin / Mentum", regionGroup: "Lower Face" },
  { id: "jawline", label: "Jawline / Submental", regionGroup: "Lower Face" },
];

export const CONCERN_OPTIONS: {
  id: ConcernCategory;
  label: string;
  clinicalTag: string;
}[] = [
  { id: "inflammatory_acne", label: "Inflammatory Papules & Pustules", clinicalTag: "Acne Vulgaris" },
  { id: "comedonal_acne", label: "Blackheads & Closed Comedones", clinicalTag: "Comedonal" },
  { id: "hormonal_cystic", label: "Deep Jawline Nodules / Cysts", clinicalTag: "Nodulocystic" },
  { id: "pie_red_marks", label: "Post-Acne Red Marks (PIE)", clinicalTag: "Vascular Erythema" },
  { id: "pih_dark_spots", label: "Post-Acne Dark Spots (PIH)", clinicalTag: "Hyperpigmentation" },
  { id: "melasma", label: "Symmetrical Pigment Patches", clinicalTag: "Melasma" },
  { id: "rosacea_flushing", label: "Central Facial Flushing & Veins", clinicalTag: "Rosacea" },
  { id: "perioral_dermatitis", label: "Clusters Around Mouth / Nose", clinicalTag: "Perioral" },
  { id: "seborrheic_flaking", label: "Greasy Scaling Around Brows / Nose", clinicalTag: "Seborrheic" },
  { id: "barrier_dehydration", label: "Stinging, Tightness & Barrier Loss", clinicalTag: "Xerosis / Barrier" },
  { id: "enlarged_pores_sebum", label: "Excess Sebum & Prominent Pores", clinicalTag: "Seborrhea" },
  { id: "photoaging_lines", label: "Fine Lines & Photodamage", clinicalTag: "Photoaging" },
];

export const CURRENT_ACTIVES_OPTIONS = [
  "Tretinoin / Retinoid (Rx)",
  "Adapalene 0.1%",
  "OTC Retinol",
  "Salicylic Acid (BHA)",
  "Glycolic / Lactic Acid (AHA)",
  "Benzoyl Peroxide",
  "Azelaic Acid",
  "Vitamin C (L-Ascorbic)",
  "Niacinamide",
  "Hydroquinone",
  "Topical Steroid (Hydrocortisone+)",
  "Oral Antibiotic (Doxy/Mino)",
  "Spironolactone",
  "Isotretinoin (Recent 6 mos)",
];

export const ALLERGY_OPTIONS = [
  "No Known Drug Allergies (NKDA)",
  "Salicylates / Aspirin",
  "Benzoyl Peroxide",
  "Sulfa / Sulfonamides",
  "Fragrance / Essential Oils",
  "Lanolin",
  "Propylene Glycol",
  "Clindamycin / Macrolides",
];

export const FITZPATRICK_INFO: Record<
  FitzpatrickType,
  { label: string; description: string }
> = {
  I: { label: "Type I", description: "Very fair, always burns, never tans" },
  II: { label: "Type II", description: "Fair, burns easily, tans minimally" },
  III: { label: "Type III", description: "Medium, sometimes mild burn, tans uniformly" },
  IV: { label: "Type IV", description: "Olive / light brown, minimal burn, tans easily" },
  V: { label: "Type V", description: "Brown, rarely burns, high PIH sensitivity" },
  VI: { label: "Type VI", description: "Deeply pigmented, very rarely burns, highest PIH propensity" },
};

export interface ConditionGuideItem {
  id: string;
  name: string;
  icdCode: string;
  category: string;
  hallmarkSigns: string[];
  preferredZones: FacialZoneId[];
  firstLineActives: string[];
  avoidTriggers: string[];
  summary: string;
  presetConcerns: ConcernCategory[];
}

export const CONDITION_LIBRARY: ConditionGuideItem[] = [
  {
    id: "acne_vulgaris",
    name: "Acne Vulgaris (Mixed Comedonal & Inflammatory)",
    icdCode: "L70.0",
    category: "Follicular / Pilosebaceous",
    hallmarkSigns: [
      "Open/closed comedones paired with erythematous papules and pustules",
      "Sebum overproduction across T-zone and cheeks",
      "Residual post-inflammatory marks (PIE or PIH)",
    ],
    preferredZones: ["forehead", "nose", "left_cheek", "right_cheek", "chin"],
    firstLineActives: ["Adapalene 0.1% or Tretinoin 0.025%", "Benzoyl Peroxide 2.5%", "Clindamycin 1%"],
    avoidTriggers: ["Heavy isopropyl myristate esters", "Unbuffered scrub exfoliation", "Steroid creams"],
    summary:
      "Driven by follicular hyperkeratinization, Cutibacterium acnes proliferation, sebum oxidation, and perifollicular inflammation. Combination retinoid + antimicrobial therapy prevents resistance.",
    presetConcerns: ["inflammatory_acne", "comedonal_acne", "enlarged_pores_sebum"],
  },
  {
    id: "hormonal_acne",
    name: "Androgen-Mediated / Hormonal Jawline Acne",
    icdCode: "L70.8",
    category: "Endocrine-Modulated Pilosebaceous",
    hallmarkSigns: [
      "Deep, tender erythematous nodules along lower third of face",
      "Predictable luteal-phase or cyclical flares",
      "Higher risk of atrophic scarring and persistent PIE/PIH",
    ],
    preferredZones: ["jawline", "chin", "perioral"],
    firstLineActives: ["Azelaic Acid 15%", "Adapalene 0.1% / Tretinoin", "Niacinamide 4% (plus medical oral options)"],
    avoidTriggers: ["Picking deep nodules", "Over-drying alcohol toners", "High-glycemic spikes"],
    summary:
      "Deep dermal inflammation along the U-zone driven by androgen sensitivity at sebaceous receptors. Requires anti-inflammatory comedolytics and careful barrier preservation.",
    presetConcerns: ["hormonal_cystic", "inflammatory_acne", "pih_dark_spots"],
  },
  {
    id: "rosacea_etr_ppr",
    name: "Erythematotelangiectatic / Papulopustular Rosacea",
    icdCode: "L71.9",
    category: "Neurovascular Inflammatory",
    hallmarkSigns: [
      "Persistent centrofacial erythema sparing the periorbital rim",
      "Transient flushing triggered by heat, UV, spicy foods, or stress",
      "Dome-shaped papules without comedones; heightened product stinging",
    ],
    preferredZones: ["left_cheek", "right_cheek", "nose", "glabella", "chin"],
    firstLineActives: ["Azelaic Acid 15%", "Metronidazole 0.75% / Ivermectin 1%", "Mineral Zinc Oxide SPF 50"],
    avoidTriggers: ["AHA/BHA acids", "Denatured alcohol", "Menthol/eucalyptus", "Hot steam"],
    summary:
      "Dysregulated innate immunity (cathelicidin LL-37) and neurovascular hyperreactivity. Therapy prioritizes Demodex/inflammation control and strict UV/heat avoidance.",
    presetConcerns: ["rosacea_flushing", "barrier_dehydration"],
  },
  {
    id: "melasma_pih",
    name: "Melasma & Post-Inflammatory Hyperpigmentation (PIH)",
    icdCode: "L81.1 / L81.0",
    category: "Melanogenesis / Pigmentary",
    hallmarkSigns: [
      "Symmetric reticulated brown/slate patches on malar cheeks, forehead, upper lip (Melasma)",
      "Focal hyperpigmented macules at sites of prior acne or trauma (PIH)",
      "Rapid darkening after visible light and UVA exposure",
    ],
    preferredZones: ["left_cheek", "right_cheek", "forehead", "perioral"],
    firstLineActives: ["Azelaic Acid 15–20%", "Tranexamic Acid 3–5%", "Niacinamide 4–5%", "Tinted Iron-Oxide Mineral SPF"],
    avoidTriggers: ["Unprotected UVA/visible light", "Irritating peels on Fitzpatrick IV–VI", "Heat/sauna exposure"],
    summary:
      "Hyperactive melanocytes stimulated by UV, visible blue light, hormones, or cytokine cascades. Multi-pathway tyrosinase + melanosome transfer blockade with strict photoprotection is essential.",
    presetConcerns: ["melasma", "pih_dark_spots"],
  },
  {
    id: "perioral_dermatitis",
    name: "Perioral / Periorificial Dermatitis",
    icdCode: "L71.0",
    category: "Eczematous / Rosacea-Spectrum",
    hallmarkSigns: [
      "Clusters of tiny monomorphic red papules and fine scale around mouth/nasolabial folds",
      "Characteristic 2–5 mm clear spared rim immediately bordering the vermilion lip",
      "Frequently triggered or worsened by topical corticosteroids or heavy occlusives",
    ],
    preferredZones: ["perioral", "nasolabial", "chin"],
    firstLineActives: ["Zero-therapy washout of steroids", "Azelaic Acid 15%", "Metronidazole 0.75%", "Minimalist barrier gel"],
    avoidTriggers: ["Topical hydrocortisone/steroids", "Fluoridated toothpaste contact", "Heavy petrolatum/lanolin balms"],
    summary:
      "Follicular barrier disruption around facial orifices. Immediate cessation of topical steroids (expecting brief rebound) and ultra-minimalist anti-inflammatory topicals are required.",
    presetConcerns: ["perioral_dermatitis", "barrier_dehydration"],
  },
  {
    id: "seborrheic_dermatitis",
    name: "Facial Seborrheic Dermatitis",
    icdCode: "L21.9",
    category: "Yeast-Mediated Inflammatory",
    hallmarkSigns: [
      "Erythematous patches with yellowish greasy scale in nasolabial folds, glabella, eyebrows",
      "Pruritus or burning worsened by cold dry weather and stress",
      "Associated scalp flaking",
    ],
    preferredZones: ["glabella", "nasolabial", "nose", "forehead"],
    firstLineActives: ["Ketoconazole 2% wash/cream", "Ciclopirox 1%", "Zinc Pyrithione", "Squalane-only hydration"],
    avoidTriggers: ["Long-chain fatty acid plant oils (olive/coconut)", "High-potency facial steroids long-term"],
    summary:
      "Inflammatory response to Malassezia yeast lipases breaking down sebum into irritating oleic acid. Antifungal clearance paired with Malassezia-safe squalane barrier care.",
    presetConcerns: ["seborrheic_flaking", "barrier_dehydration"],
  },
  {
    id: "barrier_compromise",
    name: "Compromised Stratum Corneum / Irritant Dermatitis",
    icdCode: "L24.9",
    category: "Epidermal Barrier Dysfunction",
    hallmarkSigns: [
      "Immediate stinging even when applying bland water or basic moisturizers",
      "Shiny tight appearance paired with fine micro-flaking",
      "Often induced by stacking retinoids, AHAs, BHAs, and foaming cleansers",
    ],
    preferredZones: ["left_cheek", "right_cheek", "perioral", "forehead"],
    firstLineActives: ["Ceramide NP/AP/EOP 3:1:1", "Panthenol 2–5%", "Centella Madecassoside", "Active acid pause (14 days)"],
    avoidTriggers: ["All exfoliating acids", "Retinoids during acute phase", "Sodium lauryl sulfate cleansers"],
    summary:
      "Depletion of intercellular lamellar lipids (ceramides, cholesterol, free fatty acids) leading to elevated transepidermal water loss (TEWL). Requires complete active pause before re-introducing Rx topicals.",
    presetConcerns: ["barrier_dehydration", "pie_red_marks"],
  },
  {
    id: "photoaging_texture",
    name: "Photoaging, Fine Lines & Solar Elastosis",
    icdCode: "L57.8",
    category: "Extrinsic Cutaneous Aging",
    hallmarkSigns: [
      "Periorbital and forehead fine rhytides, dull uneven texture",
      "Solar lentigines and loss of dermal elasticity",
      "History of cumulative moderate-to-high UV exposure",
    ],
    preferredZones: ["periorbital", "forehead", "temples", "left_cheek", "right_cheek"],
    firstLineActives: ["Tretinoin 0.025–0.05%", "L-Ascorbic Acid 15% + Ferulic", "Peptides + Broad-Spectrum SPF 50"],
    avoidTriggers: ["Unprotected midday UV", "Tanning/phototoxicity"],
    summary:
      "Matrix metalloproteinase upregulation and collagen I/III degradation from chronic UV exposure. Gold-standard topical retinoid therapy induces dermal neocollagenesis over 12–24 weeks.",
    presetConcerns: ["photoaging_lines", "pih_dark_spots"],
  },
];

export interface ActiveReferenceItem {
  name: string;
  classLabel: string;
  typicalConc: string;
  targets: string;
  pregnancySafe: boolean;
  conflictWith: string[];
  evidenceGrade: "A (Gold Standard)" | "B (Strong Clinical)";
}

export const ACTIVE_REFERENCE_MATRIX: ActiveReferenceItem[] = [
  {
    name: "Tretinoin",
    classLabel: "1st-Gen Prescription Retinoid",
    typicalConc: "0.025% – 0.05%",
    targets: "Comedones, inflammatory acne, PIH, photoaging",
    pregnancySafe: false,
    conflictWith: ["Non-encapsulated Benzoyl Peroxide (same time)", "High-% AHA/BHA same night"],
    evidenceGrade: "A (Gold Standard)",
  },
  {
    name: "Adapalene",
    classLabel: "3rd-Gen Naphthoic Retinoid",
    typicalConc: "0.1% – 0.3%",
    targets: "Acne vulgaris, follicular keratinization, lower irritation than tretinoin",
    pregnancySafe: false,
    conflictWith: ["Concurrent AHA/BHA peels", "Waxing / epilation"],
    evidenceGrade: "A (Gold Standard)",
  },
  {
    name: "Azelaic Acid",
    classLabel: "Dicarboxylic Acid",
    typicalConc: "10% OTC – 15–20% Rx",
    targets: "Rosacea papules, PIE/PIH, melasma, pregnancy-safe acne",
    pregnancySafe: true,
    conflictWith: ["Minimal conflicts; may tingle on wet skin"],
    evidenceGrade: "A (Gold Standard)",
  },
  {
    name: "Clindamycin + Benzoyl Peroxide",
    classLabel: "Topical Lincosamide + Peroxide",
    typicalConc: "1% / 2.5%",
    targets: "Inflammatory papules/pustules; BPO prevents bacterial resistance",
    pregnancySafe: true,
    conflictWith: ["Tretinoin (oxidizes if layered simultaneously)", "Bleaches fabrics"],
    evidenceGrade: "A (Gold Standard)",
  },
  {
    name: "Ivermectin / Metronidazole",
    classLabel: "Anti-Demodex / Anti-inflammatory",
    typicalConc: "1% / 0.75%",
    targets: "Papulopustular rosacea, perioral dermatitis",
    pregnancySafe: false,
    conflictWith: ["Metronidazole generally safe; consult OB for Ivermectin"],
    evidenceGrade: "A (Gold Standard)",
  },
  {
    name: "Tranexamic Acid + Niacinamide",
    classLabel: "Plasminogen Inhibitor + B3",
    typicalConc: "3–5% TXA / 4–5% B3",
    targets: "Melasma, PIH, vascular erythema, barrier ceramide synthesis",
    pregnancySafe: true,
    conflictWith: ["Low-pH L-Ascorbic flushing if sensitive (minimal real conflict)"],
    evidenceGrade: "B (Strong Clinical)",
  },
  {
    name: "Salicylic Acid (BHA)",
    classLabel: "Lipophilic Beta-Hydroxy Acid",
    typicalConc: "0.5% – 2.0%",
    targets: "Sebaceous filaments, blackheads, oily T-zone",
    pregnancySafe: true,
    conflictWith: ["Prescription retinoids on same night", "Compromised barrier"],
    evidenceGrade: "A (Gold Standard)",
  },
  {
    name: "Ceramides + Panthenol + Squalane",
    classLabel: "Physiologic Lamellar Lipid",
    typicalConc: "3:1:1 Molar Ratio",
    targets: "TEWL reduction, retinoid buffering, irritant dermatitis repair",
    pregnancySafe: true,
    conflictWith: ["None — universally supportive"],
    evidenceGrade: "A (Gold Standard)",
  },
];

export const SAMPLE_INCI_PRESETS: {
  label: string;
  productType: string;
  inci: string;
}[] = [
  {
    label: "Active Exfoliating Toner (High Risk with Rx)",
    productType: "Exfoliant",
    inci: "Aqua, Glycolic Acid, Salicylic Acid, Propanediol, Hamamelis Virginiana (Witch Hazel) Water, Polysorbate 20, Parfum, Limonene, Linalool, Phenoxyethanol",
  },
  {
    label: "Barrier Ceramide Recovery Cream",
    productType: "Moisturizer",
    inci: "Aqua, Glycerin, Squalane, Caprylic/Capric Triglyceride, Panthenol, Ceramide NP, Ceramide AP, Ceramide EOP, Cholesterol, Phytosphingosine, Madecassoside, Carbomer, Ethylhexylglycerin",
  },
  {
    label: "Comedogenic Rich Oil Balm",
    productType: "Face Oil / Balm",
    inci: "Cocos Nucifera (Coconut) Oil, Isopropyl Myristate, Butyrospermum Parkii Butter, Lanolin, Stearic Acid, Tocopherol,Lavandula Angustifolia Oil, Geraniol",
  },
];

export interface ClinicalDemoCase {
  id: string;
  title: string;
  subtitle: string;
  palette: { base: string; blush: string; spot: string };
  telemetry: Omit<OpticalTelemetry, "capturedAt" | "snapshotDataUrl">;
  intake: ClinicalIntake;
}

export const DEMO_CLINICAL_CASES: ClinicalDemoCase[] = [
  {
    id: "acne_pie",
    title: "Mixed Acne + Post-Acne PIE",
    subtitle: "Jawline & malar pustules with red marks, mild barrier stress",
    palette: { base: "#E6C7B3", blush: "#D17B72", spot: "#B86058" },
    telemetry: {
      source: "preset",
      angleCount: 2,
      imageWidth: 640,
      imageHeight: 640,
      skinCoveragePct: 68,
      ambientLuminance: 164,
      lightingQuality: "optimal",
      sharpnessScore: 84,
      estimatedFitzpatrick: "III",
      itaAngleDeg: 31,
      erythemaIndex: 62,
      melaninVariance: 44,
      sebumShineIndex: 58,
      texturePoreIndex: 66,
      periorbitalDelta: 18,
      zoneMetrics: [
        { zone: "forehead", label: "Forehead", erythema: 41, pigmentVariance: 32, sebumShine: 69, textureContrast: 55 },
        { zone: "left_cheek", label: "Left Malar Cheek", erythema: 68, pigmentVariance: 49, sebumShine: 48, textureContrast: 71 },
        { zone: "right_cheek", label: "Right Malar Cheek", erythema: 64, pigmentVariance: 46, sebumShine: 50, textureContrast: 67 },
        { zone: "nose", label: "Nasal Bridge & Ala", erythema: 52, pigmentVariance: 30, sebumShine: 74, textureContrast: 62 },
        { zone: "chin", label: "Chin / Mentum", erythema: 71, pigmentVariance: 51, sebumShine: 54, textureContrast: 74 },
      ],
    },
    intake: {
      patientName: "Aarohi Mehta",
      patientInitials: "A.M.",
      exactAge: "28",
      patientContact: "aarohi.m@patient-portal.local",
      ageGroup: "25-34",
      biologicalSex: "female",
      description:
        "Recurring tender red bumps along my jawline and lower cheeks that worsen a week before my cycle, plus flat pink marks left behind for months and oily T-zone shine by midday.",
      affectedZones: ["jawline", "chin", "left_cheek", "right_cheek"],
      primaryConcerns: ["inflammatory_acne", "hormonal_cystic", "pie_red_marks"],
      lesionCount: "6-15",
      duration: "over_6_months",
      onsetPattern: "cyclical_hormonal",
      symptoms: {
        painTenderness: 5,
        itchPruritus: 1,
        burningStinging: 3,
        tightnessFlaking: 2,
      },
      skinType: "combination",
      fitzpatrick: "III",
      barrierStatus: "sensitized",
      currentActives: ["Salicylic Acid (BHA)", "Niacinamide"],
      usesDailySpf: true,
      cleanserStyle: "foaming",
      safety: {
        pregnantOrNursing: false,
        tryingToConceive: false,
        allergies: ["No Known Drug Allergies (NKDA)"],
        recentProcedures: false,
        topicalSteroidUse: false,
        keloidHistory: false,
        suspiciousChangingLesion: false,
        systemicSymptoms: false,
      },
      lifestyle: {
        uvExposure: "moderate",
        stressLevel: 4,
        sleepHours: "6-7h",
        climate: "humid",
        maskOrFriction: false,
      },
    },
  },
  {
    id: "rosacea_barrier",
    title: "Centrofacial Rosacea + Barrier Stress",
    subtitle: "Malar flushing, stinging with acids, no comedones",
    palette: { base: "#EBD2C5", blush: "#D96A63", spot: "#C75A53" },
    telemetry: {
      source: "preset",
      angleCount: 1,
      imageWidth: 640,
      imageHeight: 640,
      skinCoveragePct: 71,
      ambientLuminance: 170,
      lightingQuality: "optimal",
      sharpnessScore: 81,
      estimatedFitzpatrick: "II",
      itaAngleDeg: 43,
      erythemaIndex: 79,
      melaninVariance: 29,
      sebumShineIndex: 31,
      texturePoreIndex: 48,
      periorbitalDelta: 22,
      zoneMetrics: [
        { zone: "forehead", label: "Forehead", erythema: 44, pigmentVariance: 25, sebumShine: 35, textureContrast: 39 },
        { zone: "left_cheek", label: "Left Malar Cheek", erythema: 84, pigmentVariance: 33, sebumShine: 28, textureContrast: 52 },
        { zone: "right_cheek", label: "Right Malar Cheek", erythema: 82, pigmentVariance: 31, sebumShine: 29, textureContrast: 50 },
        { zone: "nose", label: "Nasal Bridge & Ala", erythema: 76, pigmentVariance: 26, sebumShine: 42, textureContrast: 46 },
        { zone: "chin", label: "Chin / Mentum", erythema: 58, pigmentVariance: 28, sebumShine: 30, textureContrast: 41 },
      ],
    },
    intake: {
      patientName: "Elena Rostova",
      patientInitials: "E.R.",
      exactAge: "38",
      patientContact: "elena.r@patient-portal.local",
      ageGroup: "35-44",
      biologicalSex: "female",
      description:
        "My cheeks and nose flush hot and bright red after warm showers, sun, or spicy meals. Everything stings right now, even glycolic toner, with tiny red bumps on my cheeks.",
      affectedZones: ["left_cheek", "right_cheek", "nose", "glabella"],
      primaryConcerns: ["rosacea_flushing", "barrier_dehydration"],
      lesionCount: "6-15",
      duration: "over_6_months",
      onsetPattern: "chronic_persistent",
      symptoms: {
        painTenderness: 2,
        itchPruritus: 3,
        burningStinging: 8,
        tightnessFlaking: 6,
      },
      skinType: "sensitive",
      fitzpatrick: "II",
      barrierStatus: "compromised",
      currentActives: ["Glycolic / Lactic Acid (AHA)", "OTC Retinol"],
      usesDailySpf: false,
      cleanserStyle: "exfoliating",
      safety: {
        pregnantOrNursing: false,
        tryingToConceive: false,
        allergies: ["Fragrance / Essential Oils"],
        recentProcedures: false,
        topicalSteroidUse: false,
        keloidHistory: false,
        suspiciousChangingLesion: false,
        systemicSymptoms: false,
      },
      lifestyle: {
        uvExposure: "high",
        stressLevel: 3,
        sleepHours: "7-9h",
        climate: "dry_cold",
        maskOrFriction: false,
      },
    },
  },
  {
    id: "melasma_pregnancy",
    title: "Melasma / PIH (Pregnancy-Safe Protocol)",
    subtitle: "Fitzpatrick IV symmetric pigment patches with gestation guardrail",
    palette: { base: "#C49573", blush: "#B37A5B", spot: "#8B5B40" },
    telemetry: {
      source: "preset",
      angleCount: 1,
      imageWidth: 640,
      imageHeight: 640,
      skinCoveragePct: 69,
      ambientLuminance: 156,
      lightingQuality: "optimal",
      sharpnessScore: 86,
      estimatedFitzpatrick: "IV",
      itaAngleDeg: 14,
      erythemaIndex: 28,
      melaninVariance: 78,
      sebumShineIndex: 42,
      texturePoreIndex: 38,
      periorbitalDelta: 24,
      zoneMetrics: [
        { zone: "forehead", label: "Forehead", erythema: 24, pigmentVariance: 74, sebumShine: 48, textureContrast: 34 },
        { zone: "left_cheek", label: "Left Malar Cheek", erythema: 31, pigmentVariance: 83, sebumShine: 39, textureContrast: 40 },
        { zone: "right_cheek", label: "Right Malar Cheek", erythema: 30, pigmentVariance: 81, sebumShine: 40, textureContrast: 39 },
        { zone: "nose", label: "Nasal Bridge & Ala", erythema: 27, pigmentVariance: 61, sebumShine: 52, textureContrast: 36 },
        { zone: "chin", label: "Chin / Mentum", erythema: 26, pigmentVariance: 54, sebumShine: 41, textureContrast: 35 },
      ],
    },
    intake: {
      patientName: "Sana Kapoor",
      patientInitials: "S.K.",
      exactAge: "31",
      patientContact: "sana.k@patient-portal.local",
      ageGroup: "25-34",
      biologicalSex: "female",
      description:
        "Symmetrical brown patches spreading across both upper cheekbones and forehead over the last 4 months during pregnancy, darkening quickly in outdoor sunlight.",
      affectedZones: ["left_cheek", "right_cheek", "forehead", "perioral"],
      primaryConcerns: ["melasma", "pih_dark_spots"],
      lesionCount: "0-5",
      duration: "2_to_6_months",
      onsetPattern: "gradual_progression",
      symptoms: {
        painTenderness: 0,
        itchPruritus: 0,
        burningStinging: 1,
        tightnessFlaking: 2,
      },
      skinType: "normal",
      fitzpatrick: "IV",
      barrierStatus: "intact",
      currentActives: ["Vitamin C (L-Ascorbic)"],
      usesDailySpf: true,
      cleanserStyle: "gentle_hydrating",
      safety: {
        pregnantOrNursing: true,
        tryingToConceive: false,
        allergies: ["No Known Drug Allergies (NKDA)"],
        recentProcedures: false,
        topicalSteroidUse: false,
        keloidHistory: false,
        suspiciousChangingLesion: false,
        systemicSymptoms: false,
      },
      lifestyle: {
        uvExposure: "high",
        stressLevel: 2,
        sleepHours: "7-9h",
        climate: "humid",
        maskOrFriction: false,
      },
    },
  },
];
