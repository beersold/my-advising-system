import { ApprovalStatus, APPROVAL_STATUS_LABELS, APPROVAL_STATUS_COLORS } from '@/lib/projectTypes';
import { cn } from '@/lib/utils';

interface ApprovalStatusBadgeProps {
  status: ApprovalStatus;
  className?: string;
}

export function ApprovalStatusBadge({ status, className }: ApprovalStatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border',
        APPROVAL_STATUS_COLORS[status],
        className
      )}
    >
      {APPROVAL_STATUS_LABELS[status]}
    </span>
  );
}
