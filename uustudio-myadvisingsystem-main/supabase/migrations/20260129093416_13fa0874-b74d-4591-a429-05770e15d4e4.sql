-- Drop the existing restrictive policy that only allows deleting non-default phases
DROP POLICY IF EXISTS "Advisors can delete non-default phases" ON public.project_phases;

-- Create new policy allowing advisors to delete ANY phase for their projects
CREATE POLICY "Advisors can delete project phases"
ON public.project_phases
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM projects
    WHERE projects.id = project_phases.project_id
    AND projects.advisor_id = auth.uid()
  )
);