import { BookingStatus, STATUS_LABELS } from '@/lib/types';

interface StatusBadgeProps {
  status: BookingStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const statusClasses: Record<BookingStatus, string> = {
    pending: 'status-badge status-pending',
    approved: 'status-badge status-approved',
    rejected: 'status-badge status-rejected',
    reschedule_proposed: 'status-badge status-reschedule',
    cancelled: 'status-badge status-cancelled',
    completed: 'status-badge status-completed',
  };

  return (
    <span className={statusClasses[status]}>
      {STATUS_LABELS[status]}
    </span>
  );
}
