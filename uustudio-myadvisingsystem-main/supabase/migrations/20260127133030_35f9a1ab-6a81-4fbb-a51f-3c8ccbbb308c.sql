-- Fix permissive RLS policy for notifications insert
DROP POLICY IF EXISTS "System can create notifications" ON public.notifications;

-- Allow authenticated users to create notifications (for system operations)
CREATE POLICY "Authenticated can create notifications" ON public.notifications
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);