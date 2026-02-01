-- Create enum for roles
CREATE TYPE public.app_role AS ENUM ('student', 'advisor', 'admin');

-- Create enum for booking status
CREATE TYPE public.booking_status AS ENUM ('pending', 'approved', 'rejected', 'reschedule_proposed', 'cancelled', 'completed');

-- Create enum for booking mode
CREATE TYPE public.booking_mode AS ENUM ('online', 'onsite');

-- Create enum for notification type
CREATE TYPE public.notification_type AS ENUM ('booking_created', 'booking_approved', 'booking_rejected', 'booking_reschedule', 'booking_cancelled', 'new_message');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  department TEXT,
  student_id TEXT,
  advisor_title TEXT,
  office_location TEXT,
  advisor_status TEXT DEFAULT 'active',
  is_suspended BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create advisor_availability table
CREATE TABLE public.advisor_availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  advisor_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  weekday INT CHECK (weekday >= 0 AND weekday <= 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create advisor_blocks table
CREATE TABLE public.advisor_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  advisor_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create bookings table
CREATE TABLE public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  advisor_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  topic TEXT NOT NULL,
  mode booking_mode NOT NULL DEFAULT 'onsite',
  notes TEXT,
  status booking_status NOT NULL DEFAULT 'pending',
  advisor_response_reason TEXT,
  reschedule_date DATE,
  reschedule_start_time TIME,
  reschedule_end_time TIME,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create booking_events table for timeline
CREATE TABLE public.booking_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE NOT NULL,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  event_type TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create conversations table
CREATE TABLE public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create messages table
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE CASCADE NOT NULL,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create notifications table
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  type notification_type NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link TEXT,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create departments settings table
CREATE TABLE public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create user_roles table for admin role checks
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE(user_id, role)
);

-- Security definer function to check role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Function to get user role from profiles
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id UUID)
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = _user_id
$$;

-- Function to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = _user_id AND role = 'admin'
  )
$$;

-- Function to check if user is booking participant
CREATE OR REPLACE FUNCTION public.is_booking_participant(_user_id UUID, _booking_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.bookings 
    WHERE id = _booking_id 
    AND (student_id = _user_id OR advisor_id = _user_id)
  )
$$;

-- Update timestamp function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_bookings_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advisor_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advisor_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view all profiles" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can update any profile" ON public.profiles
  FOR UPDATE USING (public.is_admin(auth.uid()));

-- RLS Policies for advisor_availability
CREATE POLICY "Anyone can view active availability" ON public.advisor_availability
  FOR SELECT USING (true);

CREATE POLICY "Advisors can manage own availability" ON public.advisor_availability
  FOR ALL USING (advisor_id = auth.uid());

-- RLS Policies for advisor_blocks
CREATE POLICY "Anyone can view blocks" ON public.advisor_blocks
  FOR SELECT USING (true);

CREATE POLICY "Advisors can manage own blocks" ON public.advisor_blocks
  FOR ALL USING (advisor_id = auth.uid());

-- RLS Policies for bookings
CREATE POLICY "Students can view own bookings" ON public.bookings
  FOR SELECT USING (student_id = auth.uid() OR advisor_id = auth.uid() OR public.is_admin(auth.uid()));

CREATE POLICY "Students can create bookings" ON public.bookings
  FOR INSERT WITH CHECK (student_id = auth.uid());

CREATE POLICY "Participants can update bookings" ON public.bookings
  FOR UPDATE USING (student_id = auth.uid() OR advisor_id = auth.uid() OR public.is_admin(auth.uid()));

-- RLS Policies for booking_events
CREATE POLICY "Participants can view events" ON public.booking_events
  FOR SELECT USING (public.is_booking_participant(auth.uid(), booking_id) OR public.is_admin(auth.uid()));

CREATE POLICY "Participants can create events" ON public.booking_events
  FOR INSERT WITH CHECK (public.is_booking_participant(auth.uid(), booking_id));

-- RLS Policies for conversations
CREATE POLICY "Participants can view conversations" ON public.conversations
  FOR SELECT USING (public.is_booking_participant(auth.uid(), booking_id) OR public.is_admin(auth.uid()));

CREATE POLICY "Participants can create conversations" ON public.conversations
  FOR INSERT WITH CHECK (public.is_booking_participant(auth.uid(), booking_id));

-- RLS Policies for messages
CREATE POLICY "Participants can view messages" ON public.messages
  FOR SELECT USING (public.is_booking_participant(auth.uid(), booking_id) OR public.is_admin(auth.uid()));

CREATE POLICY "Participants can send messages" ON public.messages
  FOR INSERT WITH CHECK (public.is_booking_participant(auth.uid(), booking_id) AND sender_id = auth.uid());

-- RLS Policies for notifications
CREATE POLICY "Users can view own notifications" ON public.notifications
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own notifications" ON public.notifications
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "System can create notifications" ON public.notifications
  FOR INSERT WITH CHECK (true);

-- RLS Policies for departments
CREATE POLICY "Anyone can view departments" ON public.departments
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage departments" ON public.departments
  FOR ALL USING (public.is_admin(auth.uid()));

-- RLS Policies for user_roles
CREATE POLICY "Users can view own roles" ON public.user_roles
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin(auth.uid()));

CREATE POLICY "System can manage roles" ON public.user_roles
  FOR ALL USING (public.is_admin(auth.uid()));

-- Insert default departments
INSERT INTO public.departments (name) VALUES 
  ('Computer Science'),
  ('Engineering'),
  ('Business Administration'),
  ('Mathematics'),
  ('Physics'),
  ('Chemistry'),
  ('Biology'),
  ('Psychology'),
  ('Economics'),
  ('Literature');