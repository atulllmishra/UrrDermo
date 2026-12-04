import { buildClinicalDossier } from "./clinicalDossier";
import { FACIAL_ZONES } from "./knowledgeBase";
import { extractClinicalSignals } from "./nlpExtractor";
import {
  ClinicalAssessment,
  ClinicalIntake,
  ConcernCategory,
  DiagnosticCandidate,
  OpticalTelemetry,
  PrescriptionItem,
  RoutineStep,
  SafetyAuditEntry,
  VerifiedPrescription,
} from "./types";

interface ConditionScoreEntry {
  id: string;
  name: string;
  icdCode: string;
  score: number;
  summary: string;
  evidenceDrivers: string[];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function generateIdentifiers(): {
  rxId: string;
  receiptId: string;
  patientId: string;
  stampCode: string;
} {
  const yr = new Date().getUTCFullYear();
  const rxDigits = Math.floor(100000 + Math.random() * 900000);
  const rcDigits = Math.floor(100000 + Math.random() * 900000);
  const ptDigits = Math.floor(10000 + Math.random() * 90000);
  return {
    rxId: `RX-UD-${yr}-${rxDigits}`,
    receiptId: `RCP-UD-${yr}-${rcDigits}`,
    patientId: `PT-UD-${ptDigits}`,
    stampCode: `URRDERMO-CLINIC-${yr}-${rxDigits.toString(36).toUpperCase()}`,
  };
}

export function synthesizeClinicalEvaluation(
  intake: ClinicalIntake,
  telemetry: OpticalTelemetry | null,
  aiModelLabel = "UrrDermo Clinical Engine v2.4 (Deterministic Multi-Modal)"
): {
  assessment: ClinicalAssessment;
  prescriptionDraft: Omit<
    VerifiedPrescription,
    "verificationHash" | "hmacSignature"
  >;
  extractedNlp: ReturnType<typeof extractClinicalSignals>;
} {
  const extractedNlp = extractClinicalSignals(intake.description);
  const allConcerns = new Set<ConcernCategory>(intake.primaryConcerns);
  for (const m of extractedNlp.matchedMorphologies) {
    allConcerns.add(m.category);
  }

  const allZones = new Set(intake.affectedZones);
  for (const z of extractedNlp.matchedZones) {
    allZones.add(z.zone);
  }

  const erythema = telemetry?.erythemaIndex ?? 45;
  const melaninVar = telemetry?.melaninVariance ?? 35;
  const sebum = telemetry?.sebumShineIndex ?? 42;
  const texture = telemetry?.texturePoreIndex ?? 44;

  const isPregnant =
    intake.safety.pregnantOrNursing ||
    intake.safety.tryingToConceive ||
    extractedNlp.matchedSafetyCues.some((c) =>
      c.label.includes("Pregnancy")
    );

  const allergySet = new Set(
    intake.safety.allergies.map((a) => a.toLowerCase())
  );
  const hasBpoAllergy = allergySet.has("benzoyl peroxide");
  const hasClindaAllergy = allergySet.has("clindamycin / macrolides");
  const hasSalicylateAllergy = allergySet.has("salicylates / aspirin");

  const hasRedFlag =
    intake.safety.suspiciousChangingLesion ||
    intake.safety.systemicSymptoms ||
    extractedNlp.matchedSafetyCues.some((c) => c.severity === "red_flag");

  const isBarrierCompromised =
    intake.barrierStatus === "compromised" ||
    intake.symptoms.burningStinging >= 7 ||
    (allConcerns.has("barrier_dehydration") &&
      intake.symptoms.tightnessFlaking >= 6);

  // Score clinical differentials from combined intake + optical scan + NLP
  const candidates: ConditionScoreEntry[] = [
    {
      id: "acne_vulgaris",
      name: "Acne Vulgaris (Mixed Comedonal & Inflammatory)",
      icdCode: "L70.0",
      score: 18,
      summary:
        "Follicular hyperkeratinization and inflammatory papulopustular activity across sebaceous zones.",
      evidenceDrivers: [],
    },
    {
      id: "hormonal_acne",
      name: "Androgen-Mediated / Hormonal Jawline Acne",
      icdCode: "L70.8",
      score: 12,
      summary:
        "Deep cyclical inflammatory nodules localized predominantly to the mandibular and chin U-zone.",
      evidenceDrivers: [],
    },
    {
      id: "rosacea",
      name: "Centrofacial Rosacea (Erythematotelangiectatic / Papulopustular)",
      icdCode: "L71.9",
      score: 10,
      summary:
        "Neurovascular flushing, malar erythema, and heightened sensory reactivity sparing the periorbital rim.",
      evidenceDrivers: [],
    },
    {
      id: "melasma_pih",
      name: "Melasma & Post-Inflammatory Hyperpigmentation (PIH)",
      icdCode: "L81.1",
      score: 10,
      summary:
        "UV/cytokine-upregulated melanin deposition presenting as symmetric patches or post-lesional macules.",
      evidenceDrivers: [],
    },
    {
      id: "perioral_dermatitis",
      name: "Perioral / Periorificial Dermatitis",
      icdCode: "L71.0",
      score: 8,
      summary:
        "Monomorphic perioral papules and barrier sensitivity frequently linked to fluorinated or steroid exposure.",
      evidenceDrivers: [],
    },
    {
      id: "seborrheic_dermatitis",
      name: "Facial Seborrheic Dermatitis",
      icdCode: "L21.9",
      score: 8,
      summary:
        "Malassezia-associated erythema and fine greasy scaling concentrated in seborrheic facial folds.",
      evidenceDrivers: [],
    },
    {
      id: "barrier_dermatitis",
      name: "Compromised Epidermal Barrier / Irritant Dermatitis",
      icdCode: "L24.9",
      score: 10,
      summary:
        "Stratum corneum lipid depletion producing stinging, tightness, and reactive erythema.",
      evidenceDrivers: [],
    },
    {
      id: "photoaging",
      name: "Extrinsic Photoaging & Texture Irregularity",
      icdCode: "L57.8",
      score: 8,
      summary:
        "Cumulative UV-induced fine rhytides, solar dyschromia, and dermal collagen attenuation.",
      evidenceDrivers: [],
    },
  ];

  const byId = Object.fromEntries(candidates.map((c) => [c.id, c]));

  if (allConcerns.has("inflammatory_acne")) {
    byId.acne_vulgaris.score += 36;
    byId.acne_vulgaris.evidenceDrivers.push("Reported inflammatory papules/pustules");
  }
  if (allConcerns.has("comedonal_acne") || allConcerns.has("enlarged_pores_sebum")) {
    byId.acne_vulgaris.score += 22;
    byId.acne_vulgaris.evidenceDrivers.push("Comedonal congestion & sebum activity");
  }
  if (allConcerns.has("hormonal_cystic")) {
    byId.hormonal_acne.score += 42;
    byId.hormonal_acne.evidenceDrivers.push("Deep cystic/nodular morphology");
  }
  if (allZones.has("jawline") || allZones.has("chin")) {
    byId.hormonal_acne.score += 18;
    byId.hormonal_acne.evidenceDrivers.push("U-zone (jawline/chin) distribution");
  }
  if (intake.onsetPattern === "cyclical_hormonal") {
    byId.hormonal_acne.score += 22;
    byId.hormonal_acne.evidenceDrivers.push("Cyclical / luteal-phase flare pattern");
  }
  if (allConcerns.has("rosacea_flushing")) {
    byId.rosacea.score += 44;
    byId.rosacea.evidenceDrivers.push("Reported centrofacial flushing & telangiectasia");
  }
  if (
    (allZones.has("left_cheek") || allZones.has("right_cheek")) &&
    allZones.has("nose") &&
    !allConcerns.has("comedonal_acne")
  ) {
    byId.rosacea.score += 16;
    byId.rosacea.evidenceDrivers.push("Malar + nasal sparing comedones");
  }
  if (allConcerns.has("melasma") || allConcerns.has("pih_dark_spots")) {
    byId.melasma_pih.score += 40;
    byId.melasma_pih.evidenceDrivers.push("Reported melasma patches or post-acne PIH");
  }
  if (allConcerns.has("pie_red_marks")) {
    byId.acne_vulgaris.score += 12;
    byId.melasma_pih.score += 14;
    byId.acne_vulgaris.evidenceDrivers.push("Post-inflammatory erythema sequelae");
  }
  if (allConcerns.has("perioral_dermatitis")) {
    byId.perioral_dermatitis.score += 44;
    byId.perioral_dermatitis.evidenceDrivers.push("Periorificial papule cluster");
  }
  if (intake.safety.topicalSteroidUse && allZones.has("perioral")) {
    byId.perioral_dermatitis.score += 24;
    byId.perioral_dermatitis.evidenceDrivers.push("Prior facial steroid exposure");
  }
  if (allConcerns.has("seborrheic_flaking")) {
    byId.seborrheic_dermatitis.score += 46;
    byId.seborrheic_dermatitis.evidenceDrivers.push("Seborrheic scaling in nasolabial/brow folds");
  }
  if (allConcerns.has("barrier_dehydration") || isBarrierCompromised) {
    byId.barrier_dermatitis.score += 36;
    byId.barrier_dermatitis.evidenceDrivers.push(
      `Elevated stinging (${intake.symptoms.burningStinging}/10) & barrier stress`
    );
  }
  if (allConcerns.has("photoaging_lines")) {
    byId.photoaging.score += 38;
    byId.photoaging.evidenceDrivers.push("Periorbital / forehead fine line concerns");
  }

  // Optical telemetry reinforcement
  if (telemetry) {
    if (erythema >= 60) {
      byId.rosacea.score += 15;
      byId.acne_vulgaris.score += 10;
      byId.rosacea.evidenceDrivers.push(`Scan Erythema Index elevated (${erythema}/100)`);
    }
    if (melaninVar >= 60) {
      byId.melasma_pih.score += 20;
      byId.melasma_pih.evidenceDrivers.push(`Scan Melanin Variance high (${melaninVar}/100)`);
    }
    if (sebum >= 55) {
      byId.acne_vulgaris.score += 12;
      byId.acne_vulgaris.evidenceDrivers.push(`Scan Specular Sebum Index (${sebum}/100)`);
    }
    if (texture >= 58) {
      byId.acne_vulgaris.score += 10;
      byId.photoaging.score += 8;
      byId.acne_vulgaris.evidenceDrivers.push(`Scan Texture / Pore Contrast (${texture}/100)`);
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const top = candidates[0];
  const maxScore = Math.max(45, top.score + 12);

  const toDiagnostic = (entry: ConditionScoreEntry): DiagnosticCandidate => ({
    id: entry.id,
    name: entry.name,
    icdCode: entry.icdCode,
    confidence: Math.round(clamp((entry.score / maxScore) * 100, 28, 94)),
    summary: entry.summary,
    evidenceDrivers:
      entry.evidenceDrivers.length > 0
        ? entry.evidenceDrivers
        : ["Supported by combined facial distribution & symptom profile"],
  });

  const primaryCondition = toDiagnostic(top);
  const secondaryConditions = candidates
    .slice(1, 3)
    .filter((c) => c.score >= 22)
    .map(toDiagnostic);

  // Safety Audit Log
  const safetyAudit: SafetyAuditEntry[] = [
    {
      rule: "Pregnancy & Teratogen Screening",
      status: isPregnant ? "excluded_contraindication" : "cleared",
      detail: isPregnant
        ? "Pregnancy/nursing/conception indicated: topical & oral retinoids, hydroquinone, and ivermectin strictly excluded."
        : "No pregnancy or lactation contraindications reported.",
    },
    {
      rule: "Drug & Excipient Allergies",
      status:
        hasBpoAllergy || hasClindaAllergy || hasSalicylateAllergy
          ? "excluded_contraindication"
          : "cleared",
      detail:
        intake.safety.allergies.length > 0
          ? `Screened against: ${intake.safety.allergies.join(", ")}.`
          : "NKDA documented.",
    },
    {
      rule: "Topical Steroid & Rebound Check",
      status: intake.safety.topicalSteroidUse
        ? "excluded_contraindication"
        : "cleared",
      detail: intake.safety.topicalSteroidUse
        ? "Prior facial steroid exposure flagged; non-steroidal anti-inflammatory protocol selected with steroid taper guidance."
        : "No chronic facial corticosteroid dependence reported.",
    },
    {
      rule: "ABCDE Lesion & Systemic Red-Flag Triage",
      status: hasRedFlag ? "urgent_escalation" : "cleared",
      detail: hasRedFlag
        ? "Suspicious evolving/bleeding lesion or systemic symptom flagged. Automated topical Rx suppressed in favor of urgent in-person dermatology evaluation."
        : "No systemic symptoms, cellulitis, or changing pigmented lesion red flags detected.",
    },
  ];

  // 4-Axis Skin Metrics
  const lesionLoadWeight =
    intake.lesionCount === "30+"
      ? 82
      : intake.lesionCount === "16-30"
        ? 64
        : intake.lesionCount === "6-15"
          ? 44
          : 20;

  const inflammatoryLoad = Math.round(
    clamp(erythema * 0.48 + lesionLoadWeight * 0.42 + intake.symptoms.painTenderness * 2.5, 10, 96)
  );
  const pigmentUniformity = Math.round(
    clamp(100 - (melaninVar * 0.65 + (allConcerns.has("melasma") ? 20 : 0) + (allConcerns.has("pih_dark_spots") ? 14 : 0)), 18, 95)
  );
  const barrierIntegrity = Math.round(
    clamp(
      100 -
        intake.symptoms.burningStinging * 5.2 -
        intake.symptoms.tightnessFlaking * 3.8 -
        (intake.barrierStatus === "compromised" ? 18 : intake.barrierStatus === "sensitized" ? 8 : 0),
      15,
      96
    )
  );
  const sebumBalance = Math.round(
    clamp(100 - Math.abs(sebum - 42) * 1.15 - (allConcerns.has("enlarged_pores_sebum") ? 15 : 0), 22, 95)
  );
  const overallSkinHealth = Math.round(
    clamp(
      (100 - inflammatoryLoad) * 0.3 +
        pigmentUniformity * 0.25 +
        barrierIntegrity * 0.28 +
        sebumBalance * 0.17,
      20,
      95
    )
  );

  const triageStatus: ClinicalAssessment["triageStatus"] = hasRedFlag
    ? "urgent_in_person_referral"
    : isBarrierCompromised
      ? "gentle_barrier_first"
      : "standard_rx_eligible";

  const triageReason = hasRedFlag
    ? "Flagged evolving/bleeding pigmented lesion or systemic symptoms require in-person dermoscopy and physical examination prior to initiating active topicals."
    : isBarrierCompromised
      ? "Stratum corneum barrier is acutely sensitized; prescription prioritizes lipid restoration and non-irritating anti-inflammatory actives before retinoid ramp-up."
      : "Clinical profile and optical metrics meet criteria for tele-dermatology verified topical prescription with structured ramp-up.";

  // Build Zone Findings
  const zoneFindings = Array.from(allZones).map((zoneId) => {
    const meta = FACIAL_ZONES.find((z) => z.id === zoneId);
    const optical = telemetry?.zoneMetrics.find((m) => m.zone === zoneId);
    const score = optical
      ? Math.max(optical.erythema, optical.pigmentVariance, optical.textureContrast)
      : 55;
    const intensity: "low" | "moderate" | "elevated" =
      score >= 66 ? "elevated" : score >= 45 ? "moderate" : "low";
    return {
      zone: zoneId,
      label: meta?.label ?? zoneId,
      finding: optical
        ? `Erythema ${optical.erythema}/100 · Pigment var ${optical.pigmentVariance}/100 · Sebum ${optical.sebumShine}/100`
        : "Patient-mapped symptomatic distribution zone",
      intensity,
    };
  });

  // Synthesize Verified Prescription Items safely
  const rxItems: PrescriptionItem[] = [];
  const amRoutine: RoutineStep[] = [];
  const pmRoutine: RoutineStep[] = [];

  if (!hasRedFlag) {
    const primaryId = primaryCondition.id;

    // 1. Core Rx Active Selection
    if (isBarrierCompromised || primaryId === "barrier_dermatitis") {
      rxItems.push({
        id: "rx_ceramide_emulsion",
        activeName: "Ceramide NP/AP/EOP 3:1:1 + Panthenol 5%",
        concentration: "3:1:1 Physiological Lipid Matrix",
        composition:
          "Ceramide NP 0.5% + Ceramide AP 0.25% + Ceramide EOP 0.25% + Cholesterol + Phytosphingosine + D-Panthenol 5.0% + Glycerin 5.0% + Squalane",
        mechanism:
          "Restores depleted lamellar bilayers in the stratum corneum and arrests transepidermal water loss (TEWL).",
        vehicle: "Fragrance-Free Barrier Emulsion",
        classification: "Clinical Adjunct OTC",
        targetIndication: "Epidermal barrier lipid replenishment & TEWL reduction",
        dosage: "2 pumps over slightly damp skin",
        timing: "AM & PM",
        stepOrder: 2,
        rampUpSchedule: "Apply twice daily for minimum 14 days before introducing exfoliants or retinoids",
        dispenseQuantity: "100 mL airless pump",
        refillsAllowed: 3,
        clinicalNotes: "Free of essential oils, denatured alcohol, and harsh emulsifiers.",
        pregnancySafe: true,
      });

      rxItems.push({
        id: "rx_azelaic_gentle",
        activeName: "Azelaic Acid (Buffered Suspension)",
        concentration: "10% – 15%",
        composition:
          "Azelaic Acid (Micronized) 15.0% w/w + Niacinamide 2.0% + Allantoin 0.3% + Squalane-Buffered Hydrogel Base",
        mechanism:
          "Inhibits kallikrein-5 / cathelicidin LL-37 neurogenic redness and normalizes keratinocyte differentiation gently.",
        vehicle: "Silicone-Free Micronized Gel",
        classification: "Rx-Grade Formulary",
        targetIndication: "Post-inflammatory redness & neurogenic inflammation",
        dosage: "Pea-sized thin layer",
        timing: "PM",
        stepOrder: 3,
        rampUpSchedule: "Begin Nights 1–14 every 3rd night OVER moisturizer ('buffering'), then alternate nights",
        dispenseQuantity: "30 g tube",
        refillsAllowed: 2,
        clinicalNotes: "Pause immediately if burning persists beyond 15 minutes.",
        pregnancySafe: true,
      });
    } else if (primaryId === "rosacea" || primaryId === "perioral_dermatitis") {
      rxItems.push({
        id: "rx_azelaic_15",
        activeName: "Azelaic Acid Micronized Gel",
        concentration: "15%",
        composition:
          "Azelaic Acid USP 15.0% w/w + Lecithin + Propylene Glycol + Polysorbate 80 + Polyacrylic Acid + Disodium Edetate",
        mechanism:
          "Suppresses serine protease kallikrein-5 activity, lowers cathelicidin LL-37, and scavenges neutrophil reactive oxygen species.",
        vehicle: "Aqueous Hydrogel",
        classification: "Rx-Grade Formulary",
        targetIndication: "Papulopustular erythema, cathelicidin modulation & perioral inflammation",
        dosage: "Pea-sized amount to affected central face",
        timing: "AM",
        stepOrder: 2,
        rampUpSchedule: "Apply 3 mornings/week for Week 1, advancing to daily AM as tolerated",
        dispenseQuantity: "50 g tube",
        refillsAllowed: 3,
        clinicalNotes: "Apply to completely dry skin 10 minutes post-cleansing to minimize transient tingling.",
        pregnancySafe: true,
      });

      if (!isPregnant && primaryId === "rosacea") {
        rxItems.push({
          id: "rx_ivermectin_1",
          activeName: "Ivermectin Topical Cream",
          concentration: "1%",
          composition:
            "Ivermectin 1.0% w/w (10 mg/g) + Cetyl Alcohol + Stearyl Alcohol + Glycerin + Dimethicone + Panthenol + Citric Acid",
          mechanism:
            "Selectively paralyzes Demodex folliculorum mites and downregulates pro-inflammatory cytokines (IL-1beta, TNF-alpha).",
          vehicle: "Soothing Cetaphil-Base Emulsion",
          classification: "Rx-Grade Formulary",
          targetIndication: "Anti-Demodex & papulopustular rosacea suppression",
          dosage: "Pea-sized amount across cheeks, nose, chin, forehead",
          timing: "PM",
          stepOrder: 2,
          rampUpSchedule: "Nightly application for 12 continuous weeks",
          dispenseQuantity: "45 g tube",
          refillsAllowed: 2,
          clinicalNotes: "Expect gradual clearance between Weeks 4–8; avoid eye/lip margins.",
          pregnancySafe: false,
        });
      } else {
        rxItems.push({
          id: "rx_metro_075",
          activeName: "Metronidazole Topical Gel",
          concentration: "0.75%",
          composition:
            "Metronidazole USP 0.75% w/w (7.5 mg/g) + Carbomer 940 + Edetate Disodium + Niacinamide + Purified Water",
          mechanism:
            "Inhibits neutrophil-derived reactive oxygen species and suppresses periorificial inflammatory papules.",
          vehicle: "Non-Alcoholic Aqueous Gel",
          classification: "Rx-Grade Formulary",
          targetIndication: "Anti-inflammatory control for perioral / rosacea-spectrum papules",
          dosage: "Thin film to affected perioral/central zones",
          timing: "PM",
          stepOrder: 2,
          rampUpSchedule: "Nightly for 8–12 weeks; discontinue all facial steroids immediately",
          dispenseQuantity: "45 g tube",
          refillsAllowed: 2,
          clinicalNotes: "Avoid fluoridated toothpaste residue around mouth prior to application.",
          pregnancySafe: true,
        });
      }
    } else if (primaryId === "seborrheic_dermatitis") {
      rxItems.push({
        id: "rx_ketoconazole_2",
        activeName: "Ketoconazole Topical Cream / Short-Contact Wash",
        concentration: "2%",
        composition:
          "Ketoconazole USP 2.0% w/w (20 mg/g) + Stearyl Alcohol + Cetyl Alcohol + Polysorbate 60 + Sodium Sulfite + Squalane-Balanced Base",
        mechanism:
          "Inhibits fungal lanosterol 14-alpha-demethylase (ergosterol synthesis), depleting Malassezia yeast and oleic acid scaling.",
        vehicle: "Non-Comedogenic Cream",
        classification: "Rx-Grade Formulary",
        targetIndication: "Malassezia yeast reduction in nasolabial, brow & glabellar folds",
        dosage: "Thin film to scaling zones",
        timing: "PM",
        stepOrder: 2,
        rampUpSchedule: "Apply nightly for 14 days, then twice weekly maintenance",
        dispenseQuantity: "30 g tube",
        refillsAllowed: 2,
        clinicalNotes: "Pair exclusively with squalane/MCT-free moisturizers to prevent yeast feeding.",
        pregnancySafe: true,
      });
    } else if (primaryId === "melasma_pih") {
      rxItems.push({
        id: "rx_azelaic_20",
        activeName: "Azelaic Acid Clinical Gel",
        concentration: "15% – 20%",
        composition:
          "Azelaic Acid 15.0–20.0% w/w + Niacinamide 4.0% + Glycerin + Lecithin + Benzoic Acid (Hydroquinone-Free Base)",
        mechanism:
          "Competitively inhibits abnormal melanocyte tyrosinase and selectively suppresses hyperactive melanocytes without ochronosis risk.",
        vehicle: "Oil-Free Gel",
        classification: "Rx-Grade Formulary",
        targetIndication: "Hyperactive melanocyte inhibition without ochronosis risk",
        dosage: "Pea-sized even application",
        timing: "PM",
        stepOrder: 2,
        rampUpSchedule: "Nightly after gentle cleanse; pair with daily tinted iron-oxide SPF",
        dispenseQuantity: "30 g tube",
        refillsAllowed: 3,
        clinicalNotes: "Safe across Fitzpatrick I–VI and approved during pregnancy/lactation.",
        pregnancySafe: true,
      });

      rxItems.push({
        id: "rx_txa_niacinamide",
        activeName: "Tranexamic Acid 3% + Niacinamide 4% + Kojic 1%",
        concentration: "3% / 4% / 1%",
        composition:
          "Tranexamic Acid 3.0% + Niacinamide 4.0% + Kojic Acid Dipalmitate 1.0% + Alpha-Arbutin 1.0% + Panthenol 1.0%",
        mechanism:
          "Blocks plasminogen-keratinocyte signaling (VEGF/prostaglandin cascade) and arrests melanosome transfer to keratinocytes.",
        vehicle: "Aqueous Brightening Serum",
        classification: "Clinical Adjunct OTC",
        targetIndication: "Plasminogen-melanogenesis blockade & melanosome transfer inhibition",
        dosage: "3–4 drops across hyperpigmented zones",
        timing: "AM",
        stepOrder: 2,
        rampUpSchedule: "Daily AM prior to mineral tinted sunscreen",
        dispenseQuantity: "30 mL dropper",
        refillsAllowed: 3,
        clinicalNotes: "Consistent visible-light protection is mandatory to prevent melasma rebound.",
        pregnancySafe: true,
      });

      if (!isPregnant && (intake.fitzpatrick === "I" || intake.fitzpatrick === "II" || intake.fitzpatrick === "III")) {
        rxItems.push({
          id: "rx_tret_pigment",
          activeName: "Tretinoin Microsphere Gel",
          concentration: "0.025%",
          composition:
            "Tretinoin USP (All-Trans Retinoic Acid) 0.025% w/w in Porous Microsphere Copolymer + Carbomer 974P + Glycerin + BHT",
          mechanism:
            "Binds nuclear RAR receptors to accelerate epidermal melanin dispersion and disperse pigment granules.",
          vehicle: "Microsphere Sustained-Release Gel",
          classification: "Rx-Grade Formulary",
          targetIndication: "Epidermal melanin dispersion & cellular turnover",
          dosage: "Pea-sized amount on dry skin",
          timing: "PM",
          stepOrder: 3,
          rampUpSchedule: "Alternate nights on Weeks 1–4, avoiding concurrent acids",
          dispenseQuantity: "45 g pump",
          refillsAllowed: 2,
          clinicalNotes: "Strict nighttime use + SPF 50 morning reapplication.",
          pregnancySafe: false,
        });
      }
    } else {
      // Acne Vulgaris, Hormonal Acne, or Photoaging
      if (!isPregnant) {
        const useTret = primaryId === "photoaging" || allConcerns.has("pih_dark_spots");
        rxItems.push({
          id: useTret ? "rx_tretinoin_025" : "rx_adapalene_01",
          activeName: useTret ? "Tretinoin Microsphere Gel" : "Adapalene Topical Gel",
          concentration: useTret ? "0.025%" : "0.1%",
          composition: useTret
            ? "Tretinoin USP 0.025% w/w (All-Trans Retinoic Acid) + Porous Microsphere Matrix + Glycerin + Carbomer 974P + Edetate Disodium"
            : "Adapalene USP 0.1% w/w (1 mg/g) + Carbomer 940 + Edetate Disodium + Poloxamer 182 + Propylene Glycol (Oil/Alcohol-Free)",
          mechanism: useTret
            ? "Activates RAR-alpha/beta/gamma receptors to stimulate dermal type I/III collagen, disperse melanin, and normalize follicular turnover."
            : "Selectively modulates RAR-beta/gamma receptors to resolve microcomedones, prevent new comedogenesis, and suppress TLR-2 inflammation.",
          vehicle: "Oil-Free Aqueous Gel",
          classification: "Rx-Grade Formulary",
          targetIndication:
            primaryId === "photoaging"
              ? "Dermal neocollagenesis, fine rhytides & pigment turnover"
              : "Comedolysis, follicular normalization & anti-inflammatory acne control",
          dosage: "1 pea-sized drop divided across forehead, cheeks, and chin",
          timing: "PM",
          stepOrder: 2,
          rampUpSchedule: "Weeks 1–2: 2x/week · Weeks 3–4: every other night · Week 5+: nightly as tolerated",
          dispenseQuantity: "45 g tube",
          refillsAllowed: 3,
          clinicalNotes:
            "Expect mild flaking or transient purging in Weeks 2–5. Apply over moisturizer if sensitive.",
          pregnancySafe: false,
        });
      }

      if (isPregnant || allConcerns.has("pie_red_marks") || primaryId === "hormonal_acne") {
        rxItems.push({
          id: "rx_azelaic_acne",
          activeName: "Azelaic Acid Micronized Gel",
          concentration: "15%",
          composition:
            "Azelaic Acid USP 15.0% w/w + Niacinamide 2.0% + Lecithin + Propylene Glycol + Polyacrylic Acid + Purified Water",
          mechanism:
            "Exerts bacteriostatic inhibition on C. acnes protein synthesis while reducing perifollicular erythema (PIE) and post-acne melanin.",
          vehicle: "Non-Comedogenic Gel",
          classification: "Rx-Grade Formulary",
          targetIndication: isPregnant
            ? "Pregnancy-safe acne & pigment clearance"
            : "Post-inflammatory erythema (PIE) & hormonal inflammation attenuation",
          dosage: "Thin pea-sized layer",
          timing: isPregnant ? "PM" : "AM",
          stepOrder: 2,
          rampUpSchedule: "Once daily; increase to twice daily if pregnant and well tolerated",
          dispenseQuantity: "50 g tube",
          refillsAllowed: 3,
          clinicalNotes: "Targets both Cutibacterium acnes and residual red/brown marks.",
          pregnancySafe: true,
        });
      }

      if (!hasBpoAllergy && !hasClindaAllergy && (allConcerns.has("inflammatory_acne") || intake.lesionCount !== "0-5")) {
        rxItems.push({
          id: "rx_clinda_bpo",
          activeName: "Clindamycin 1% / Benzoyl Peroxide 2.5% Gel",
          concentration: "1% / 2.5%",
          composition:
            "Clindamycin Phosphate USP eq. to Clindamycin 1.0% (10 mg/g) + Hydrous Benzoyl Peroxide 2.5% (25 mg/g) + Carbomer 980 + Glycerin + Dimethicone",
          mechanism:
            "Dual-action: Clindamycin blocks bacterial 50S ribosomal protein synthesis while BPO releases free oxygen radicals preventing macrolide resistance.",
          vehicle: "Aqueous Gel",
          classification: "Rx-Grade Formulary",
          targetIndication: "Targeted morning bactericidal therapy preventing antibiotic resistance",
          dosage: "Thin layer to active inflammatory zones only",
          timing: "AM",
          stepOrder: 2,
          rampUpSchedule: "Daily AM (use separate towel; BPO may bleach colored textiles)",
          dispenseQuantity: "45 g pump",
          refillsAllowed: 2,
          clinicalNotes:
            "Separated from PM retinoid to avoid oxidation and excessive dryness.",
          pregnancySafe: true,
        });
      } else if (!hasBpoAllergy && allConcerns.has("inflammatory_acne")) {
        rxItems.push({
          id: "rx_bpo_wash",
          activeName: "Benzoyl Peroxide Short-Contact Wash",
          concentration: "2.5% – 4%",
          composition:
            "Micronized Benzoyl Peroxide 2.5–4.0% w/w + Mild Syndet Cleansers + Glycerin + Emollient Hydrogel Base",
          mechanism:
            "Oxidizes bacterial cell wall proteins on contact without inducing bacterial antibiotic resistance.",
          vehicle: "Creamy Syndet Cleanser",
          classification: "Clinical Adjunct OTC",
          targetIndication: "Antibiotic-sparing C. acnes suppression",
          dosage: "Leave on 60–90 seconds in morning before rinsing",
          timing: "AM",
          stepOrder: 1,
          rampUpSchedule: "Daily morning cleanse",
          dispenseQuantity: "150 mL bottle",
          refillsAllowed: 3,
          clinicalNotes: "Avoid eye area and rinse thoroughly to protect pillowcases.",
          pregnancySafe: true,
        });
      }
    }

    // Universal UV Photoprotection Adjunct (SPF 50)
    rxItems.push({
      id: "rx_spf_50",
      activeName:
        allConcerns.has("melasma") || allConcerns.has("pih_dark_spots")
          ? "Zinc Oxide 18% + Iron Oxide Tinted Mineral Fluid"
          : "Zinc Oxide 16% Broad-Spectrum Non-Comedogenic Fluid",
      concentration: "SPF 50+ PA++++",
      composition:
        allConcerns.has("melasma") || allConcerns.has("pih_dark_spots")
          ? "Non-Nano Zinc Oxide 18.0% + Iron Oxides (CI 77491/77492/77499) + Squalane + Caprylic/Capric Triglyceride + Bisabolol 0.5%"
          : "Non-Nano Zinc Oxide 16.0% + Titanium Dioxide 4.0% + Niacinamide 2.0% + Squalane + Ectoin 0.5% (Fragrance & Oil-Free)",
      mechanism:
        "Reflects and scatters UVA/UVB (and 400–500 nm visible light via iron oxides) to prevent melanocyte activation and collagen breakdown.",
      vehicle: "Sheer Matte Mineral Emulsion",
      classification: "Clinical Adjunct OTC",
      targetIndication:
        "UVA/UVB + visible-light photoprotection preventing PIE/PIH darkening & retinoid photosensitivity",
      dosage: "Two-finger length (~1.2 mL) over face and neck",
      timing: "AM",
      stepOrder: 4,
      rampUpSchedule: "Every morning as final skincare step; reapply every 2–3 hrs outdoors",
      dispenseQuantity: "50 mL bottle",
      refillsAllowed: 4,
      clinicalNotes:
        "Iron oxides specifically block 400–500 nm visible blue light responsible for melasma relapse.",
      pregnancySafe: true,
    });

    // Construct clean AM & PM Routine Steps
    amRoutine.push({
      step: 1,
      timing: "AM",
      category: "Cleanse",
      productOrActive:
        intake.skinType === "oily" && !isBarrierCompromised
          ? "pH-Balanced Gentle Gel Cleanser (SLS-Free)"
          : "Lukewarm Rinse or Non-Foaming Amino/Ceramide Cleanser",
      instruction: "Massage gently for 20–30 seconds; pat dry with clean towel.",
    });

    const amTreatments = rxItems.filter(
      (i) => (i.timing === "AM" || i.timing === "AM & PM") && i.id !== "rx_spf_50" && i.id !== "rx_ceramide_emulsion"
    );
    amTreatments.forEach((item, idx) => {
      amRoutine.push({
        step: idx + 2,
        timing: "AM",
        category: "Targeted Active",
        productOrActive: `${item.activeName} (${item.concentration})`,
        instruction: `${item.dosage}. ${item.rampUpSchedule}.`,
        waitTime: "60 sec absorption",
      });
    });

    amRoutine.push({
      step: amRoutine.length + 1,
      timing: "AM",
      category: "Barrier Hydration",
      productOrActive: "Oil-Free Ceramide + Niacinamide Gel-Cream",
      instruction: "Apply lightly across dry zones or full face if skin feels tight.",
    });

    const spfItem = rxItems.find((i) => i.id === "rx_spf_50");
    if (spfItem) {
      amRoutine.push({
        step: amRoutine.length + 1,
        timing: "AM",
        category: "Photoprotection",
        productOrActive: `${spfItem.activeName} (${spfItem.concentration})`,
        instruction: spfItem.dosage,
      });
    }

    pmRoutine.push({
      step: 1,
      timing: "PM",
      category: "Cleanse",
      productOrActive: "Non-Stripping Lipid-Safe Cleanser",
      instruction: "Remove sunscreen and sebum gently; wait 10 min until completely dry if applying retinoid/azelaic acid.",
      waitTime: "10 min dry-down",
    });

    const pmTreatments = rxItems.filter(
      (i) => (i.timing === "PM" || i.timing === "AM & PM") && i.id !== "rx_ceramide_emulsion"
    );
    pmTreatments.forEach((item, idx) => {
      pmRoutine.push({
        step: idx + 2,
        timing: "PM",
        category: "Rx Treatment",
        productOrActive: `${item.activeName} (${item.concentration})`,
        instruction: `${item.dosage}. ${item.rampUpSchedule}.`,
      });
    });

    pmRoutine.push({
      step: pmRoutine.length + 1,
      timing: "PM",
      category: "Barrier Seal",
      productOrActive: isBarrierCompromised
        ? "Ceramide NP/AP/EOP 3:1:1 + Panthenol 5% Emulsion"
        : "Fragrance-Free Ceramide Recovery Moisturizer",
      instruction:
        "Apply generously as final PM step (or prior to Rx retinoid as a 'sandwich buffer' during Weeks 1–2).",
    });
  }

  const { rxId, receiptId, patientId, stampCode } = generateIdentifiers();
  const issuedAt = new Date().toISOString();
  const expiresDate = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();

  const dossier = buildClinicalDossier({
    conditionId: primaryCondition.id,
    intake,
    telemetry,
    isBarrierCompromised,
    isPregnant,
  });

  const cleanName = intake.patientName.trim() || "Walk-In Patient";
  const derivedInitials =
    intake.patientInitials.trim() ||
    cleanName
      .split(/\s+/)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join(".") ||
    "PT";

  const ageDisplay = intake.exactAge.trim()
    ? `${intake.exactAge.trim()} yrs (${intake.ageGroup})`
    : `${intake.ageGroup} yrs`;

  const affectedZoneLabels = Array.from(allZones).map(
    (zId) => FACIAL_ZONES.find((z) => z.id === zId)?.label ?? zId
  );

  const patientGuidance: string[] = [
    "Introduce only one new prescription active every 7–10 days so skin tolerance can be tracked cleanly.",
    "Temporarily pause physical scrubs, high-percentage glycolic/salicylic peels, and fragranced toners while initiating therapy.",
    intake.lifestyle.uvExposure === "high"
      ? "High daily UV exposure noted: midday shade and 2-hourly mineral SPF reapplication will double pigment clearance speed."
      : "Maintain daily morning broad-spectrum SPF 50+ even indoors near windows to prevent UVA/visible-light rebound.",
  ];

  if (
    hasSalicylateAllergy &&
    intake.currentActives.some((a) => a.toLowerCase().includes("salicylic"))
  ) {
    patientGuidance.unshift(
      "Allergy Alert: Discontinue Salicylic Acid (BHA) immediately due to documented salicylate/aspirin sensitivity."
    );
  }
  if (intake.safety.topicalSteroidUse) {
    patientGuidance.unshift(
      "Important: Stop facial corticosteroid creams immediately. Temporary redness rebound over Days 3–10 is expected and resolves with non-steroidal protocol."
    );
  }
  if (hasRedFlag) {
    patientGuidance.unshift(
      "Urgent Triage Notice: Because an evolving/bleeding lesion or systemic symptom was reported, schedule an in-person dermoscopy visit within 48–72 hours."
    );
  }

  const assessment: ClinicalAssessment = {
    id: `ASM-${rxId.replace("RX-", "")}`,
    generatedAt: issuedAt,
    triageStatus,
    triageReason,
    primaryCondition,
    secondaryConditions,
    axisScores: {
      inflammatoryLoad,
      pigmentUniformity,
      barrierIntegrity,
      sebumBalance,
      overallSkinHealth,
    },
    zoneFindings,
    extractedSignalsSummary: [
      ...extractedNlp.matchedMorphologies.map((m) => `NLP Morphology: ${m.label} ("${m.term}")`),
      ...extractedNlp.matchedTriggers.map((t) => `Trigger Identified: ${t}`),
      ...(telemetry
        ? [
            `Optical Scan: Erythema ${telemetry.erythemaIndex}/100, Melanin Var ${telemetry.melaninVariance}/100, Sebum ${telemetry.sebumShineIndex}/100 (Est. Fitzpatrick ${telemetry.estimatedFitzpatrick})`,
          ]
        : ["Optical Scan: Not attached (intake-only assessment)"]),
    ],
    safetyAudit,
    aiNarrativeModel: aiModelLabel,
    patientGuidance,
  };

  const prescriptionDraft: Omit<
    VerifiedPrescription,
    "verificationHash" | "hmacSignature"
  > = {
    rxId,
    receiptId,
    stampCode,
    issuedAt,
    expiresAt: expiresDate,
    status: hasRedFlag ? "REFERRAL_ONLY" : "SITE_VERIFIED",
    protocolVersion: "UrrDermo Tele-Derm Protocol v2.4",
    patientSummary: {
      patientId,
      fullName: cleanName,
      initials: derivedInitials,
      ageDisplay,
      biologicalSex: intake.biologicalSex.replace("_", " / "),
      contactRef: intake.patientContact.trim() || "Not provided",
      skinType: intake.skinType,
      fitzpatrick: intake.fitzpatrick,
      barrierStatus: intake.barrierStatus,
      allergies:
        intake.safety.allergies.length > 0
          ? intake.safety.allergies
          : ["No Known Drug Allergies (NKDA)"],
      pregnancyCleared: !isPregnant,
      chiefComplaint:
        intake.description.trim() ||
        `Mapped concerns: ${Array.from(allConcerns).join(", ") || primaryCondition.name}`,
      affectedZones:
        affectedZoneLabels.length > 0 ? affectedZoneLabels : ["Full Face"],
    },
    scanRecord: telemetry
      ? {
          capturedAt: telemetry.capturedAt,
          source: telemetry.source,
          angleCount: telemetry.angleCount,
          lightingQuality: telemetry.lightingQuality,
          itaAngleDeg: telemetry.itaAngleDeg,
          erythemaIndex: telemetry.erythemaIndex,
          melaninVariance: telemetry.melaninVariance,
          sebumShineIndex: telemetry.sebumShineIndex,
          texturePoreIndex: telemetry.texturePoreIndex,
          snapshotDataUrl: telemetry.snapshotDataUrl,
        }
      : undefined,
    primaryIndication: `${primaryCondition.name} (${primaryCondition.icdCode})`,
    rootCauseAnalysis: dossier.rootCauseAnalysis,
    preventionProtocol: dossier.preventionProtocol,
    dietGuidance: dossier.dietGuidance,
    importantSkincare: dossier.importantSkincare,
    avoidCompositions: dossier.avoidCompositions,
    items: rxItems,
    amRoutine,
    pmRoutine,
    contraindicationsScreened: safetyAudit.map(
      (s) => `${s.rule}: ${s.status.replace(/_/g, " ").toUpperCase()}`
    ),
    monitoringMilestones: hasRedFlag
      ? [
          {
            week: "Within 48–72 Hours",
            expectation: "In-person board-certified dermatologist dermoscopy & biopsy assessment if indicated.",
          },
        ]
      : [
          {
            week: "Weeks 1–2",
            expectation: "Barrier calibration; mild dry tightness or transient tingling is common as active schedule ramps up.",
          },
          {
            week: "Weeks 4–6",
            expectation: "Reduction in new inflammatory papules and early calming of background erythema.",
          },
          {
            week: "Weeks 8–12",
            expectation: "Noticeable textural smoothing, faded PIE/PIH marks, and reassessment via UrrDermo Tracker.",
          },
        ],
    followUpDays: hasRedFlag ? 3 : 42,
    issuerLabel: "UrrDermo Clinical Verification Authority",
  };

  return { assessment, prescriptionDraft, extractedNlp };
}
