-- Add approval_status to projects table
ALTER TABLE public.projects 
ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'pending'
CHECK (approval_status IN ('pending', 'approved', 'rejected'));

-- Add rejection_reason column for storing the reason when rejected
ALTER TABLE public.projects 
ADD COLUMN IF NOT EXISTS rejection_reason text;

-- Add new notification types for project approval
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'project_approved';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'project_rejected';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'phase_approved';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'phase_needs_revision';