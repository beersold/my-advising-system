-- Create function to auto-create 5 default phases when a project is created
CREATE OR REPLACE FUNCTION public.create_default_project_phases()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Insert 5 default phases for the new project
  INSERT INTO public.project_phases (project_id, phase_number, phase_title, status, is_default)
  VALUES
    (NEW.id, 1, 'บทที่ 1: บทนำ', 'pending', true),
    (NEW.id, 2, 'บทที่ 2: ทฤษฎีที่เกี่ยวข้อง', 'pending', true),
    (NEW.id, 3, 'บทที่ 3: วิธีดำเนินงาน', 'pending', true),
    (NEW.id, 4, 'บทที่ 4: ผลการทดลอง', 'pending', true),
    (NEW.id, 5, 'บทที่ 5: สรุปผล', 'pending', true);
  
  RETURN NEW;
END;
$$;

-- Create trigger to auto-create phases after project insert
DROP TRIGGER IF EXISTS trigger_create_default_phases ON public.projects;
CREATE TRIGGER trigger_create_default_phases
  AFTER INSERT ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.create_default_project_phases();

-- Backfill existing projects that are missing default phases
DO $$
DECLARE
  proj RECORD;
  phase_num INT;
  phase_titles TEXT[] := ARRAY[
    'บทที่ 1: บทนำ',
    'บทที่ 2: ทฤษฎีที่เกี่ยวข้อง',
    'บทที่ 3: วิธีดำเนินงาน',
    'บทที่ 4: ผลการทดลอง',
    'บทที่ 5: สรุปผล'
  ];
BEGIN
  -- Loop through all projects
  FOR proj IN SELECT id FROM public.projects LOOP
    -- Check and insert missing phases 1-5
    FOR phase_num IN 1..5 LOOP
      INSERT INTO public.project_phases (project_id, phase_number, phase_title, status, is_default)
      SELECT proj.id, phase_num, phase_titles[phase_num], 'pending', true
      WHERE NOT EXISTS (
        SELECT 1 FROM public.project_phases 
        WHERE project_id = proj.id AND phase_number = phase_num
      );
    END LOOP;
  END LOOP;
END;
$$;