
-- Create scoring criteria templates table (system defaults)
CREATE TABLE public.scoring_criteria_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  name_th TEXT NOT NULL,
  name_en TEXT,
  description TEXT,
  default_min INT NOT NULL DEFAULT 0,
  default_max INT NOT NULL DEFAULT 10,
  sort_order INT NOT NULL DEFAULT 0,
  is_system_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create phase scoring criteria table (per-phase criterion instances)
CREATE TABLE public.phase_scoring_criteria (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phase_id UUID NOT NULL REFERENCES public.project_phases(id) ON DELETE CASCADE,
  template_id UUID REFERENCES public.scoring_criteria_templates(id) ON DELETE SET NULL,
  name_th TEXT NOT NULL,
  description TEXT,
  min_score INT NOT NULL DEFAULT 0,
  max_score INT NOT NULL DEFAULT 10,
  sort_order INT NOT NULL DEFAULT 0,
  is_default BOOLEAN NOT NULL DEFAULT false,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create phase scores table (actual scores per criterion)
CREATE TABLE public.phase_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phase_id UUID NOT NULL REFERENCES public.project_phases(id) ON DELETE CASCADE,
  criterion_id UUID NOT NULL REFERENCES public.phase_scoring_criteria(id) ON DELETE CASCADE,
  score INT NOT NULL DEFAULT 0,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(phase_id, criterion_id)
);

-- Enable RLS
ALTER TABLE public.scoring_criteria_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.phase_scoring_criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.phase_scores ENABLE ROW LEVEL SECURITY;

-- RLS for scoring_criteria_templates
CREATE POLICY "Anyone can view system templates"
  ON public.scoring_criteria_templates FOR SELECT
  USING (is_system_default = true OR created_by = auth.uid() OR is_admin(auth.uid()));

CREATE POLICY "Admin can manage templates"
  ON public.scoring_criteria_templates FOR ALL
  USING (is_admin(auth.uid()));

-- RLS for phase_scoring_criteria
CREATE POLICY "Participants can view phase criteria"
  ON public.phase_scoring_criteria FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.project_phases pp
      JOIN public.projects p ON p.id = pp.project_id
      WHERE pp.id = phase_scoring_criteria.phase_id
      AND (p.student_id = auth.uid() OR p.advisor_id = auth.uid())
    )
    OR is_admin(auth.uid())
  );

CREATE POLICY "Advisors can insert phase criteria"
  ON public.phase_scoring_criteria FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.project_phases pp
      JOIN public.projects p ON p.id = pp.project_id
      WHERE pp.id = phase_scoring_criteria.phase_id
      AND p.advisor_id = auth.uid()
    )
    OR is_admin(auth.uid())
  );

CREATE POLICY "Advisors can update phase criteria"
  ON public.phase_scoring_criteria FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.project_phases pp
      JOIN public.projects p ON p.id = pp.project_id
      WHERE pp.id = phase_scoring_criteria.phase_id
      AND p.advisor_id = auth.uid()
    )
    OR is_admin(auth.uid())
  );

-- RLS for phase_scores
CREATE POLICY "Participants can view phase scores"
  ON public.phase_scores FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.project_phases pp
      JOIN public.projects p ON p.id = pp.project_id
      WHERE pp.id = phase_scores.phase_id
      AND (p.student_id = auth.uid() OR p.advisor_id = auth.uid())
    )
    OR is_admin(auth.uid())
  );

CREATE POLICY "Advisors can insert phase scores"
  ON public.phase_scores FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.project_phases pp
      JOIN public.projects p ON p.id = pp.project_id
      WHERE pp.id = phase_scores.phase_id
      AND p.advisor_id = auth.uid()
    )
    OR is_admin(auth.uid())
  );

CREATE POLICY "Advisors can update phase scores"
  ON public.phase_scores FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.project_phases pp
      JOIN public.projects p ON p.id = pp.project_id
      WHERE pp.id = phase_scores.phase_id
      AND p.advisor_id = auth.uid()
    )
    OR is_admin(auth.uid())
  );

-- Insert 5 system default criteria templates
INSERT INTO public.scoring_criteria_templates (name_th, name_en, description, default_min, default_max, sort_order, is_system_default)
VALUES
  ('ความครบถ้วน', 'Completeness', 'ความครบถ้วนของเนื้อหาและข้อมูลที่นำเสนอ', 0, 20, 1, true),
  ('การออกแบบ', 'UI/UX Design', 'คุณภาพการออกแบบ UI/UX และความสวยงาม', 0, 20, 2, true),
  ('ฟังก์ชันการทำงาน', 'Functionality', 'ความถูกต้องและประสิทธิภาพของฟังก์ชัน', 0, 20, 3, true),
  ('เอกสารประกอบ', 'Documentation', 'คุณภาพและความครบถ้วนของเอกสาร', 0, 10, 4, true),
  ('การนำเสนอ', 'Presentation', 'ทักษะการนำเสนอและการสื่อสาร', 0, 30, 5, true);
