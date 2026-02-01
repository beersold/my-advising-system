-- Remove the check constraint that limits phase_number to 1-5
ALTER TABLE public.project_phases DROP CONSTRAINT IF EXISTS project_phases_phase_number_check;