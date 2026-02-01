-- Add scoring columns to project_phases
ALTER TABLE public.project_phases 
ADD COLUMN IF NOT EXISTS project_score integer CHECK (project_score >= 0 AND project_score <= 100),
ADD COLUMN IF NOT EXISTS report_score integer CHECK (report_score >= 0 AND report_score <= 100),
ADD COLUMN IF NOT EXISTS is_default boolean NOT NULL DEFAULT true;

-- Update existing phases 1-5 as default
UPDATE public.project_phases SET is_default = true WHERE phase_number <= 5;

-- Allow INSERT on project_phases for advisors to add extra phases
CREATE POLICY "Advisors can add extra phases"
ON public.project_phases
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM projects 
    WHERE projects.id = project_phases.project_id 
    AND projects.advisor_id = auth.uid()
  )
  AND phase_number > 5
);

-- Allow DELETE on project_phases for advisors (only non-default phases)
CREATE POLICY "Advisors can delete non-default phases"
ON public.project_phases
FOR DELETE
USING (
  is_default = false
  AND EXISTS (
    SELECT 1 FROM projects 
    WHERE projects.id = project_phases.project_id 
    AND projects.advisor_id = auth.uid()
  )
);