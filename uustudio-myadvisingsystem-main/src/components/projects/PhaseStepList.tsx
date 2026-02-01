import { useState } from 'react';
import { ProjectPhase, PHASE_STATUS_LABELS, PHASE_STATUS_COLORS } from '@/lib/projectTypes';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { CheckCircle2, Clock, AlertCircle, FileText, Pencil, Plus, Trash2, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface PhaseStepListProps {
  phases: ProjectPhase[];
  selectedPhase: ProjectPhase | null;
  onSelect: (phase: ProjectPhase) => void;
  projectId: string;
  isAdvisor: boolean;
  onPhasesChange: () => void;
}

export function PhaseStepList({ 
  phases, 
  selectedPhase, 
  onSelect, 
  projectId, 
  isAdvisor, 
  onPhasesChange 
}: PhaseStepListProps) {
  const [editingPhaseId, setEditingPhaseId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [addingPhase, setAddingPhase] = useState(false);
  const [newPhaseTitle, setNewPhaseTitle] = useState('');

  const getStatusIcon = (status: ProjectPhase['status']) => {
    switch (status) {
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

  const handleStartEdit = (phase: ProjectPhase) => {
    setEditingPhaseId(phase.id);
    setEditTitle(phase.phase_title);
  };

  const handleSaveEdit = async (phaseId: string) => {
    if (!editTitle.trim()) {
      toast.error('Please enter a chapter name');
      return;
    }

    const { error } = await supabase
      .from('project_phases')
      .update({ phase_title: editTitle.trim() })
      .eq('id', phaseId);

    if (error) {
      toast.error('Failed to save');
      return;
    }

    toast.success('Saved successfully ✅');
    setEditingPhaseId(null);
    onPhasesChange();
  };

  const handleCancelEdit = () => {
    setEditingPhaseId(null);
    setEditTitle('');
  };

  const handleAddPhase = async () => {
    if (!newPhaseTitle.trim()) {
      toast.error('Please enter a chapter name');
      return;
    }

    const nextPhaseNumber = Math.max(...phases.map(p => p.phase_number), 0) + 1;

    const { error } = await supabase.from('project_phases').insert({
      project_id: projectId,
      phase_number: nextPhaseNumber,
      phase_title: newPhaseTitle.trim(),
      status: 'pending',
      is_default: false,
    });

    if (error) {
      toast.error('Failed to add chapter: ' + error.message);
      return;
    }

    toast.success('Chapter added ✅');
    setAddingPhase(false);
    setNewPhaseTitle('');
    onPhasesChange();
  };

  const handleDeletePhase = async (phase: ProjectPhase) => {
    const { error } = await supabase
      .from('project_phases')
      .delete()
      .eq('id', phase.id);

    if (error) {
      toast.error('Failed to delete chapter: ' + error.message);
      return;
    }

    toast.success('Chapter deleted');
    onPhasesChange();
  };

  return (
    <div className="flex flex-col h-full">
      <h3 className="text-sm font-semibold text-gray-700 mb-3 px-1">Select Chapter</h3>
      
      {/* Phase list with step indicator */}
      <div className="flex-1 overflow-y-auto space-y-1">
        {phases.map((phase, index) => {
          const isSelected = selectedPhase?.id === phase.id;
          const isEditing = editingPhaseId === phase.id;

          return (
            <div key={phase.id} className="relative">
              {/* Connector line */}
              {index < phases.length - 1 && (
                <div className="absolute left-5 top-14 w-0.5 h-4 bg-gray-200" />
              )}

              <button
                onClick={() => !isEditing && onSelect(phase)}
                className={cn(
                  'w-full text-left p-3 rounded-xl border transition-all',
                  isSelected
                    ? 'border-primary-500 bg-primary-50 shadow-md'
                    : 'border-gray-200 bg-white hover:border-primary-300 hover:shadow-sm'
                )}
              >
                <div className="flex items-start gap-3">
                  {/* Step number circle */}
                  <div className={cn(
                    'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold',
                    phase.status === 'approved' 
                      ? 'bg-green-100 text-green-700'
                      : phase.status === 'needs_revision'
                      ? 'bg-red-100 text-red-700'
                      : phase.status === 'submitted'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-gray-100 text-gray-600'
                  )}>
                    {phase.phase_number}
                  </div>

                  <div className="flex-1 min-w-0">
                    {isEditing ? (
                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <Input
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="h-8 text-sm"
                          autoFocus
                        />
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8"
                          onClick={() => handleSaveEdit(phase.id)}
                        >
                          <Check className="h-4 w-4 text-green-600" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8"
                          onClick={handleCancelEdit}
                        >
                          <X className="h-4 w-4 text-gray-600" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-gray-900 truncate text-sm">{phase.phase_title}</p>
                          {isAdvisor && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStartEdit(phase);
                              }}
                              className="opacity-0 group-hover:opacity-100 hover:text-primary-600 transition-opacity"
                            >
                              <Pencil className="h-3 w-3 text-gray-400 hover:text-primary-600" />
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={cn('text-xs px-2 py-0.5 rounded-full', PHASE_STATUS_COLORS[phase.status])}>
                            {PHASE_STATUS_LABELS[phase.status]}
                          </span>
                          {(phase.project_score !== null || phase.report_score !== null) && (
                            <span className="text-xs text-gray-500">
                              Score: {phase.project_score ?? '-'}/{phase.report_score ?? '-'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          {phase.last_submission_at 
                            ? `Last submitted: ${format(new Date(phase.last_submission_at), 'd MMM')}`
                            : `Updated: ${format(new Date(phase.updated_at), 'd MMM')}`
                          }
                        </p>
                      </>
                    )}
                  </div>

                  {/* Delete button for all phases (advisor only) */}
                  {isAdvisor && !isEditing && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeletePhase(phase);
                      }}
                      className="opacity-50 hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </button>
                  )}

                  {/* Status icon */}
                  <div className="flex-shrink-0">
                    {getStatusIcon(phase.status)}
                  </div>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {/* Add phase button (advisor only) */}
      {isAdvisor && (
        <div className="mt-3 pt-3 border-t">
          {addingPhase ? (
            <div className="space-y-2">
              <Input
                value={newPhaseTitle}
                onChange={(e) => setNewPhaseTitle(e.target.value)}
                placeholder="Additional chapter name..."
                className="text-sm"
                autoFocus
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={handleAddPhase} className="flex-1">
                  <Check className="h-4 w-4 mr-1" /> Add
                </Button>
                <Button size="sm" variant="outline" onClick={() => {
                  setAddingPhase(false);
                  setNewPhaseTitle('');
                }}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => setAddingPhase(true)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Chapter
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
