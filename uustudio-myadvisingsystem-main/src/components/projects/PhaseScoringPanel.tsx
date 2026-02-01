import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { ProjectPhase } from '@/lib/projectTypes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Save, Loader2, Award } from 'lucide-react';
import { toast } from 'sonner';

interface PhaseScoringPanelProps {
  phase: ProjectPhase;
  projectId: string;
  isAdvisor: boolean;
  onUpdate: () => void;
}

export function PhaseScoringPanel({ phase, projectId, isAdvisor, onUpdate }: PhaseScoringPanelProps) {
  const { user } = useAuth();
  const [projectScore, setProjectScore] = useState<string>(phase.project_score?.toString() ?? '');
  const [reportScore, setReportScore] = useState<string>(phase.report_score?.toString() ?? '');
  const [saving, setSaving] = useState(false);

  // Update local state when phase changes
  useEffect(() => {
    setProjectScore(phase.project_score?.toString() ?? '');
    setReportScore(phase.report_score?.toString() ?? '');
  }, [phase.id, phase.project_score, phase.report_score]);

  const validateScore = (value: string): number | null => {
    if (value === '') return null;
    const num = parseInt(value, 10);
    if (isNaN(num) || num < 0 || num > 100) return null;
    return num;
  };

  const handleSaveScores = async () => {
    const projectScoreNum = projectScore === '' ? null : validateScore(projectScore);
    const reportScoreNum = reportScore === '' ? null : validateScore(reportScore);

    if (projectScore !== '' && projectScoreNum === null) {
      toast.error('คะแนนโครงงานต้องเป็น 0-100');
      return;
    }
    if (reportScore !== '' && reportScoreNum === null) {
      toast.error('คะแนนรายงานต้องเป็น 0-100');
      return;
    }

    setSaving(true);

    const { error } = await supabase
      .from('project_phases')
      .update({
        project_score: projectScoreNum,
        report_score: reportScoreNum,
      })
      .eq('id', phase.id);

    if (error) {
      toast.error('บันทึกคะแนนไม่สำเร็จ');
      setSaving(false);
      return;
    }

    // Log action
    await supabase.from('project_phase_actions').insert({
      project_id: projectId,
      phase_id: phase.id,
      actor_id: user!.id,
      action_type: 'score_updated',
      message: `บันทึกคะแนน ${phase.phase_title} - โครงงาน: ${projectScoreNum ?? '-'}, รายงาน: ${reportScoreNum ?? '-'}`,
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
        type: 'phase_approved' as any,
        title: 'อาจารย์บันทึกคะแนนแล้ว',
        body: `${phase.phase_title} ของโครงงาน "${project.title}" ได้รับคะแนน`,
        link: `/student/projects`,
      });
    }

    toast.success('บันทึกคะแนนสำเร็จ ✅');
    setSaving(false);
    onUpdate();
  };

  // Student view - read only
  if (!isAdvisor) {
    if (phase.project_score === null && phase.report_score === null) {
      return null; // Don't show if no scores yet
    }

    return (
      <Card className="border-primary-200 bg-primary-50/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2 text-primary-700">
            <Award className="h-4 w-4" />
            คะแนน
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-gray-600">คะแนนโครงงาน</Label>
              <p className="text-2xl font-bold text-primary-700">
                {phase.project_score ?? '-'}
                <span className="text-sm font-normal text-gray-500">/100</span>
              </p>
            </div>
            <div>
              <Label className="text-xs text-gray-600">คะแนนรายงาน</Label>
              <p className="text-2xl font-bold text-primary-700">
                {phase.report_score ?? '-'}
                <span className="text-sm font-normal text-gray-500">/100</span>
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Advisor view - editable
  return (
    <Card className="border-primary-200">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Award className="h-4 w-4 text-primary-600" />
          ให้คะแนน
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label htmlFor="project-score" className="text-xs">คะแนนโครงงาน (0-100)</Label>
            <Input
              id="project-score"
              type="number"
              min="0"
              max="100"
              value={projectScore}
              onChange={(e) => setProjectScore(e.target.value)}
              placeholder="0-100"
              className="h-9"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="report-score" className="text-xs">คะแนนรายงาน (0-100)</Label>
            <Input
              id="report-score"
              type="number"
              min="0"
              max="100"
              value={reportScore}
              onChange={(e) => setReportScore(e.target.value)}
              placeholder="0-100"
              className="h-9"
            />
          </div>
        </div>
        <Button 
          onClick={handleSaveScores} 
          disabled={saving}
          size="sm"
          className="w-full"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
          บันทึกคะแนน
        </Button>
      </CardContent>
    </Card>
  );
}
