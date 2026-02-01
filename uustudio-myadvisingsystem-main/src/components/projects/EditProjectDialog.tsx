import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Project } from '@/lib/projectTypes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Send } from 'lucide-react';
import { toast } from 'sonner';

interface EditProjectDialogProps {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: () => void;
}

export function EditProjectDialog({ project, open, onOpenChange, onUpdate }: EditProjectDialogProps) {
  const { user } = useAuth();
  const [title, setTitle] = useState(project.title);
  const [topic, setTopic] = useState(project.topic);
  const [description, setDescription] = useState(project.description || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle(project.title);
      setTopic(project.topic);
      setDescription(project.description || '');
      setError('');
    }
  }, [open, project]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || !topic.trim()) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);

    // Update project and reset to pending approval
    const { error: updateError } = await supabase
      .from('projects')
      .update({
        title: title.trim(),
        topic: topic.trim(),
        description: description.trim() || null,
        approval_status: 'pending',
        rejection_reason: null,
      })
      .eq('id', project.id);

    if (updateError) {
      toast.error('Failed to update project');
      setError(updateError.message);
      setLoading(false);
      return;
    }

    // Create action log
    await supabase.from('project_phase_actions').insert({
      project_id: project.id,
      actor_id: user!.id,
      action_type: 'project_resubmitted',
      message: `Edited and resubmitted project: "${title}"`,
    });

    // Notify advisor
    await supabase.from('notifications').insert({
      user_id: project.advisor_id,
      type: 'booking_created' as any,
      title: 'Project Resubmitted',
      body: `Student edited and resubmitted project "${title}" for approval`,
      link: `/advisor/projects`,
    });

    toast.success('Project resubmitted successfully ✅');
    setLoading(false);
    onOpenChange(false);
    onUpdate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl">Edit and Resubmit Project</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="title">Project Title *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Online Store Management System"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="topic">Topic *</Label>
            <Input
              id="topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., E-commerce Management System"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief project description..."
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="bg-primary-600 hover:bg-primary-500">
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
              Resubmit for Approval
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
