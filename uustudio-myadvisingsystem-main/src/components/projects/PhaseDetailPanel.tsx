import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { ProjectPhase, ProjectFile, ProjectPhaseAction, PhaseStatus } from '@/lib/projectTypes';
import { PhaseStatusBadge } from './ProjectStatusBadge';
import { ScoringRubricPanel } from './ScoringRubricPanel';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { format } from 'date-fns';
import { Upload, Download, FileText, Send, Check, X, Loader2, RefreshCw, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

interface PhaseDetailPanelProps {
  phase: ProjectPhase;
  projectId: string;
  isAdvisor: boolean;
  isProjectApproved: boolean;
  onUpdate: () => void;
}

export function PhaseDetailPanel({ phase, projectId, isAdvisor, isProjectApproved, onUpdate }: PhaseDetailPanelProps) {
  const { user } = useAuth();
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [actions, setActions] = useState<ProjectPhaseAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [note, setNote] = useState('');
  const [activeTab, setActiveTab] = useState('project_doc');

  const fetchData = async () => {
    setLoading(true);
    
    // Fetch files for this phase
    const { data: filesData } = await supabase
      .from('project_files')
      .select(`
        *,
        uploader:profiles!project_files_uploader_id_fkey(id, full_name)
      `)
      .eq('phase_id', phase.id)
      .order('created_at', { ascending: false });

    setFiles((filesData || []) as unknown as ProjectFile[]);

    // Fetch actions for this phase
    const { data: actionsData } = await supabase
      .from('project_phase_actions')
      .select(`
        *,
        actor:profiles!project_phase_actions_actor_id_fkey(id, full_name)
      `)
      .eq('phase_id', phase.id)
      .order('created_at', { ascending: false })
      .limit(20);

    setActions((actionsData || []) as unknown as ProjectPhaseAction[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [phase.id]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, fileType: 'project_doc' | 'supporting_doc' | 'feedback_file') => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      toast.error('File must be under 50MB');
      return;
    }

    setUploading(true);

    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
    const storagePath = `projects/${projectId}/phase-${phase.phase_number}/${fileName}`;

    // Upload to storage
    const { error: uploadError } = await supabase.storage
      .from('project-uploads')
      .upload(storagePath, file);

    if (uploadError) {
      toast.error('Failed to upload file: ' + uploadError.message);
      setUploading(false);
      return;
    }

    // Create file record
    const { error: fileError } = await supabase.from('project_files').insert({
      project_id: projectId,
      phase_id: phase.id,
      uploader_id: user!.id,
      file_type: fileType,
      storage_path: storagePath,
      original_name: file.name,
      mime_type: file.type,
      size_bytes: file.size,
      note: note.trim() || null,
    });

    if (fileError) {
      toast.error('Failed to save file record');
      setUploading(false);
      return;
    }

    // Create action log
    await supabase.from('project_phase_actions').insert({
      project_id: projectId,
      phase_id: phase.id,
      actor_id: user!.id,
      action_type: 'submitted_file',
      message: `Uploaded file "${file.name}"${note.trim() ? `: ${note.trim()}` : ''}`,
    });

    // Update phase status if student is submitting
    if (!isAdvisor) {
      await supabase
        .from('project_phases')
        .update({ 
          status: 'submitted' as any,
          student_note: note.trim() || phase.student_note,
          last_submission_at: new Date().toISOString(),
        })
        .eq('id', phase.id);

      // Notify advisor about new submission
      const { data: project } = await supabase
        .from('projects')
        .select('advisor_id, title')
        .eq('id', projectId)
        .single();

      if (project) {
        await supabase.from('notifications').insert({
          user_id: project.advisor_id,
          type: 'booking_created' as any, // reuse type
          title: 'Student submitted new file',
          body: `Student submitted a new file in ${phase.phase_title} of project "${project.title}"`,
          link: `/advisor/projects`,
        });
      }
    }

    toast.success('Submitted successfully ✅');
    setNote('');
    e.target.value = ''; // Reset file input
    fetchData();
    onUpdate();
    setUploading(false);
  };

  const handleDownload = async (file: ProjectFile) => {
    const { data, error } = await supabase.storage
      .from('project-uploads')
      .download(file.storage_path);

    if (error) {
      toast.error('Failed to download file');
      return;
    }

    const url = URL.createObjectURL(data);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.original_name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleStatusChange = async (newStatus: PhaseStatus) => {
    const { error } = await supabase
      .from('project_phases')
      .update({ 
        status: newStatus as any,
        advisor_note: note.trim() || phase.advisor_note,
      })
      .eq('id', phase.id);

    if (error) {
      toast.error('Failed to update status');
      return;
    }

    // Create action log
    await supabase.from('project_phase_actions').insert({
      project_id: projectId,
      phase_id: phase.id,
      actor_id: user!.id,
      action_type: newStatus,
      message: newStatus === 'approved' 
        ? `Approved ${phase.phase_title}` 
        : `Requested revision for ${phase.phase_title}${note.trim() ? `: ${note.trim()}` : ''}`,
    });

    // Notify student
    const { data: project } = await supabase
      .from('projects')
      .select('student_id, title')
      .eq('id', projectId)
      .single();

    if (project) {
      await supabase.from('notifications').insert({
        user_id: project.student_id,
        type: newStatus === 'approved' ? 'phase_approved' as any : 'phase_needs_revision' as any,
        title: newStatus === 'approved' ? 'Chapter Approved ✅' : 'Revision Required',
        body: newStatus === 'approved'
          ? `${phase.phase_title} of project "${project.title}" has been approved`
          : `${phase.phase_title} of project "${project.title}" needs revision${note.trim() ? `: ${note.trim()}` : ''}`,
        link: `/student/projects`,
      });
    }

    toast.success('Saved successfully ✅');
    setNote('');
    fetchData();
    onUpdate();
  };

  const projectFiles = files.filter(f => f.file_type === 'project_doc');
  const docFiles = files.filter(f => f.file_type === 'supporting_doc');
  const feedbackFiles = files.filter(f => f.file_type === 'feedback_file');

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{phase.phase_title}</h3>
          <div className="flex items-center gap-2 mt-1">
            <PhaseStatusBadge status={phase.status} />
            {phase.last_submission_at && (
              <span className="text-xs text-gray-500">
                Last submitted: {format(new Date(phase.last_submission_at), 'd MMM yyyy HH:mm')}
              </span>
            )}
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={fetchData} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </Button>
      </div>

      {/* Scoring Rubric Panel */}
      <div className="mb-4">
        <ScoringRubricPanel
          phase={phase}
          projectId={projectId}
          isAdvisor={isAdvisor}
          onUpdate={onUpdate}
        />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <TabsList className="grid w-full grid-cols-2 mb-4">
          <TabsTrigger value="project_doc">Project ({projectFiles.length})</TabsTrigger>
          <TabsTrigger value="supporting_doc">Documents ({docFiles.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="project_doc" className="flex-1 flex flex-col">
          <FileSection
            files={projectFiles}
            feedbackFiles={feedbackFiles}
            onDownload={handleDownload}
            formatFileSize={formatFileSize}
          />
        </TabsContent>

        <TabsContent value="supporting_doc" className="flex-1 flex flex-col">
          <FileSection
            files={docFiles}
            feedbackFiles={[]}
            onDownload={handleDownload}
            formatFileSize={formatFileSize}
          />
        </TabsContent>
      </Tabs>

      {/* Upload / Action area */}
      <div className="mt-4 pt-4 border-t space-y-3">
        {/* Student restriction banner */}
        {!isAdvisor && !isProjectApproved && (
          <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-amber-700">
              Please wait for advisor approval before submitting files
            </p>
          </div>
        )}

        <Textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Enter notes or comments here..."
          rows={2}
          className="resize-none"
          disabled={!isAdvisor && !isProjectApproved}
        />

        <div className="flex flex-wrap gap-2">
          {/* Student upload buttons - only enabled when project is approved */}
          {!isAdvisor && (
            <>
              <label className={isProjectApproved ? "cursor-pointer" : "cursor-not-allowed"}>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e, activeTab === 'project_doc' ? 'project_doc' : 'supporting_doc')}
                  disabled={uploading || !isProjectApproved}
                />
                <Button type="button" variant="outline" disabled={uploading || !isProjectApproved} asChild>
                  <span>
                    {uploading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                    Upload File
                  </span>
                </Button>
              </label>
            </>
          )}

          {/* Advisor buttons */}
          {isAdvisor && (
            <>
              <Button
                onClick={() => handleStatusChange('approved')}
                className="bg-green-600 hover:bg-green-500 text-white"
                disabled={uploading}
              >
                <Check className="h-4 w-4 mr-2" />
                Approve
              </Button>
              <Button
                onClick={() => handleStatusChange('needs_revision')}
                variant="destructive"
                disabled={uploading}
              >
                <X className="h-4 w-4 mr-2" />
                Needs Revision
              </Button>
              <label className="cursor-pointer">
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e, 'feedback_file')}
                  disabled={uploading}
                />
                <Button type="button" variant="outline" disabled={uploading} asChild>
                  <span>
                    {uploading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
                    Send Feedback File
                  </span>
                </Button>
              </label>
            </>
          )}
        </div>
      </div>

      {/* Action history */}
      {actions.length > 0 && (
        <div className="mt-4 pt-4 border-t">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Action History</h4>
          <div className="space-y-2 max-h-32 overflow-y-auto">
            {actions.map((action) => (
              <div key={action.id} className="text-xs text-gray-600 flex gap-2">
                <span className="text-gray-400">
                  {format(new Date(action.created_at), 'd MMM HH:mm')}
                </span>
                <span className="font-medium">{(action.actor as any)?.full_name}:</span>
                <span>{action.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function FileSection({ 
  files, 
  feedbackFiles, 
  onDownload, 
  formatFileSize 
}: { 
  files: ProjectFile[]; 
  feedbackFiles: ProjectFile[];
  onDownload: (file: ProjectFile) => void;
  formatFileSize: (bytes: number) => string;
}) {
  return (
    <div className="flex-1 overflow-y-auto space-y-2">
      {files.length === 0 && feedbackFiles.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <FileText className="h-12 w-12 mx-auto text-gray-300 mb-2" />
          <p>No files yet</p>
        </div>
      ) : (
        <>
          {files.map((file) => (
            <div key={file.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="h-5 w-5 text-primary-600 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{file.original_name}</p>
                  <p className="text-xs text-gray-500">
                    {formatFileSize(file.size_bytes)} • {format(new Date(file.created_at), 'd MMM yyyy')}
                  </p>
                  {file.note && <p className="text-xs text-gray-600 mt-1">{file.note}</p>}
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => onDownload(file)}>
                <Download className="h-4 w-4" />
              </Button>
            </div>
          ))}
          
          {feedbackFiles.length > 0 && (
            <>
              <div className="text-xs font-medium text-gray-500 mt-4 mb-2">Feedback Files from Advisor</div>
              {feedbackFiles.map((file) => (
                <div key={file.id} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="h-5 w-5 text-blue-600 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{file.original_name}</p>
                      <p className="text-xs text-gray-500">
                        {formatFileSize(file.size_bytes)} • {format(new Date(file.created_at), 'd MMM yyyy')}
                      </p>
                      {file.note && <p className="text-xs text-gray-600 mt-1">{file.note}</p>}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => onDownload(file)}>
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </>
          )}
        </>
      )}
    </div>
  );
}
