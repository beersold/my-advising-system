import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Project, ProjectPhase } from '@/lib/projectTypes';
import { ProjectStatusBadge } from './ProjectStatusBadge';
import { ProjectApprovalControls } from './ProjectApprovalControls';
import { PhaseStepList } from './PhaseStepList';
import { PhaseDetailPanel } from './PhaseDetailPanel';
import { format } from 'date-fns';
import { Loader2, User } from 'lucide-react';

interface ProjectDetailModalProps {
  project: Project | null;
  isAdvisor: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: () => void;
}

export function ProjectDetailModal({ project, isAdvisor, open, onOpenChange, onUpdate }: ProjectDetailModalProps) {
  const [currentProject, setCurrentProject] = useState<Project | null>(project);
  const [phases, setPhases] = useState<ProjectPhase[]>([]);
  const [selectedPhase, setSelectedPhase] = useState<ProjectPhase | null>(null);
  const [loading, setLoading] = useState(true);

  // Keep currentProject in sync with prop changes
  useEffect(() => {
    setCurrentProject(project);
  }, [project]);

  const fetchPhases = async () => {
    if (!currentProject) return;
    setLoading(true);

    const { data } = await supabase
      .from('project_phases')
      .select('*')
      .eq('project_id', currentProject.id)
      .order('phase_number');

    const phasesData = (data || []) as unknown as ProjectPhase[];
    setPhases(phasesData);
    if (phasesData.length > 0 && !selectedPhase) {
      setSelectedPhase(phasesData[0]);
    }
    setLoading(false);
  };

  const refetchProject = async () => {
    if (!project) return;
    
    const { data } = await supabase
      .from('projects')
      .select(`
        *,
        student:profiles!projects_student_id_fkey(id, full_name, student_id, email),
        advisor:profiles!projects_advisor_id_fkey(id, full_name, advisor_title, department)
      `)
      .eq('id', project.id)
      .single();
    
    if (data) {
      setCurrentProject(data as unknown as Project);
    }
    onUpdate();
  };

  useEffect(() => {
    if (open && currentProject) {
      fetchPhases();
    }
  }, [open, currentProject?.id]);

  if (!currentProject) return null;

  const otherParty = isAdvisor ? currentProject.student : currentProject.advisor;
  const isProjectApproved = currentProject.approval_status === 'approved';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl h-[85vh] flex flex-col p-0">
        <DialogHeader className="p-6 pb-4 border-b">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <DialogTitle className="text-xl">{currentProject.title}</DialogTitle>
              <p className="text-sm text-gray-600 mt-1">{currentProject.topic}</p>
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                <ProjectStatusBadge status={currentProject.status} />
                <span className="text-xs text-gray-500 flex items-center gap-1">
                  <User className="h-3 w-3" />
                  {isAdvisor ? 'Student' : 'Advisor'}: {otherParty?.full_name}
                </span>
                <span className="text-xs text-gray-500">
                  Created: {format(new Date(currentProject.created_at), 'd MMM yyyy')}
                </span>
              </div>
              {/* Approval Controls */}
              <div className="mt-4">
                <ProjectApprovalControls 
                  project={currentProject} 
                  isAdvisor={isAdvisor} 
                  onUpdate={refetchProject} 
                />
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 flex overflow-hidden">
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            </div>
          ) : (
            <>
              {/* Left: Phase list with step indicator */}
              <div className="w-80 border-r bg-gray-50 p-4 overflow-hidden flex flex-col">
                <PhaseStepList
                  phases={phases}
                  selectedPhase={selectedPhase}
                  onSelect={setSelectedPhase}
                  projectId={currentProject.id}
                  isAdvisor={isAdvisor}
                  onPhasesChange={() => {
                    fetchPhases();
                    onUpdate();
                  }}
                />
              </div>

              {/* Right: Phase detail */}
              <div className="flex-1 p-6 overflow-y-auto">
                {selectedPhase ? (
                  <PhaseDetailPanel
                    phase={selectedPhase}
                    projectId={currentProject.id}
                    isAdvisor={isAdvisor}
                    isProjectApproved={isProjectApproved}
                    onUpdate={() => {
                      fetchPhases();
                      onUpdate();
                    }}
                  />
                ) : (
                  <div className="h-full flex items-center justify-center text-gray-500">
                    Select a chapter from the left
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
