import { ClinicalIntake, OpticalTelemetry, VerifiedPrescription } from "./types";

interface ConditionDossierTemplate {
  pathophysiology: string;
  coreDrivers: string[];
  preventionProtocol: string[];
  dietGuidance: VerifiedPrescription["dietGuidance"];
  avoidCompositions: string[];
}

const DOSSIER_BY_CONDITION: Record<string, ConditionDossierTemplate> = {
  acne_vulgaris: {
    pathophysiology:
      "Pilosebaceous unit hyperkeratinization forms microcomedones that trap oxidized sebum (squalene peroxide), enabling Cutibacterium acnes colonization and TLR-2 mediated follicular inflammation.",
    coreDrivers: [
      "Abnormal follicular corneocyte shedding blocking pore ostia",
      "Sebaceous gland hypersecretion & lipid peroxidation",
      "Cutibacterium acnes biofilm & neutrophil chemotaxis",
    ],
    preventionProtocol: [
      "Change pillowcases every 2–3 nights and sanitize phone screens daily to reduce bacterial/lipid transfer.",
      "Never pick or squeeze papules/pustules — mechanical rupture drives dermal inflammation and prolonged PIE/PIH marks.",
      "Use strictly non-comedogenic formulas free of heavy fatty esters (Isopropyl Myristate, Coconut Oil, Lanolin).",
      "Introduce retinoids slowly (2–3x/week initially) and avoid stacking unbuffered AHA/BHA acids on retinoid nights.",
      "Cleanse gently within 20 minutes after sweating or athletic workouts.",
    ],
    dietGuidance: {
      clinicalFocus:
        "Low-glycemic-load anti-inflammatory nutrition to blunt insulin/IGF-1 stimulation of sebaceous glands and mTORC1 signaling.",
      recommendedFoods: [
        "Omega-3 rich foods (wild salmon, sardines, chia seeds, walnuts) to dampen leukotriene B4 inflammation",
        "Low-GI complex carbohydrates (steel-cut oats, quinoa, lentils, leafy greens)",
        "Zinc & selenium sources (pumpkin seeds, chickpeas, eggs, Brazil nuts)",
        "Antioxidant polyphenols (green tea / EGCG, berries, turmeric)",
      ],
      limitOrAvoid: [
        "High-glycemic refined sugars, white bread, and sweetened sodas (spike IGF-1)",
        "Skim dairy & concentrated whey protein powders if breakouts correlate with consumption",
        "Deep-fried industrial seed oil snacks",
      ],
      hydrationTarget: "2.2–2.8 L filtered water daily + herbal green/spearmint tea",
    },
    avoidCompositions: [
      "Isopropyl Myristate / Isopropyl Palmitate (Comedogenicity 4–5/5)",
      "Sodium Lauryl Sulfate (SLS) & high-pH alkaline bar soaps",
      "Coconut Oil (Cocos Nucifera) & Cocoa Butter on facial skin",
      "Denatured Alcohol (Alcohol Denat.) & fragrance essential oils",
    ],
  },
  hormonal_acne: {
    pathophysiology:
      "Circulating androgens (testosterone/DHT) bind sebocyte nuclear receptors along the mandibular U-zone, increasing sebum viscosity and triggering deep dermal nodulocystic inflammation.",
    coreDrivers: [
      "Luteal-phase androgen/progesterone shift upregulating 5-alpha-reductase in lower-face sebocytes",
      "Elevated insulin/IGF-1 amplifying ovarian/adrenal androgen bioavailability",
      "Deep perifollicular rupture causing tender nodules and post-inflammatory marks",
    ],
    preventionProtocol: [
      "Avoid resting chin or jawline on hands while working to prevent mechanical occlusion (acne mechanica).",
      "Apply preventative thin anti-inflammatory layer (Azelaic Acid / Adapalene) consistently rather than spot-treating late.",
      "Never apply physical scrubs over deep tender nodules; use cool compresses for swelling.",
      "Maintain consistent circadian sleep schedule (7–8 hrs) to moderate cortisol-driven adrenal androgens.",
      "Re-evaluate with a board-certified dermatologist or endocrinologist if accompanied by irregular menses or hirsutism.",
    ],
    dietGuidance: {
      clinicalFocus:
        "Insulin-sensitizing & anti-androgenic dietary pattern supporting hepatic hormone clearance and SHBG balance.",
      recommendedFoods: [
        "Cruciferous vegetables (broccoli sprouts, cauliflower, kale) rich in DIM/sulforaphane",
        "Spearmint tea (1–2 cups/day) & flaxseeds (lignans supporting androgen balance)",
        "High-fiber legumes, avocados, berries, and wild fatty fish",
        "Zinc & vitamin B6 rich foods (chickpeas, sunflower seeds, spinach)",
      ],
      limitOrAvoid: [
        "Added sugars, sweetened beverages, and refined pastries (insulin/IGF-1 spikes)",
        "Whey protein isolates & excessive skim milk products",
        "Excessive late-night caffeine elevating evening cortisol",
      ],
      hydrationTarget: "2.5 L water daily; 1–2 cups unsweetened spearmint or green tea",
    },
    avoidCompositions: [
      "Pore-occluding lanolin, beeswax-heavy balms, and isopropyl esters",
      "Topical hydrocortisone creams (cause steroid acne & rebound)",
      "Harsh walnut/apricot physical scrubs",
    ],
  },
  rosacea: {
    pathophysiology:
      "Dysregulated innate immunity increases epidermal LL-37 cathelicidin peptides, driving neurovascular vasodilation, telangiectasia, Demodex folliculorum over-proliferation, and barrier hyper-reactivity.",
    coreDrivers: [
      "TRPV1 neurovascular receptor hypersensitivity to heat, UV, and spicy vasodilators",
      "Cathelicidin LL-37 proteolytic cleavage fueling centrofacial inflammation",
      "Elevated stratum corneum pH and depleted lamellar ceramides",
    ],
    preventionProtocol: [
      "Wash strictly with cool or lukewarm water; avoid hot showers, facial steam, and saunas.",
      "Apply physical Zinc Oxide SPF 50 every morning — UV radiation directly triggers vascular VEGF & cathelicidin.",
      "Avoid mechanical friction, cleansing brushes, washcloths, and chemical exfoliants (AHA/BHA).",
      "Shield face from cold wind and sudden indoor-to-outdoor temperature shifts.",
      "Keep a 2-week flushing trigger log (beverages, ambient heat, active ingredients).",
    ],
    dietGuidance: {
      clinicalFocus:
        "Low-histamine, anti-vasodilatory diet cooling neurogenic flushing triggers and supporting gut-skin homeostasis.",
      recommendedFoods: [
        "Omega-3 anti-inflammatory fish (salmon, mackerel), flax, and extra-virgin olive oil",
        "Cooling prebiotic/probiotic foods (plain kefir if dairy-tolerated, chicory, oats, zucchini)",
        "Quercetin-rich produce (blueberries, red apples, broccoli, leafy greens)",
        "Room-temperature or chilled anti-inflammatory herbal infusions (chamomile, rooibos)",
      ],
      limitOrAvoid: [
        "Piping-hot soups, coffee, or tea (thermal vasodilation)",
        "Capsaicin/chili spices, cinnamon, alcohol (especially red wine), and aged histamine foods",
        "Excessive citrus or fermented vinegar triggers during active flares",
      ],
      hydrationTarget: "2.0–2.5 L cool/room-temperature water throughout the day",
    },
    avoidCompositions: [
      "Menthol, Camphor, Peppermint, Eucalyptus, and Witch Hazel",
      "Alpha-Hydroxy Acids (Glycolic/Lactic) & high-% Salicylic Acid",
      "Denatured Alcohol (SD Alcohol 40) & Synthetic Fragrance / Essential Oils",
      "Topical Corticosteroids (risk steroid-induced rosacea rebound)",
    ],
  },
  melasma_pih: {
    pathophysiology:
      "Hyperactive epidermal/dermal melanocytes upregulate tyrosinase and melanosome transfer to keratinocytes under UVA, high-energy visible (HEV) blue light, cytokines, or estrogen/progesterone signaling.",
    coreDrivers: [
      "UVA (320–400 nm) & visible blue light (400–500 nm) stimulating opsin-3 melanogenesis",
      "Post-inflammatory cytokine cascades (IL-1, prostaglandins) activating melanocytes",
      "Thermal heat exposure increasing vascular endothelial growth factor (VEGF) around pigment zones",
    ],
    preventionProtocol: [
      "Use tinted Iron-Oxide + Zinc Oxide SPF 50 daily and reapply every 2–3 hours outdoors to block visible blue light.",
      "Wear wide-brimmed UPF 50+ headwear when spending >20 minutes in direct sun.",
      "Avoid excessive facial heat (hot yoga, saunas, cooking steam directly on face) — heat worsens melasma independently of UV.",
      "Never use aggressive peels, abrasive scrubs, or unverified bleaching creams on Fitzpatrick III–VI skin (risks rebound PIH).",
      "Treat inflammatory acne early to prevent secondary post-inflammatory hyperpigmentation.",
    ],
    dietGuidance: {
      clinicalFocus:
        "Photoprotective oral antioxidant support neutralizing UV-induced reactive oxygen species and plasminogen signaling.",
      recommendedFoods: [
        "Vitamin C & polyphenol foods (amla, bell peppers, kiwi, berries, pomegranate)",
        "Carotenoid & lycopene rich produce (cooked tomatoes, carrots, sweet potato, spinach)",
        "Vitamin E & glutathione precursors (almonds, sunflower seeds, avocado, asparagus)",
        "Green tea catechins (EGCG) supporting endogenous photoprotection",
      ],
      limitOrAvoid: [
        "Excessive ultra-processed sugar (accelerates dermal glycation & oxidative stress)",
        "Photosensitizing excess alcohol paired with midday sun exposure",
      ],
      hydrationTarget: "2.2–2.6 L water daily + polyphenol-rich green/white tea",
    },
    avoidCompositions: [
      "Unregulated Hydroquinone >2% without physician supervision or Mercury/Steroid bleaching mixtures",
      "High-strength unbuffered Glycolic/TCA peels at home",
      "Phototoxic citrus oils (Bergamot, Lime, Lemon peel oils) in daytime products",
    ],
  },
  perioral_dermatitis: {
    pathophysiology:
      "Periorificial follicular barrier breakdown and microbial/immune dysregulation around the mouth and nasolabial folds, classically precipitated or maintained by topical steroids or heavy occlusives.",
    coreDrivers: [
      "Prior topical corticosteroid exposure causing epidermal thinning and steroid rebound",
      "Fluorinated toothpaste, SLS foaming agents, or heavy petrolatum/paraffin occlusives",
      "Impaired perioral stratum corneum hydration",
    ],
    preventionProtocol: [
      "Discontinue ALL topical hydrocortisone/steroid creams on the face immediately (expect brief 5–10 day rebound before clearing).",
      "Switch to SLS-free, non-fluoridated or careful-rinse toothpaste and cleanse mouth perimeter AFTER brushing.",
      "Adopt 'zero-therapy' minimalism around lips: avoid rich lip balms, heavy oils, and multi-step serums.",
      "Wash with plain lukewarm water or ultra-bland syndet cleanser once daily.",
    ],
    dietGuidance: {
      clinicalFocus:
        "Minimally irritating, whole-food anti-inflammatory nutrition avoiding perioral contact irritants.",
      recommendedFoods: [
        "Omega-3 fatty fish, leafy vegetables, steamed whole grains, and berries",
        "Probiotic yogurt/kefir and zinc-rich seeds supporting mucosal/barrier healing",
      ],
      limitOrAvoid: [
        "Acidic or spicy foods contacting the perioral skin barrier (citrus juices, hot sauces)",
        "Cinnamaldehyde-flavored gums/mints that trigger perioral contact dermatitis",
      ],
      hydrationTarget: "2.0–2.5 L water (use a straw if acidic beverages irritate perioral skin)",
    },
    avoidCompositions: [
      "Topical Corticosteroids (Hydrocortisone, Triamcinolone, Betamethasone)",
      "Sodium Lauryl Sulfate (SLS) in toothpastes & cleansers",
      "Heavy Petrolatum, Paraffin, Isopropyl Myristate, and Cinnamon/Mint flavorings",
    ],
  },
  seborrheic_dermatitis: {
    pathophysiology:
      "Lipophilic Malassezia yeast hydrolyzes sebaceous triglycerides into irritating free fatty acids (oleic acid), driving localized erythema, pruritus, and yellowish greasy desquamation.",
    coreDrivers: [
      "Malassezia spp. overgrowth in high-sebum facial folds (glabella, nasolabial, brows)",
      "Elevated unsaturated oleic acid disrupting tight junctions",
      "Cold/dry climate shifts or psychological stress impairing skin immune balance",
    ],
    preventionProtocol: [
      "Use strictly Malassezia-safe hydration (100% Sugarcane Squalane or MCT Caprylic-only C8/C10) — avoid standard plant oils.",
      "Treat associated scalp dandruff concurrently with ketoconazole/zinc pyrithione shampoo to prevent facial reseeding.",
      "Avoid picking scale; soften gently during wash and pat dry.",
    ],
    dietGuidance: {
      clinicalFocus:
        "Anti-inflammatory nutrition moderating sebum insulin spikes and supporting B-vitamin / zinc skin turnover.",
      recommendedFoods: [
        "Biotin, B6, and zinc sources (eggs, salmon, leafy greens, pumpkin seeds)",
        "Omega-3 fatty acids (chia, walnuts, sardines) and fermented probiotic foods",
      ],
      limitOrAvoid: [
        "Refined sugars, pastries, and high-yeast/alcohol excess during flares",
        "Trans fats and heavy saturated fast foods",
      ],
      hydrationTarget: "2.2 L water daily",
    },
    avoidCompositions: [
      "Long-chain fatty acids (Oleic, Lauric, Stearic, Palmitic oils: Olive, Coconut, Avocado, Shea)",
      "Polysorbate-20/60/80 & Esters (feed Malassezia yeast)",
      "Chronic facial steroid creams",
    ],
  },
  barrier_dermatitis: {
    pathophysiology:
      "Depletion of intercellular stratum corneum lamellar lipids (ceramides, cholesterol, free fatty acids) elevates transepidermal water loss (TEWL), exposing dermal C-fiber nerve endings to stinging.",
    coreDrivers: [
      "Cumulative over-exfoliation (stacking retinoids + AHA/BHA + foaming surfactants)",
      "Depleted ceramide-cholesterol-FFA 3:1:1 lipid ratio",
      "Low ambient humidity or harsh UV/wind exposure",
    ],
    preventionProtocol: [
      "Pause all exfoliating acids, scrubs, vitamin C, and retinoids for a full 14–21 day epidermal recovery cycle.",
      "Switch to non-foaming milky/syndet cleansers at pH 5.0–5.5 and cleanse once daily (PM only; water rinse AM).",
      "Apply ceramide-rich emulsion onto slightly damp skin within 60 seconds of washing.",
    ],
    dietGuidance: {
      clinicalFocus:
        "Essential fatty acid (omega-3/omega-6) replenishment supporting endogenous epidermal ceramide synthesis.",
      recommendedFoods: [
        "Fatty fish, walnuts, flaxseed oil, avocado, and extra-virgin olive oil",
        "Vitamin E, C, and collagen-building amino acids (eggs, legumes, colorful produce)",
      ],
      limitOrAvoid: [
        "Excessive caffeine/alcohol dehydration and ultra-processed low-nutrient snacks",
      ],
      hydrationTarget: "2.5 L water + electrolyte-balanced mineral intake",
    },
    avoidCompositions: [
      "Sodium Lauryl Sulfate (SLS) & Sodium Laureth Sulfate (SLES)",
      "Glycolic, Lactic, Salicylic Acids, Benzoyl Peroxide, and high-dose L-Ascorbic Acid during acute phase",
      "Alcohol Denat., Witch Hazel, Fragrance, and Essential Oils",
    ],
  },
  photoaging: {
    pathophysiology:
      "Cumulative UVA/UVB exposure generates matrix metalloproteinases (MMP-1/3/9) that fragment dermal type I & III collagen and elastin while producing irregular solar melanogenesis.",
    coreDrivers: [
      "Chronic UVA penetration degrading dermal extracellular matrix",
      "UV-induced reactive oxygen species (ROS) & lipid peroxidation",
      "Gradual decline in epidermal turnover and hyaluronic acid synthesis",
    ],
    preventionProtocol: [
      "Make broad-spectrum SPF 50+ PA++++ non-negotiable 365 days/year, including near windows and while driving.",
      "Pair daytime antioxidant defense with nighttime retinoid neocollagenesis.",
      "Avoid tanning beds, midday peak sun (10 AM–3 PM), and smoking (accelerates MMP-1 breakdown).",
    ],
    dietGuidance: {
      clinicalFocus:
        "Collagen-cofactor & antioxidant nutrition protecting dermal fibroblasts from oxidative photo-damage.",
      recommendedFoods: [
        "Vitamin C + glycine/proline sources (citrus, bell peppers, berries, bone broth/legumes)",
        "Astaxanthin/lycopene & polyphenols (wild salmon, tomatoes, blueberries, dark cocoa >85%)",
        "Healthy monounsaturated fats (olive oil, almonds, avocado)",
      ],
      limitOrAvoid: [
        "Refined sugars & deep-charred foods (form Advanced Glycation End-products / AGEs stiffening collagen)",
      ],
      hydrationTarget: "2.2–2.6 L water daily",
    },
    avoidCompositions: [
      "Harsh abrasive scrubs & denatured alcohol astringents",
      "Daytime retinoids (photolabile; reserve strictly for PM)",
    ],
  },
};

export function buildClinicalDossier(params: {
  conditionId: string;
  intake: ClinicalIntake;
  telemetry: OpticalTelemetry | null;
  isBarrierCompromised: boolean;
  isPregnant: boolean;
}): {
  rootCauseAnalysis: VerifiedPrescription["rootCauseAnalysis"];
  preventionProtocol: string[];
  dietGuidance: VerifiedPrescription["dietGuidance"];
  importantSkincare: VerifiedPrescription["importantSkincare"];
  avoidCompositions: string[];
} {
  const template =
    DOSSIER_BY_CONDITION[params.conditionId] ?? DOSSIER_BY_CONDITION.acne_vulgaris;

  const personalizedDrivers = [...template.coreDrivers];
  if (params.telemetry) {
    if (params.telemetry.erythemaIndex >= 60) {
      personalizedDrivers.push(
        `Optical scan confirmed elevated vascular erythema (${params.telemetry.erythemaIndex}/100)`
      );
    }
    if (params.telemetry.sebumShineIndex >= 55) {
      personalizedDrivers.push(
        `Optical scan detected heightened sebum specular reflectance (${params.telemetry.sebumShineIndex}/100)`
      );
    }
    if (params.telemetry.melaninVariance >= 58) {
      personalizedDrivers.push(
        `Optical scan detected uneven melanin dispersion (${params.telemetry.melaninVariance}/100)`
      );
    }
  }

  const aggravatingFactors: string[] = [];
  if (!params.intake.usesDailySpf) {
    aggravatingFactors.push("Absence of daily broad-spectrum UV photoprotection");
  }
  if (params.intake.lifestyle.stressLevel >= 4) {
    aggravatingFactors.push(
      `Elevated stress index (${params.intake.lifestyle.stressLevel}/5) driving cortisol/cytokine flare`
    );
  }
  if (params.intake.lifestyle.sleepHours === "<6h") {
    aggravatingFactors.push("Sub-optimal sleep (<6h) impairing overnight epidermal repair");
  }
  if (params.intake.safety.topicalSteroidUse) {
    aggravatingFactors.push("Recent facial corticosteroid use triggering barrier thinning/rebound");
  }
  if (params.intake.currentActives.length >= 3) {
    aggravatingFactors.push(
      `Poly-active regimen stacking (${params.intake.currentActives.slice(0, 3).join(", ")})`
    );
  }
  if (aggravatingFactors.length === 0) {
    aggravatingFactors.push(
      `Environmental context (${params.intake.lifestyle.climate.replace("_", "/")} climate · ${params.intake.lifestyle.uvExposure} UV exposure)`
    );
  }

  const preventionProtocol = [...template.preventionProtocol];
  if (params.isPregnant) {
    preventionProtocol.unshift(
      "Pregnancy/Lactation Rule: Avoid all oral/topical retinoids (tretinoin, adapalene, retinol), hydroquinone, and high-concentration salicylates."
    );
  }

  const importantSkincare: VerifiedPrescription["importantSkincare"] = [
    {
      category: "1. Gentle Cleanser (AM/PM)",
      recommendedFormula:
        params.intake.skinType === "oily" && !params.isBarrierCompromised
          ? "pH 5.2 Amino-Acid Syndet Gel Cleanser"
          : "Non-Foaming Lipid-Preserving Milky Cleanser",
      chemicalComposition:
        "Aqua, Cocamidopropyl Betaine / Sodium Cocoyl Isethionate (mild amphoteric surfactant), Glycerin 3%, Panthenol 1%, Allantoin 0.2%, Citric Acid (pH 5.2–5.5)",
      usageRule:
        "Massage 20–30 seconds with lukewarm water; pat dry gently without rubbing.",
    },
    {
      category: "2. Barrier Moisturizer (AM/PM)",
      recommendedFormula:
        params.conditionId === "seborrheic_dermatitis"
          ? "Malassezia-Safe Squalane + Panthenol Gel-Cream"
          : "Physiologic 3:1:1 Ceramide Lamellar Emulsion",
      chemicalComposition:
        params.conditionId === "seborrheic_dermatitis"
          ? "Aqua, Sugarcane Squalane 4%, Glycerin 4%, Panthenol 3%, Madecassoside 0.2%, Niacinamide 2%, Carbomer (Esters & Polysorbate-Free)"
          : "Aqua, Ceramide NP 0.5% + Ceramide AP 0.25% + Ceramide EOP 0.25% + Cholesterol + Phytosphingosine (3:1:1 molar ratio), Glycerin 5%, Panthenol 5%, Squalane 2%",
      usageRule:
        "Apply to slightly damp skin; can buffer underneath prescription retinoids during Weeks 1–2.",
    },
    {
      category: "3. Daily Photoprotection (AM)",
      recommendedFormula:
        params.conditionId === "melasma_pih"
          ? "Tinted Non-Nano Zinc Oxide + Iron Oxide Fluid SPF 50+"
          : "Non-Comedogenic Broad-Spectrum Mineral Fluid SPF 50+",
      chemicalComposition:
        params.conditionId === "melasma_pih"
          ? "Zinc Oxide 18.0% w/w, Iron Oxides (CI 77491, CI 77492, CI 77499 — 400–500 nm HEV filter), Caprylic/Capric Triglyceride, Squalane, Bisabolol 0.5%, Tocopherol"
          : "Zinc Oxide 16.0% w/w, Titanium Dioxide 4.0%, Niacinamide 2.0%, Squalane, Ectoin 0.5%, Silica (Oil-Free & Fragrance-Free)",
      usageRule:
        "Apply two full finger-lengths (~1.2 mL) 15 minutes before sun exposure; reapply every 2–3 hrs outdoors.",
    },
  ];

  return {
    rootCauseAnalysis: {
      pathophysiology: template.pathophysiology,
      primaryDrivers: personalizedDrivers,
      aggravatingFactors,
    },
    preventionProtocol,
    dietGuidance: template.dietGuidance,
    importantSkincare,
    avoidCompositions: template.avoidCompositions,
  };
}
