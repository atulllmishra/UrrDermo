export type WorkspaceTab =
  | "consultation"
  | "routine"
  | "conditions"
  | "tracker"
  | "verify";

export type ConsultationStep = "scan" | "intake" | "assessment" | "prescription";

export type FacialZoneId =
  | "forehead"
  | "glabella"
  | "temples"
  | "periorbital"
  | "nose"
  | "left_cheek"
  | "right_cheek"
  | "nasolabial"
  | "perioral"
  | "chin"
  | "jawline";

export type SkinType = "oily" | "combination" | "dry" | "normal" | "sensitive";

export type FitzpatrickType = "I" | "II" | "III" | "IV" | "V" | "VI";

export type BarrierStatus = "intact" | "sensitized" | "compromised";

export type DurationBand =
  | "under_2_weeks"
  | "2_to_8_weeks"
  | "2_to_6_months"
  | "over_6_months";

export type OnsetPattern =
  | "sudden_flare"
  | "gradual_progression"
  | "cyclical_hormonal"
  | "chronic_persistent";

export type LesionCountBand = "0-5" | "6-15" | "16-30" | "30+";

export type ConcernCategory =
  | "inflammatory_acne"
  | "comedonal_acne"
  | "hormonal_cystic"
  | "pie_red_marks"
  | "pih_dark_spots"
  | "melasma"
  | "rosacea_flushing"
  | "perioral_dermatitis"
  | "seborrheic_flaking"
  | "barrier_dehydration"
  | "enlarged_pores_sebum"
  | "photoaging_lines";

export interface ZoneOpticalMetrics {
  zone: FacialZoneId;
  label: string;
  erythema: number;
  pigmentVariance: number;
  sebumShine: number;
  textureContrast: number;
}

export interface OpticalTelemetry {
  capturedAt: string;
  source: "camera" | "upload" | "preset";
  angleCount: number;
  imageWidth: number;
  imageHeight: number;
  skinCoveragePct: number;
  ambientLuminance: number;
  lightingQuality: "underexposed" | "optimal" | "overexposed";
  sharpnessScore: number;
  estimatedFitzpatrick: FitzpatrickType;
  itaAngleDeg: number;
  erythemaIndex: number;
  melaninVariance: number;
  sebumShineIndex: number;
  texturePoreIndex: number;
  periorbitalDelta: number;
  zoneMetrics: ZoneOpticalMetrics[];
  snapshotDataUrl?: string;
}

export interface CapturedScanAngle {
  id: string;
  angle: "front" | "left" | "right" | "closeup";
  dataUrl: string;
  width: number;
  height: number;
  capturedAt: string;
}

export interface ExtractedNlpSignals {
  matchedMorphologies: { label: string; category: ConcernCategory; term: string }[];
  matchedZones: { zone: FacialZoneId; term: string }[];
  matchedTriggers: string[];
  matchedSymptoms: string[];
  matchedSafetyCues: { label: string; severity: "caution" | "red_flag"; term: string }[];
  inferredSeverityBoost: number;
}

export interface ClinicalIntake {
  patientName: string;
  patientInitials: string;
  exactAge: string;
  patientContact: string;
  ageGroup: "13-17" | "18-24" | "25-34" | "35-44" | "45-54" | "55+";
  biologicalSex: "female" | "male" | "intersex_unspecified";
  description: string;
  affectedZones: FacialZoneId[];
  primaryConcerns: ConcernCategory[];
  lesionCount: LesionCountBand;
  duration: DurationBand;
  onsetPattern: OnsetPattern;
  symptoms: {
    painTenderness: number;
    itchPruritus: number;
    burningStinging: number;
    tightnessFlaking: number;
  };
  skinType: SkinType;
  fitzpatrick: FitzpatrickType;
  barrierStatus: BarrierStatus;
  currentActives: string[];
  usesDailySpf: boolean;
  cleanserStyle: "foaming" | "gentle_hydrating" | "exfoliating" | "none_water";
  safety: {
    pregnantOrNursing: boolean;
    tryingToConceive: boolean;
    allergies: string[];
    recentProcedures: boolean;
    topicalSteroidUse: boolean;
    keloidHistory: boolean;
    suspiciousChangingLesion: boolean;
    systemicSymptoms: boolean;
  };
  lifestyle: {
    uvExposure: "low" | "moderate" | "high";
    stressLevel: number;
    sleepHours: "<6h" | "6-7h" | "7-9h";
    climate: "humid" | "temperate" | "dry_cold";
    maskOrFriction: boolean;
  };
}

export interface DiagnosticCandidate {
  id: string;
  name: string;
  icdCode: string;
  confidence: number;
  summary: string;
  evidenceDrivers: string[];
}

export interface AxisScores {
  inflammatoryLoad: number;
  pigmentUniformity: number;
  barrierIntegrity: number;
  sebumBalance: number;
  overallSkinHealth: number;
}

export interface SafetyAuditEntry {
  rule: string;
  status: "cleared" | "excluded_contraindication" | "urgent_escalation";
  detail: string;
}

export interface ClinicalAssessment {
  id: string;
  generatedAt: string;
  triageStatus: "standard_rx_eligible" | "gentle_barrier_first" | "urgent_in_person_referral";
  triageReason: string;
  primaryCondition: DiagnosticCandidate;
  secondaryConditions: DiagnosticCandidate[];
  axisScores: AxisScores;
  zoneFindings: {
    zone: FacialZoneId;
    label: string;
    finding: string;
    intensity: "low" | "moderate" | "elevated";
  }[];
  extractedSignalsSummary: string[];
  safetyAudit: SafetyAuditEntry[];
  aiNarrativeModel: string;
  patientGuidance: string[];
}

export interface PrescriptionItem {
  id: string;
  activeName: string;
  concentration: string;
  composition: string;
  mechanism: string;
  vehicle: string;
  classification: "Rx-Grade Formulary" | "Clinical Adjunct OTC";
  targetIndication: string;
  dosage: string;
  timing: "AM" | "PM" | "AM & PM";
  stepOrder: number;
  rampUpSchedule: string;
  dispenseQuantity: string;
  refillsAllowed: number;
  clinicalNotes: string;
  pregnancySafe: boolean;
}

export interface RoutineStep {
  step: number;
  timing: "AM" | "PM";
  category: string;
  productOrActive: string;
  instruction: string;
  waitTime?: string;
}

export interface PrescriptionScanRecord {
  capturedAt: string;
  source: "camera" | "upload" | "preset";
  angleCount: number;
  lightingQuality: "underexposed" | "optimal" | "overexposed";
  itaAngleDeg: number;
  erythemaIndex: number;
  melaninVariance: number;
  sebumShineIndex: number;
  texturePoreIndex: number;
  snapshotDataUrl?: string;
  scanImageSha256?: string;
}

export interface VerifiedPrescription {
  rxId: string;
  receiptId: string;
  stampCode: string;
  issuedAt: string;
  expiresAt: string;
  status: "SITE_VERIFIED" | "REFERRAL_ONLY";
  protocolVersion: string;
  patientSummary: {
    patientId: string;
    fullName: string;
    initials: string;
    ageDisplay: string;
    biologicalSex: string;
    contactRef: string;
    skinType: SkinType;
    fitzpatrick: FitzpatrickType;
    barrierStatus: BarrierStatus;
    allergies: string[];
    pregnancyCleared: boolean;
    chiefComplaint: string;
    affectedZones: string[];
  };
  scanRecord?: PrescriptionScanRecord;
  primaryIndication: string;
  rootCauseAnalysis: {
    pathophysiology: string;
    primaryDrivers: string[];
    aggravatingFactors: string[];
  };
  preventionProtocol: string[];
  dietGuidance: {
    clinicalFocus: string;
    recommendedFoods: string[];
    limitOrAvoid: string[];
    hydrationTarget: string;
  };
  importantSkincare: {
    category: string;
    recommendedFormula: string;
    chemicalComposition: string;
    usageRule: string;
  }[];
  avoidCompositions: string[];
  items: PrescriptionItem[];
  amRoutine: RoutineStep[];
  pmRoutine: RoutineStep[];
  contraindicationsScreened: string[];
  monitoringMilestones: { week: string; expectation: string }[];
  followUpDays: number;
  verificationHash: string;
  hmacSignature: string;
  issuerLabel: string;
}

export interface ConsultationResponse {
  assessment: ClinicalAssessment;
  prescription: VerifiedPrescription;
  extractedNlp: ExtractedNlpSignals;
}

export interface InciIngredientFinding {
  rawName: string;
  normalizedName: string;
  role: string;
  comedogenicity: number;
  irritancy: number;
  malasseziaFlag: boolean;
  fragranceOrSensitizer: boolean;
  pregnancyCaution: boolean;
  rxConflicts: string[];
  note: string;
}

export interface InciAnalysisResult {
  totalIngredients: number;
  compatibilityScore: number;
  verdict: "Compatible" | "Use With Caution" | "Conflict Detected";
  barrierImpact: "Supportive" | "Neutral" | "Drying / Stripping";
  flaggedConflicts: string[];
  findings: InciIngredientFinding[];
  recommendations: string[];
}

export interface TrackerEntry {
  id: string;
  createdAt: string;
  rxId: string;
  primaryCondition: string;
  overallSkinHealth: number;
  erythemaIndex: number;
  melaninVariance: number;
  barrierIntegrity: number;
  inflammatoryLoad: number;
  lesionCount: LesionCountBand;
  notes: string;
  triggersLogged: string[];
  snapshotDataUrl?: string;
}

export interface VerificationResult {
  valid: boolean;
  status: "VERIFIED" | "EXPIRED" | "INVALID_SIGNATURE" | "NOT_FOUND";
  message: string;
  checkedAt: string;
  record?: VerifiedPrescription;
}
