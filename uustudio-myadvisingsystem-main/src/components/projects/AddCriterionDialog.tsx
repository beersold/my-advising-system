import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface AddCriterionDialogProps {
  phaseId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentMaxSortOrder: number;
  onSave: () => void;
}

export function AddCriterionDialog({
  phaseId,
  open,
  onOpenChange,
  currentMaxSortOrder,
  onSave,
}: AddCriterionDialogProps) {
  const { user } = useAuth();
  const [nameTh, setNameTh] = useState('');
  const [description, setDescription] = useState('');
  const [minScore, setMinScore] = useState('0');
  const [maxScore, setMaxScore] = useState('10');
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setNameTh('');
    setDescription('');
    setMinScore('0');
    setMaxScore('10');
  };

  const handleSave = async () => {
    const min = parseInt(minScore, 10);
    const max = parseInt(maxScore, 10);

    if (isNaN(min) || isNaN(max)) {
      toast.error('Please enter a valid number for score');
      return;
    }

    if (min < 0 || max < 0) {
      toast.error('Score cannot be negative');
      return;
    }

    if (min > max) {
      toast.error('Minimum score must be less than maximum');
      return;
    }

    if (max > 1000) {
      toast.error('Maximum score should not exceed 1000');
      return;
    }

    if (!nameTh.trim()) {
      toast.error('Please enter a criterion name');
      return;
    }

    setSaving(true);

    // Insert new criterion
    const { data: newCriterion, error: criterionError } = await supabase
      .from('phase_scoring_criteria')
      .insert({
        phase_id: phaseId,
        template_id: null,
        name_th: nameTh.trim(),
        description: description.trim() || null,
        min_score: min,
        max_score: max,
        sort_order: currentMaxSortOrder + 1,
        is_default: false,
      })
      .select()
      .single();

    if (criterionError) {
      toast.error('Failed to add criterion: ' + criterionError.message);
      setSaving(false);
      return;
    }

    // Create initial score
    await supabase.from('phase_scores').insert({
      phase_id: phaseId,
      criterion_id: newCriterion.id,
      score: 0,
      updated_by: user!.id,
    });

    toast.success('Criterion added ✅');
    setSaving(false);
    resetForm();
    onSave();
  };

  return (
    <Dialog open={open} onOpenChange={(open) => { onOpenChange(open); if (!open) resetForm(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Scoring Criterion</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name-th">Criterion Name *</Label>
            <Input
              id="name-th"
              value={nameTh}
              onChange={(e) => setNameTh(e.target.value)}
              placeholder="e.g., Creativity"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Additional description (optional)..."
              rows={2}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="min-score">Minimum Score</Label>
              <Input
                id="min-score"
                type="number"
                min={0}
                max={1000}
                value={minScore}
                onChange={(e) => setMinScore(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="max-score">Maximum Score</Label>
              <Input
                id="max-score"
                type="number"
                min={0}
                max={1000}
                value={maxScore}
                onChange={(e) => setMaxScore(e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            Add Criterion
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
