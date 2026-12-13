export type InteractionSeverity = 'Nghiêm trọng' | 'Trung bình' | 'Nhẹ';

export interface DrugDatabaseRecord {
  inputName: string;
  standardizedName: string;
  rxcui: string | null;
  rxnormName: string | null;
  pharmacologicClass: string | null;
  atcCode: string | null;
  openFdaMatched: boolean;
  dailyMedUrl: string | null;
  openFdaUrl: string | null;
  boxedWarningExcerpt: string | null;
  interactionExcerpt: string | null;
}

export interface AnalyzedDrugProfile {
  inputName: string;
  genericName: string;
  pharmacologicClassVi: string;
  keyEnzymesOrTargets: string;
  rxcui: string | null;
  atcCode: string | null;
  dailyMedUrl: string | null;
  openFdaMatched: boolean;
  clinicalNoteVi: string;
}

export interface DrugInteractionItem {
  id: string;
  drugA: string;
  drugB: string;
  severity: InteractionSeverity;
  mechanismCategory: string;
  mechanismSummary: string;
  clinicalEffects: string;
  timingRecommendation: string;
  management: string;
  evidenceLevel: string;
  databaseSource: string;
}

export interface GroundingReference {
  title: string;
  url: string;
  sourceType: 'DailyMed / FDA' | 'NIH RxNorm' | 'Tài liệu Dược lý';
}

export interface InteractionAnalysisResponse {
  analyzedAt: string;
  patientContext: string | null;
  drugRecords: DrugDatabaseRecord[];
  normalizedDrugs: AnalyzedDrugProfile[];
  interactions: DrugInteractionItem[];
  overallSummary: string;
  summaryBullets: string[];
  monitoringPlan: string[];
  references: GroundingReference[];
  medicalDisclaimer: string;
}

export interface DrugSuggestion {
  name: string;
  rxcui?: string;
  source: string;
}

export interface FollowUpAnswerResponse {
  answer: string;
  references: GroundingReference[];
  medicalDisclaimer: string;
}
