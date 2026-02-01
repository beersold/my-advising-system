import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Profile } from '@/lib/types';
import { PHASE_TITLES } from '@/lib/projectTypes';
import { Plus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface CreateProjectDialogProps {
  onProjectCreated: (projectId?: string) => void;
}

export function CreateProjectDialog({ onProjectCreated }: CreateProjectDialogProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [advisors, setAdvisors] = useState<Profile[]>([]);
  const [selectedAdvisor, setSelectedAdvisor] = useState('');
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchAdvisors = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'advisor')
        .eq('is_suspended', false)
        .order('full_name');
      setAdvisors((data || []) as Profile[]);
    };
    if (open) fetchAdvisors();
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedAdvisor || !title.trim() || !topic.trim()) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);

    // Create project
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .insert({
        student_id: user!.id,
        advisor_id: selectedAdvisor,
        title: title.trim(),
        topic: topic.trim(),
        description: description.trim() || null,
        status: 'pending',
      })
      .select()
      .single();

    if (projectError) {
      toast.error('Failed to submit project. Please try again.');
      setError(projectError.message);
      setLoading(false);
      return;
    }

    // Note: Phases are automatically created by database trigger (create_default_project_phases)

    // Create action log
    await supabase.from('project_phase_actions').insert({
      project_id: project.id,
      actor_id: user!.id,
      action_type: 'created_project',
      message: `Created project "${title}"`,
    });

    // Notify advisor
    await supabase.from('notifications').insert({
      user_id: selectedAdvisor,
      type: 'booking_created' as any, // reuse existing type
      title: 'New Project Submission',
      body: `Student submitted a new project: "${title}"`,
      link: `/advisor/projects`,
    });

    toast.success('Project submitted successfully ✅');
    setOpen(false);
    resetForm();
    onProjectCreated(project.id);
    setLoading(false);
  };

  const resetForm = () => {
    setSelectedAdvisor('');
    setTitle('');
    setTopic('');
    setDescription('');
    setError('');
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { setOpen(isOpen); if (!isOpen) resetForm(); }}>
      <DialogTrigger asChild>
        <Button className="bg-primary-600 hover:bg-primary-500 text-white rounded-full shadow-lg">
          <Plus className="h-4 w-4 mr-2" />
          Submit New Project
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl">Create New Project</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label>Select Advisor *</Label>
            <Select value={selectedAdvisor} onValueChange={setSelectedAdvisor}>
              <SelectTrigger>
                <SelectValue placeholder="Select advisor" />
              </SelectTrigger>
              <SelectContent>
                {advisors.map((advisor) => (
                  <SelectItem key={advisor.id} value={advisor.id}>
                    {advisor.advisor_title ? `${advisor.advisor_title} ` : ''}{advisor.full_name} - {advisor.department}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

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
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="bg-primary-600 hover:bg-primary-500">
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Submit Project
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
