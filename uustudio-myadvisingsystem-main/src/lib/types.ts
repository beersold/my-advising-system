export type AppRole = 'student' | 'advisor' | 'admin';

export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'reschedule_proposed' | 'cancelled' | 'completed';

export type BookingMode = 'online' | 'onsite';

export type NotificationType = 'booking_created' | 'booking_approved' | 'booking_rejected' | 'booking_reschedule' | 'booking_cancelled' | 'new_message';

export interface Profile {
  id: string;
  role: AppRole | null;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  department: string | null;
  student_id: string | null;
  advisor_title: string | null;
  office_location: string | null;
  advisor_status: string | null;
  is_suspended: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdvisorAvailability {
  id: string;
  advisor_id: string;
  weekday: number;
  start_time: string;
  end_time: string;
  is_active: boolean;
  created_at: string;
}

export interface AdvisorBlock {
  id: string;
  advisor_id: string;
  date: string;
  reason: string | null;
  created_at: string;
}

export interface Booking {
  id: string;
  student_id: string;
  advisor_id: string;
  date: string;
  start_time: string;
  end_time: string;
  topic: string;
  mode: BookingMode;
  notes: string | null;
  status: BookingStatus;
  advisor_response_reason: string | null;
  reschedule_date: string | null;
  reschedule_start_time: string | null;
  reschedule_end_time: string | null;
  created_at: string;
  updated_at: string;
  student?: Profile;
  advisor?: Profile;
}

export interface BookingEvent {
  id: string;
  booking_id: string;
  actor_id: string;
  event_type: string;
  metadata: Record<string, unknown>;
  created_at: string;
  actor?: Profile;
}

export interface Conversation {
  id: string;
  booking_id: string;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  booking_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  sender?: Profile;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface Department {
  id: string;
  name: string;
  is_active: boolean;
  created_at: string;
}

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  reschedule_proposed: 'Reschedule Proposed',
  cancelled: 'Cancelled',
  completed: 'Completed',
};
