-- Create project status enum
CREATE TYPE public.project_status AS ENUM ('pending', 'in_review', 'needs_revision', 'approved', 'completed');

-- Create phase status enum
CREATE TYPE public.phase_status AS ENUM ('pending', 'submitted', 'approved', 'needs_revision');

-- Create file type enum
CREATE TYPE public.project_file_type AS ENUM ('project_doc', 'supporting_doc', 'feedback_file');

-- Create projects table
CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  advisor_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  topic TEXT NOT NULL,
  description TEXT,
  status project_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create project_phases table
CREATE TABLE public.project_phases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  phase_number INT NOT NULL CHECK (phase_number >= 1 AND phase_number <= 5),
  phase_title TEXT NOT NULL,
  status phase_status NOT NULL DEFAULT 'pending',
  student_note TEXT,
  advisor_note TEXT,
  last_submission_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(project_id, phase_number)
);

-- Create project_files table
CREATE TABLE public.project_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  phase_id UUID REFERENCES public.project_phases(id) ON DELETE CASCADE NOT NULL,
  uploader_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  file_type project_file_type NOT NULL,
  storage_path TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create project_phase_actions table (history/log)
CREATE TABLE public.project_phase_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  phase_id UUID REFERENCES public.project_phases(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  action_type TEXT NOT NULL,
  message TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Helper function to check if user is project participant
CREATE OR REPLACE FUNCTION public.is_project_participant(_user_id UUID, _project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.projects 
    WHERE id = _project_id 
    AND (student_id = _user_id OR advisor_id = _user_id)
  )
$$;

-- Trigger for updated_at on projects
CREATE TRIGGER update_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger for updated_at on project_phases
CREATE TRIGGER update_project_phases_updated_at
  BEFORE UPDATE ON public.project_phases
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable RLS on all new tables
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_phases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_phase_actions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for projects
CREATE POLICY "Students can view own projects" ON public.projects
  FOR SELECT USING (student_id = auth.uid() OR advisor_id = auth.uid() OR public.is_admin(auth.uid()));

CREATE POLICY "Students can create projects" ON public.projects
  FOR INSERT WITH CHECK (student_id = auth.uid());

CREATE POLICY "Participants can update projects" ON public.projects
  FOR UPDATE USING (student_id = auth.uid() OR advisor_id = auth.uid() OR public.is_admin(auth.uid()));

-- RLS Policies for project_phases
CREATE POLICY "Participants can view phases" ON public.project_phases
  FOR SELECT USING (public.is_project_participant(auth.uid(), project_id) OR public.is_admin(auth.uid()));

CREATE POLICY "Advisors can update phase status" ON public.project_phases
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.projects WHERE id = project_id AND advisor_id = auth.uid())
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "Students can update own phase notes" ON public.project_phases
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.projects WHERE id = project_id AND student_id = auth.uid())
  );

-- RLS Policies for project_files
CREATE POLICY "Participants can view files" ON public.project_files
  FOR SELECT USING (public.is_project_participant(auth.uid(), project_id) OR public.is_admin(auth.uid()));

CREATE POLICY "Students can upload project files" ON public.project_files
  FOR INSERT WITH CHECK (
    uploader_id = auth.uid() AND
    file_type IN ('project_doc', 'supporting_doc') AND
    EXISTS (SELECT 1 FROM public.projects WHERE id = project_id AND student_id = auth.uid())
  );

CREATE POLICY "Advisors can upload feedback files" ON public.project_files
  FOR INSERT WITH CHECK (
    uploader_id = auth.uid() AND
    file_type = 'feedback_file' AND
    EXISTS (SELECT 1 FROM public.projects WHERE id = project_id AND advisor_id = auth.uid())
  );

-- RLS Policies for project_phase_actions
CREATE POLICY "Participants can view actions" ON public.project_phase_actions
  FOR SELECT USING (public.is_project_participant(auth.uid(), project_id) OR public.is_admin(auth.uid()));

CREATE POLICY "Participants can create actions" ON public.project_phase_actions
  FOR INSERT WITH CHECK (
    actor_id = auth.uid() AND
    public.is_project_participant(auth.uid(), project_id)
  );

-- Create storage bucket for project uploads
INSERT INTO storage.buckets (id, name, public) VALUES ('project-uploads', 'project-uploads', false);

-- Storage policies for project-uploads bucket
CREATE POLICY "Participants can view project files" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'project-uploads' AND
    EXISTS (
      SELECT 1 FROM public.project_files pf
      WHERE pf.storage_path = name
      AND public.is_project_participant(auth.uid(), pf.project_id)
    )
  );

CREATE POLICY "Authenticated users can upload to project-uploads" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'project-uploads' AND
    auth.uid() IS NOT NULL
  );

CREATE POLICY "Uploaders can delete own files" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'project-uploads' AND
    auth.uid()::text = (storage.foldername(name))[2]
  );