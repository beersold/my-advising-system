-- Drop the existing restrictive INSERT policy that requires phase_number > 5
DROP POLICY IF EXISTS "Advisors can add extra phases" ON public.project_phases;

-- Create new INSERT policy for advisors - only check project ownership
CREATE POLICY "Advisors can insert project phases"
ON public.project_phases
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.projects
    WHERE projects.id = project_phases.project_id
    AND projects.advisor_id = auth.uid()
  )
);

-- Add admin full access policy for project_phases
CREATE POLICY "Admins can manage all project phases"
ON public.project_phases
FOR ALL
USING (is_admin(auth.uid()))
WITH CHECK (is_admin(auth.uid()));