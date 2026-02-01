import { Profile } from './types';

export type ProjectStatus = 'pending' | 'in_review' | 'needs_revision' | 'approved' | 'completed';
export type PhaseStatus = 'pending' | 'submitted' | 'approved' | 'needs_revision';
export type ProjectFileType = 'project_doc' | 'supporting_doc' | 'feedback_file';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface Project {
  id: string;
  student_id: string;
  advisor_id: string;
  title: string;
  topic: string;
  description: string | null;
  status: ProjectStatus;
  approval_status: ApprovalStatus;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  student?: Profile;
  advisor?: Profile;
}

export interface ProjectPhase {
  id: string;
  project_id: string;
  phase_number: number;
  phase_title: string;
  status: PhaseStatus;
  student_note: string | null;
  advisor_note: string | null;
  last_submission_at: string | null;
  updated_at: string;
  project_score: number | null;
  report_score: number | null;
  is_default: boolean;
}

export interface ProjectFile {
  id: string;
  project_id: string;
  phase_id: string;
  uploader_id: string;
  file_type: ProjectFileType;
  storage_path: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  note: string | null;
  created_at: string;
  uploader?: Profile;
}

export interface ProjectPhaseAction {
  id: string;
  project_id: string;
  phase_id: string | null;
  actor_id: string;
  action_type: string;
  message: string | null;
  created_at: string;
  actor?: Profile;
}

export const PHASE_TITLES = [
  'Chapter 1: Introduction',
  'Chapter 2: Literature Review',
  'Chapter 3: Methodology',
  'Chapter 4: Results',
  'Chapter 5: Conclusion',
];

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  pending: 'Pending',
  in_review: 'In Review',
  needs_revision: 'Needs Revision',
  approved: 'Approved',
  completed: 'Completed',
};

export const PHASE_STATUS_LABELS: Record<PhaseStatus, string> = {
  pending: 'Pending Review',
  submitted: 'Submitted',
  approved: 'Approved',
  needs_revision: 'Needs Revision',
};

export const PHASE_STATUS_COLORS: Record<PhaseStatus, string> = {
  pending: 'bg-amber-100 text-amber-700',
  submitted: 'bg-blue-100 text-blue-700',
  approved: 'bg-green-100 text-green-700',
  needs_revision: 'bg-red-100 text-red-700',
};

export const APPROVAL_STATUS_LABELS: Record<ApprovalStatus, string> = {
  pending: 'Pending Approval',
  approved: 'Approved',
  rejected: 'Rejected',
};

export const APPROVAL_STATUS_COLORS: Record<ApprovalStatus, string> = {
  pending: 'bg-amber-100 text-amber-700 border-amber-200',
  approved: 'bg-green-100 text-green-700 border-green-200',
  rejected: 'bg-red-100 text-red-700 border-red-200',
};
