import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { CriterionWithScore } from '@/lib/scoringTypes';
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

interface EditCriterionDialogProps {
  criterion: CriterionWithScore;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: () => void;
}

export function EditCriterionDialog({
  criterion,
  open,
  onOpenChange,
  onSave,
}: EditCriterionDialogProps) {
  const [nameTh, setNameTh] = useState(criterion.name_th);
  const [description, setDescription] = useState(criterion.description || '');
  const [minScore, setMinScore] = useState(criterion.min_score.toString());
  const [maxScore, setMaxScore] = useState(criterion.max_score.toString());
  const [saving, setSaving] = useState(false);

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

    // If current score > new max, need to clamp it
    let newScore = criterion.score;
    if (criterion.score > max) {
      newScore = max;

      if (criterion.score_id) {
        await supabase
          .from('phase_scores')
          .update({ score: max })
          .eq('id', criterion.score_id);
      }
    }

    const { error } = await supabase
      .from('phase_scoring_criteria')
      .update({
        name_th: nameTh.trim(),
        description: description.trim() || null,
        min_score: min,
        max_score: max,
      })
      .eq('id', criterion.id);

    if (error) {
      toast.error('Failed to save: ' + error.message);
      setSaving(false);
      return;
    }

    toast.success('Saved successfully ✅');
    setSaving(false);
    onSave();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Scoring Criterion</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name-th">Criterion Name</Label>
            <Input
              id="name-th"
              value={nameTh}
              onChange={(e) => setNameTh(e.target.value)}
              placeholder="e.g., Completeness"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Additional description..."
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
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
