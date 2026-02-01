import { ProjectStatus, PhaseStatus, PROJECT_STATUS_LABELS, PHASE_STATUS_LABELS, PHASE_STATUS_COLORS } from '@/lib/projectTypes';
import { cn } from '@/lib/utils';

interface ProjectStatusBadgeProps {
  status: ProjectStatus;
}

export function ProjectStatusBadge({ status }: ProjectStatusBadgeProps) {
  const statusClasses: Record<ProjectStatus, string> = {
    pending: 'bg-amber-100 text-amber-700',
    in_review: 'bg-blue-100 text-blue-700',
    needs_revision: 'bg-red-100 text-red-700',
    approved: 'bg-green-100 text-green-700',
    completed: 'bg-emerald-100 text-emerald-700',
  };

  return (
    <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium', statusClasses[status])}>
      {PROJECT_STATUS_LABELS[status]}
    </span>
  );
}

interface PhaseStatusBadgeProps {
  status: PhaseStatus;
}

export function PhaseStatusBadge({ status }: PhaseStatusBadgeProps) {
  return (
    <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium', PHASE_STATUS_COLORS[status])}>
      {PHASE_STATUS_LABELS[status]}
    </span>
  );
}
