export interface ScoringCriteriaTemplate {
  id: string;
  created_by: string | null;
  name_th: string;
  name_en: string | null;
  description: string | null;
  default_min: number;
  default_max: number;
  sort_order: number;
  is_system_default: boolean;
  created_at: string;
}

export interface PhaseScoringCriterion {
  id: string;
  phase_id: string;
  template_id: string | null;
  name_th: string;
  description: string | null;
  min_score: number;
  max_score: number;
  sort_order: number;
  is_default: boolean;
  is_deleted: boolean;
  created_at: string;
}

export interface PhaseScore {
  id: string;
  phase_id: string;
  criterion_id: string;
  score: number;
  updated_by: string | null;
  updated_at: string;
}

export interface CriterionWithScore extends PhaseScoringCriterion {
  score: number;
  score_id: string | null;
}

export const DEFAULT_CRITERIA = [
  { name_th: 'Completeness', name_en: 'Completeness', description: 'Completeness of content and presented information', min: 0, max: 20 },
  { name_th: 'UI/UX Design', name_en: 'UI/UX Design', description: 'Quality of UI/UX design and aesthetics', min: 0, max: 20 },
  { name_th: 'Functionality', name_en: 'Functionality', description: 'Correctness and efficiency of functions', min: 0, max: 20 },
  { name_th: 'Documentation', name_en: 'Documentation', description: 'Quality and completeness of documentation', min: 0, max: 10 },
  { name_th: 'Presentation', name_en: 'Presentation', description: 'Presentation and communication skills', min: 0, max: 30 },
];
