import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Project, ApprovalStatus } from '@/lib/projectTypes';
import { ApprovalStatusBadge } from './ApprovalStatusBadge';
import { EditProjectDialog } from './EditProjectDialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Check, X, Loader2, AlertCircle, Pencil } from 'lucide-react';
import { toast } from 'sonner';

interface ProjectApprovalControlsProps {
  project: Project;
  isAdvisor: boolean;
  onUpdate: () => void;
}

export function ProjectApprovalControls({ project, isAdvisor, onUpdate }: ProjectApprovalControlsProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  const handleApprove = async () => {
    if (!user) return;
    setLoading(true);

    // Update project approval status
    const { error: updateError } = await supabase
      .from('projects')
      .update({ 
        approval_status: 'approved' as any,
        status: 'in_review' as any,
      })
      .eq('id', project.id);

    if (updateError) {
      toast.error('Failed to approve project');
      setLoading(false);
      return;
    }

    // Create action log
    await supabase.from('project_phase_actions').insert({
      project_id: project.id,
      actor_id: user.id,
      action_type: 'project_approved',
      message: `Approved project "${project.title}"`,
    });

    // Notify student
    await supabase.from('notifications').insert({
      user_id: project.student_id,
      type: 'project_approved' as any,
      title: 'Project Approved ✅',
      body: `Project "${project.title}" has been approved. You can now submit files.`,
      link: `/student/projects`,
    });

    toast.success('Project approved successfully!');
    setLoading(false);
    onUpdate();
  };

  const handleReject = async () => {
    if (!user || !rejectionReason.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }
    setLoading(true);

    // Update project approval status
    const { error: updateError } = await supabase
      .from('projects')
      .update({ 
        approval_status: 'rejected' as any,
        rejection_reason: rejectionReason.trim(),
      })
      .eq('id', project.id);

    if (updateError) {
      toast.error('Failed to reject project');
      setLoading(false);
      return;
    }

    // Create action log
    await supabase.from('project_phase_actions').insert({
      project_id: project.id,
      actor_id: user.id,
      action_type: 'project_rejected',
      message: `Rejected project: ${rejectionReason.trim()}`,
    });

    // Notify student
    await supabase.from('notifications').insert({
      user_id: project.student_id,
      type: 'project_rejected' as any,
      title: 'Project Rejected',
      body: `Project "${project.title}" was rejected. Reason: ${rejectionReason.trim()}`,
      link: `/student/projects`,
    });

    toast.success('Project rejected');
    setRejectDialogOpen(false);
    setRejectionReason('');
    setLoading(false);
    onUpdate();
  };

  // Show approval status for everyone
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-600">Approval Status:</span>
        <ApprovalStatusBadge status={project.approval_status as ApprovalStatus} />
      </div>

      {/* Show rejection reason if rejected */}
      {project.approval_status === 'rejected' && project.rejection_reason && (
        <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-medium text-red-700">Rejection Reason:</p>
            <p className="text-sm text-red-600">{project.rejection_reason}</p>
          </div>
        </div>
      )}

      {/* Advisor actions - only show when pending */}
      {isAdvisor && project.approval_status === 'pending' && (
        <div className="flex gap-2 pt-2">
          <Button
            onClick={handleApprove}
            className="bg-green-600 hover:bg-green-500 text-white"
            disabled={loading}
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Check className="h-4 w-4 mr-2" />}
            Approve Project
          </Button>
          <Button
            onClick={() => setRejectDialogOpen(true)}
            variant="destructive"
            disabled={loading}
          >
            <X className="h-4 w-4 mr-2" />
            Reject
          </Button>
        </div>
      )}

      {/* Student info banner and edit button when rejected */}
      {!isAdvisor && project.approval_status === 'rejected' && (
        <div className="space-y-3">
          <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
            <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-red-700">
              Project was rejected. Please edit and resubmit for approval.
            </p>
          </div>
          <Button
            onClick={() => setEditDialogOpen(true)}
            variant="outline"
            className="w-full"
          >
            <Pencil className="h-4 w-4 mr-2" />
            Edit and Resubmit
          </Button>
        </div>
      )}

      {/* Student info banner when pending */}
      {!isAdvisor && project.approval_status === 'pending' && (
        <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
          <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-amber-700">
            Please wait for advisor approval before submitting files
          </p>
        </div>
      )}

      {/* Edit Dialog for rejected projects */}
      <EditProjectDialog
        project={project}
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onUpdate={onUpdate}
      />

      {/* Rejection Dialog */}
      <AlertDialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject Project</AlertDialogTitle>
            <AlertDialogDescription>
              Please provide a reason for rejecting project "{project.title}"
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Label htmlFor="rejection-reason">Reason *</Label>
            <Textarea
              id="rejection-reason"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Enter rejection reason..."
              rows={3}
              className="mt-2"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleReject}
              disabled={loading || !rejectionReason.trim()}
              className="bg-red-600 hover:bg-red-500"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Confirm Reject
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
