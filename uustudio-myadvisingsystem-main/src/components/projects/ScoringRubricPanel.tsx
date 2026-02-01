import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { ProjectPhase } from '@/lib/projectTypes';
import { CriterionWithScore, DEFAULT_CRITERIA } from '@/lib/scoringTypes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Save, Loader2, Award, Plus, Settings, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { EditCriterionDialog } from './EditCriterionDialog';
import { AddCriterionDialog } from './AddCriterionDialog';

interface ScoringRubricPanelProps {
  phase: ProjectPhase;
  projectId: string;
  isAdvisor: boolean;
  onUpdate: () => void;
}

export function ScoringRubricPanel({ phase, projectId, isAdvisor, onUpdate }: ScoringRubricPanelProps) {
  const { user } = useAuth();
  const [criteria, setCriteria] = useState<CriterionWithScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [editingCriterion, setEditingCriterion] = useState<CriterionWithScore | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);

  const fetchCriteria = useCallback(async () => {
    setLoading(true);

    // Check if phase has criteria seeded
    const { data: existingCriteria } = await supabase
      .from('phase_scoring_criteria')
      .select('*')
      .eq('phase_id', phase.id)
      .eq('is_deleted', false)
      .order('sort_order');

    let criteriaData = existingCriteria || [];

    // If no criteria exist and user is advisor, seed defaults
    if (criteriaData.length === 0 && isAdvisor) {
      const { data: templates } = await supabase
        .from('scoring_criteria_templates')
        .select('*')
        .eq('is_system_default', true)
        .order('sort_order');

      if (templates && templates.length > 0) {
        const newCriteria = templates.map((t, idx) => ({
          phase_id: phase.id,
          template_id: t.id,
          name_th: t.name_th,
          description: t.description,
          min_score: t.default_min,
          max_score: t.default_max,
          sort_order: idx + 1,
          is_default: true,
        }));

        const { data: insertedCriteria, error } = await supabase
          .from('phase_scoring_criteria')
          .insert(newCriteria)
          .select();

        if (error) {
          console.error('Error seeding criteria:', error);
          toast.error('Failed to create scoring criteria');
          setLoading(false);
          return;
        }

        criteriaData = insertedCriteria || [];

        // Create initial scores for each criterion
        if (criteriaData.length > 0) {
          const initialScores = criteriaData.map((c: any) => ({
            phase_id: phase.id,
            criterion_id: c.id,
            score: 0,
            updated_by: user!.id,
          }));

          await supabase.from('phase_scores').insert(initialScores);
        }
      } else {
        // Fallback: use DEFAULT_CRITERIA from code
        const newCriteria = DEFAULT_CRITERIA.map((c, idx) => ({
          phase_id: phase.id,
          template_id: null,
          name_th: c.name_th,
          description: c.description,
          min_score: c.min,
          max_score: c.max,
          sort_order: idx + 1,
          is_default: true,
        }));

        const { data: insertedCriteria, error } = await supabase
          .from('phase_scoring_criteria')
          .insert(newCriteria)
          .select();

        if (error) {
          console.error('Error seeding criteria:', error);
          setLoading(false);
          return;
        }

        criteriaData = insertedCriteria || [];

        if (criteriaData.length > 0) {
          const initialScores = criteriaData.map((c: any) => ({
            phase_id: phase.id,
            criterion_id: c.id,
            score: 0,
            updated_by: user!.id,
          }));

          await supabase.from('phase_scores').insert(initialScores);
        }
      }
    }

    // Fetch scores for criteria
    const { data: scores } = await supabase
      .from('phase_scores')
      .select('*')
      .eq('phase_id', phase.id);

    const scoresMap = new Map((scores || []).map((s: any) => [s.criterion_id, s]));

    const criteriaWithScores: CriterionWithScore[] = criteriaData.map((c: any) => {
      const scoreRecord = scoresMap.get(c.id);
      return {
        ...c,
        score: scoreRecord?.score ?? 0,
        score_id: scoreRecord?.id ?? null,
      };
    });

    setCriteria(criteriaWithScores);
    setLoading(false);
    setHasChanges(false);
  }, [phase.id, isAdvisor, user]);

  useEffect(() => {
    fetchCriteria();
  }, [fetchCriteria]);

  const handleScoreChange = (criterionId: string, newScore: number) => {
    setCriteria((prev) =>
      prev.map((c) => (c.id === criterionId ? { ...c, score: newScore } : c))
    );
    setHasChanges(true);
  };

  const handleSaveScores = async () => {
    setSaving(true);

    try {
      for (const criterion of criteria) {
        if (criterion.score_id) {
          // Update existing score
          await supabase
            .from('phase_scores')
            .update({
              score: criterion.score,
              updated_by: user!.id,
              updated_at: new Date().toISOString(),
            })
            .eq('id', criterion.score_id);
        } else {
          // Insert new score
          await supabase.from('phase_scores').insert({
            phase_id: phase.id,
            criterion_id: criterion.id,
            score: criterion.score,
            updated_by: user!.id,
          });
        }
      }

      // Calculate totals
      const totalScore = criteria.reduce((sum, c) => sum + c.score, 0);
      const totalMax = criteria.reduce((sum, c) => sum + c.max_score, 0);

      // Log action
      await supabase.from('project_phase_actions').insert({
        project_id: projectId,
        phase_id: phase.id,
        actor_id: user!.id,
        action_type: 'score_updated',
        message: `Saved score for ${phase.phase_title} - ${totalScore}/${totalMax}`,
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
          title: 'Advisor recorded score',
          body: `${phase.phase_title} of project "${project.title}" received score ${totalScore}/${totalMax}`,
          link: `/student/projects`,
        });
      }

      toast.success('Score saved successfully ✅');
      setHasChanges(false);
      fetchCriteria();
      onUpdate();
    } catch (error) {
      console.error('Error saving scores:', error);
      toast.error('Failed to save score');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCriterion = async (criterion: CriterionWithScore) => {
    const { error } = await supabase
      .from('phase_scoring_criteria')
      .update({ is_deleted: true })
      .eq('id', criterion.id);

    if (error) {
      toast.error('Failed to delete criterion: ' + error.message);
      return;
    }

    toast.success('Criterion deleted');
    fetchCriteria();
  };

  const totalScore = criteria.reduce((sum, c) => sum + c.score, 0);
  const totalMax = criteria.reduce((sum, c) => sum + c.max_score, 0);

  // Student view - read only
  if (!isAdvisor) {
    if (criteria.length === 0 || criteria.every((c) => c.score === 0)) {
      return null;
    }

    return (
      <Card className="border-primary-200 bg-primary-50/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2 text-primary-700">
            <Award className="h-4 w-4" />
            Scoring Rubric
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {criteria.map((criterion) => (
            <div key={criterion.id} className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-700">{criterion.name_th}</p>
                {criterion.description && (
                  <p className="text-xs text-gray-500">{criterion.description}</p>
                )}
              </div>
              <div className="text-right">
                <span className="text-lg font-bold text-primary-700">{criterion.score}</span>
                <span className="text-sm text-gray-500">/{criterion.max_score}</span>
              </div>
            </div>
          ))}
          <div className="pt-3 border-t border-primary-200">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gray-700">Total Score</span>
              <div>
                <span className="text-2xl font-bold text-primary-700">{totalScore}</span>
                <span className="text-lg text-gray-500">/{totalMax}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Advisor view - editable
  if (loading) {
    return (
      <Card className="border-primary-200">
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary-600" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-primary-200">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <Award className="h-4 w-4 text-primary-600" />
              Scoring Rubric
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAddDialog(true)}
              className="text-xs"
            >
              <Plus className="h-3 w-3 mr-1" />
              Add Criterion
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {criteria.map((criterion) => (
            <div key={criterion.id} className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-gray-700">{criterion.name_th}</p>
                    <button
                      onClick={() => setEditingCriterion(criterion)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <Settings className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => handleDeleteCriterion(criterion)}
                      className="text-red-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                  {criterion.description && (
                    <p className="text-xs text-gray-500 truncate">{criterion.description}</p>
                  )}
                </div>
                <div className="flex-shrink-0 w-20 text-right">
                  <span className="text-lg font-bold text-primary-700">{criterion.score}</span>
                  <span className="text-sm text-gray-500">/{criterion.max_score}</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400 w-6">{criterion.min_score}</span>
                <Slider
                  value={[criterion.score]}
                  onValueChange={([value]) => handleScoreChange(criterion.id, value)}
                  min={criterion.min_score}
                  max={criterion.max_score}
                  step={1}
                  className="flex-1"
                />
                <span className="text-xs text-gray-400 w-6 text-right">{criterion.max_score}</span>
              </div>
            </div>
          ))}

          {/* Total Score Summary */}
          <div className="pt-4 border-t">
            <div className="flex items-center justify-between bg-primary-50 rounded-lg p-3">
              <span className="font-semibold text-gray-700">Total Score</span>
              <div>
                <span className="text-2xl font-bold text-primary-700">{totalScore}</span>
                <span className="text-lg text-gray-500">/{totalMax}</span>
              </div>
            </div>
          </div>

          <Button
            onClick={handleSaveScores}
            disabled={saving || !hasChanges}
            className="w-full"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Score
          </Button>
        </CardContent>
      </Card>

      {/* Edit Criterion Dialog */}
      {editingCriterion && (
        <EditCriterionDialog
          criterion={editingCriterion}
          open={!!editingCriterion}
          onOpenChange={(open) => !open && setEditingCriterion(null)}
          onSave={() => {
            setEditingCriterion(null);
            fetchCriteria();
          }}
        />
      )}

      {/* Add Criterion Dialog */}
      <AddCriterionDialog
        phaseId={phase.id}
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        currentMaxSortOrder={Math.max(...criteria.map((c) => c.sort_order), 0)}
        onSave={() => {
          setShowAddDialog(false);
          fetchCriteria();
        }}
      />
    </>
  );
}
