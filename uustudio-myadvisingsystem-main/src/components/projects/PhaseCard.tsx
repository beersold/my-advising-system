import { ProjectPhase, PHASE_STATUS_LABELS, PHASE_STATUS_COLORS } from '@/lib/projectTypes';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { CheckCircle2, Clock, AlertCircle, FileText } from 'lucide-react';

interface PhaseCardProps {
  phase: ProjectPhase;
  isSelected: boolean;
  onClick: () => void;
}

export function PhaseCard({ phase, isSelected, onClick }: PhaseCardProps) {
  const getStatusIcon = () => {
    switch (phase.status) {
      case 'approved':
        return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case 'needs_revision':
        return <AlertCircle className="h-5 w-5 text-red-600" />;
      case 'submitted':
        return <FileText className="h-5 w-5 text-blue-600" />;
      default:
        return <Clock className="h-5 w-5 text-amber-600" />;
    }
  };

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left p-4 rounded-xl border transition-all',
        isSelected
          ? 'border-primary-500 bg-primary-50 shadow-md'
          : 'border-gray-200 bg-white hover:border-primary-300 hover:shadow-sm'
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">
          {getStatusIcon()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-gray-900 truncate">{phase.phase_title}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className={cn('text-xs px-2 py-0.5 rounded-full', PHASE_STATUS_COLORS[phase.status])}>
              {PHASE_STATUS_LABELS[phase.status]}
            </span>
          </div>
          {phase.updated_at && (
            <p className="text-xs text-gray-500 mt-1">
              อัปเดต: {format(new Date(phase.updated_at), 'd MMM yyyy', { locale: th })}
            </p>
          )}
        </div>
      </div>
    </button>
  );
}
